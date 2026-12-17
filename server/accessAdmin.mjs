// Gestion centralizada de solicitudes de acceso (Command Center).
//
// Command Center NO decide ni duplica politicas de admision: cada producto conserva su modelo (hoy, CleanSheet y
// PurgeDoc: invitacion = cuenta local + whitelist activa) y expone una API de operador que llama a la MISMA logica que
// su CLI y su API de administracion. Aqui solo hay un adaptador fino por producto.
//
// Seguridad:
//   - Fail-closed: solo si COMMAND_CENTER_ACCESS_ADMIN_ENABLED=true Y el producto tiene su credencial de operador
//     (COMMAND_CENTER_ACCESS_<PRODUCTO>_TOKEN, solo en el servidor; jamas llega al navegador ni se registra).
//   - Escrituras: solo POST con cabecera X-Anclora-Console y Origin igual al Host (defensa CSRF).
//   - Identificadores validados con patrones estrictos; el producto sale de una allowlist, nunca del cliente.
//   - Auditoria sin PII (producto, operacion, id de solicitud, resultado).
//
// Extension prevista (SecureFlow): `admission.kind` distingue modelos; un adaptador futuro podra resolver derechos
// comerciales (entitlements) sin cambiar la API ni la UI. No implementado todavia.

const PRODUCTS = {
  secureflow: {
    label: 'SecureFlow',
    apiBase: 'https://anclora-identity.anclora.com/operator/secureflow',
    apiBaseEnv: 'COMMAND_CENTER_ACCESS_SECUREFLOW_API_BASE',
    operatorPrefix: '',
    tokenEnv: 'COMMAND_CENTER_ACCESS_SECUREFLOW_TOKEN',
    admission: {
      kind: 'secureflow-pack',
      summary: 'Solicitudes comerciales de SecureFlow (apps y packs). Al aprobar emite entitlement y propaga invitaciones a las apps cerradas.',
    },
  },
  cleansheet: {
    label: 'CleanSheet',
    apiBase: 'https://api.cleansheet.anclora.com/api/auth',
    tokenEnv: 'COMMAND_CENTER_ACCESS_CLEANSHEET_TOKEN',
    admission: { kind: 'invitation-whitelist', summary: 'Invitacion: cuenta local + whitelist activa. Identity es metodo adicional por vinculacion explicita.' },
  },
  purgedoc: {
    label: 'PurgeDoc',
    apiBase: 'https://api.purgedoc.anclora.com/api/auth',
    tokenEnv: 'COMMAND_CENTER_ACCESS_PURGEDOC_TOKEN',
    admission: { kind: 'invitation-whitelist', summary: 'Invitacion: cuenta local + whitelist activa. Identity es metodo adicional por vinculacion explicita.' },
  },
  tableextractor: {
    label: 'TableExtract',
    apiBase: 'https://api.tableextractor.anclora.com/api/auth',
    tokenEnv: 'COMMAND_CENTER_ACCESS_TABLEEXTRACTOR_TOKEN',
    admission: { kind: 'invitation-whitelist', summary: 'Invitacion: cuenta local o OAuth + Anclora Identity por vinculacion explicita.' },
  },
  nexus: {
    label: 'Nexus (Data Lab · GuestHub · Synergi)',
    apiBase: 'https://anclora-nexus.onrender.com/api/access-requests',
    apiBaseEnv: 'COMMAND_CENTER_ACCESS_NEXUS_API_BASE',
    tokenEnv: 'COMMAND_CENTER_ACCESS_NEXUS_TOKEN',
    admission: {
      kind: 'nexus-identity',
      summary: 'Solicitudes de acceso (Nexus, Data Lab, GuestHub) y colaboraciones (Synergi). Al aprobar provisiona acceso en Anclora Identity; organizaciones y leads comerciales permanecen en Nexus.',
    },
  },
}

const SECUREFLOW_CLOSED_APP_MAP = {
  cleansheet: 'cleansheet',
  purgedoc: 'purgedoc',
  tableextract: 'tableextractor',
}

const SECUREFLOW_APP_URLS = {
  filestudio: 'https://filestudio.anclora.com',
  cleansheet: 'https://cleansheet.anclora.com',
  purgedoc: 'https://purgedoc.anclora.com',
  tableextract: 'https://tableextractor.anclora.com',
}

const REQUEST_ID = /^[A-Za-z0-9-]{8,64}$/
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/
const STATUSES = new Set(['pending', 'approved', 'rejected'])
const ROUTE = /^\/api\/access\/([a-z]+)\/(requests|invitations)(?:\/([A-Za-z0-9-]+)\/(approve|reject))?$/
const NOTIF_ROUTE = /^\/api\/access\/notifications(?:\/(read-all)|\/([A-Za-z0-9-]+)\/read)?$/

export function createAccessAdmin({ env = process.env, fetchImpl = fetch, audit = () => {}, readJsonBody, sendJson }) {
  const enabled = () => env.COMMAND_CENTER_ACCESS_ADMIN_ENABLED === 'true'
  const tokenOf = (product) => (typeof env[PRODUCTS[product].tokenEnv] === 'string' ? env[PRODUCTS[product].tokenEnv].trim() : '')
  const connected = (product) => enabled() && tokenOf(product).length > 0

  async function call(product, method, path, body) {
    const cfg = PRODUCTS[product]
    const base = (cfg.apiBaseEnv && typeof env[cfg.apiBaseEnv] === 'string' && env[cfg.apiBaseEnv].trim()) || cfg.apiBase
    const prefix = cfg.operatorPrefix ?? '/operator'
    const normalizedPath = path.startsWith('/operator/') && prefix === '' ? path.slice('/operator'.length) : path
    const res = await fetchImpl(`${base}${normalizedPath}`, {
      method,
      headers: { Authorization: `Bearer ${tokenOf(product)}`, 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(20000),
    })
    let payload = null
    try { payload = await res.json() } catch { /* sin cuerpo */ }
    return { status: res.status, payload }
  }

  const sameOrigin = (req) => {
    const origin = req.headers.origin
    return typeof origin === 'string' && req.headers.host && new URL(origin).host === req.headers.host
  }

  /** Devuelve true si la ruta es de acceso (la haya atendido o rechazado). */
  function handle(req, res, url) {
    const path = url.pathname
    if (path === '/api/access/products') {
      if (req.method !== 'GET') { res.writeHead(405, { Allow: 'GET' }); res.end(); return true }
      sendJson(res, 200, {
        enabled: enabled(),
        products: Object.entries(PRODUCTS).map(([id, p]) => ({ id, label: p.label, admission: p.admission, connected: connected(id) })),
      })
      return true
    }
    const notifMatch = path.match(NOTIF_ROUTE)
    if (notifMatch) {
      const [, readAll, notifId] = notifMatch
      const notifSources = ['secureflow', 'nexus'].filter((p) => connected(p))
      if (!readAll && !notifId) {
        if (req.method !== 'GET') { res.writeHead(405, { Allow: 'GET' }); res.end(); return true }
        if (notifSources.length === 0) { sendJson(res, 200, { unreadCount: 0, notifications: [] }); return true }
        Promise.all(
          notifSources.map((src) =>
            call(src, 'GET', src === 'secureflow' ? '/notifications' : '/operator/notifications')
              .then((r) => ({ src, ok: r.status < 400, payload: r.payload }))
              .catch(() => ({ src, ok: false, payload: null })),
          ),
        ).then((results) => {
          let unreadCount = 0
          const notifications = []
          for (const { src, ok, payload } of results) {
            if (!ok || !payload) continue
            unreadCount += Number(payload.unreadCount || 0)
            for (const item of Array.isArray(payload.notifications) ? payload.notifications : []) {
              notifications.push({ sourceProduct: src, ...item })
            }
          }
          notifications.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
          sendJson(res, 200, { unreadCount, notifications })
        })
        return true
      }
      if (req.method !== 'POST') { res.writeHead(405, { Allow: 'POST' }); res.end(); return true }
      if (req.headers['x-anclora-console'] !== '1' || !sameOrigin(req)) { sendJson(res, 403, { status: 'FORBIDDEN', reason: 'Origen no permitido.' }); return true }
      if (notifSources.length === 0) { sendJson(res, 503, { status: 'DISABLED' }); return true }
      if (readAll) {
        Promise.all(
          notifSources.map((src) =>
            call(src, 'POST', src === 'secureflow' ? '/notifications/read-all' : '/operator/notifications/read-all')
              .catch(() => ({ status: 502 })),
          ),
        ).then(() => sendJson(res, 200, { ok: true }))
        return true
      }
      if (notifId && !REQUEST_ID.test(notifId)) { sendJson(res, 400, { status: 'ERROR', reason: 'Identificador no valido.' }); return true }
      const requestedSrc = url.searchParams.get('product')
      const orderedSources = requestedSrc && notifSources.includes(requestedSrc)
        ? [requestedSrc]
        : notifSources
      ;(async () => {
        for (const src of orderedSources) {
          try {
            const r = await call(src, 'POST', src === 'secureflow' ? `/notifications/${notifId}/read` : `/operator/notifications/${notifId}/read`)
            if (r.status < 400) { sendJson(res, 200, r.payload ?? { ok: true }); return }
          } catch { /* try next */ }
        }
        sendJson(res, 502, { status: 'ERROR' })
      })()
      return true
    }
    const match = path.match(ROUTE)
    if (!match) return false
    const [, product, collection, id, op] = match
    if (!Object.hasOwn(PRODUCTS, product)) { sendJson(res, 404, { status: 'ERROR', reason: 'Producto desconocido.' }); return true }
    if (!connected(product)) { sendJson(res, 503, { status: 'DISABLED', reason: 'La gestion de accesos no esta habilitada para este producto.' }); return true }

    const fail = (error) => { sendJson(res, 502, { status: 'ERROR', reason: 'El producto no respondio.' }); audit({ operation: 'access.proxy', service: product, result: 'ERROR', detail: error?.name ?? 'error' }) }
    const relay = (r, operation, extra = {}) => {
      audit({ operation, service: product, result: r.status < 400 ? 'OK' : `HTTP_${r.status}`, ...extra })
      sendJson(res, r.status === 404 && op ? 404 : r.status < 500 ? r.status : 502, r.payload ?? { status: 'ERROR' })
    }

    if (req.method === 'GET' && !id) {
      if (collection === 'requests') {
        const status = url.searchParams.get('status')
        if (status && !STATUSES.has(status)) { sendJson(res, 400, { status: 'ERROR', reason: 'Estado no valido.' }); return true }
        call(product, 'GET', `/operator/access-requests${status ? `?status=${status}` : ''}`).then((r) => relay(r, 'access.list')).catch(fail)
      } else {
        call(product, 'GET', '/operator/invitations').then((r) => relay(r, 'access.invitations')).catch(fail)
      }
      return true
    }

    // Escrituras: POST + cabecera de consola + mismo origen.
    if (req.method !== 'POST') { res.writeHead(405, { Allow: 'GET, POST' }); res.end(); return true }
    if (req.headers['x-anclora-console'] !== '1' || !sameOrigin(req)) { sendJson(res, 403, { status: 'FORBIDDEN', reason: 'Origen no permitido.' }); return true }

    async function provisionSecureflowApps(apps, email, locale) {
      const provisioning = []
      for (const app of Array.isArray(apps) ? apps : []) {
        if (app === 'filestudio') {
          provisioning.push({ app, status: 'open_core_pro_eligible', url: SECUREFLOW_APP_URLS.filestudio })
          continue
        }
        const target = SECUREFLOW_CLOSED_APP_MAP[app]
        if (!target || !connected(target)) {
          provisioning.push({ app, status: 'not_connected' })
          continue
        }
        try {
          if (connected('secureflow')) {
            const idRes = await call('secureflow', 'POST', `/operator/secureflow/apps/${app}/provision`, { email, locale })
            if (idRes.status < 400 && (idRes.payload?.status === 'invited' || idRes.payload?.status === 'already_active')) {
              provisioning.push({
                app,
                status: idRes.payload.status,
                url: idRes.payload.activation_url || idRes.payload.app_url || SECUREFLOW_APP_URLS[app],
              })
              continue
            }
          }
          const res = await call(target, 'POST', '/operator/invitations', { email, locale, suppress_mail: true })
          if (res.status < 400) {
            if (res.payload?.status === 'already_active') {
              provisioning.push({ app, status: 'already_active', url: res.payload.app_url || SECUREFLOW_APP_URLS[app] })
            } else {
              provisioning.push({
                app,
                status: 'invited',
                ...(res.payload?.activation_url ? { url: res.payload.activation_url } : {}),
              })
            }
          } else {
            provisioning.push({ app, status: res.status === 400 ? 'already_active_or_invalid' : `http_${res.status}` })
          }
        } catch {
          provisioning.push({ app, status: 'error' })
        }
      }
      return provisioning
    }

    if (collection === 'requests' && id && op) {
      if (!REQUEST_ID.test(id)) { sendJson(res, 400, { status: 'ERROR', reason: 'Identificador no valido.' }); return true }
      call(product, 'POST', `/operator/access-requests/${id}/${op}`)
        .then(async (r) => {
          if (product === 'secureflow' && op === 'approve' && r.status < 400 && r.payload?.email) {
            const locale = r.payload.locale === 'en' ? 'en' : 'es'
            const provisioning = await provisionSecureflowApps(r.payload.apps, r.payload.email, locale)
            const partialFailure = provisioning.some((item) => item.status === 'error' || item.status.startsWith('http_'))
            let mail_sent = false
            let mail_already_sent = false
            if (!partialFailure && provisioning.length > 0) {
              try {
                const notifyRes = await call('secureflow', 'POST', `/operator/access-requests/${id}/notify-approved`, { links: provisioning })
                mail_sent = Boolean(notifyRes.payload?.sent)
                mail_already_sent = Boolean(notifyRes.payload?.alreadyNotified)
              } catch {
                mail_sent = false
              }
            }
            r = {
              ...r,
              payload: {
                ...r.payload,
                provisioning,
                mail_sent,
                mail_already_sent,
                mail_configured: mail_sent || mail_already_sent || partialFailure,
                ...(partialFailure ? { partialFailure: true } : {}),
              },
            }
          }
          relay(r, `access.${op}`, { requestId: id })
        })
        .catch(fail)
      return true
    }
    if (collection === 'invitations' && !id) {
      readJsonBody(req, (err, body) => {
        const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
        if (err || !EMAIL.test(email)) { sendJson(res, 400, { status: 'ERROR', reason: 'Correo no valido.' }); return }
        const locale = body?.locale === 'en' ? 'en' : 'es'
        const payload = product === 'secureflow'
          ? {
              email,
              locale,
              ...(typeof body?.plan === 'string' ? { plan: body.plan } : {}),
              ...(Array.isArray(body?.selectedApps) ? { selectedApps: body.selectedApps } : {}),
            }
          : { email, locale }
        call(product, 'POST', '/operator/invitations', payload)
          .then(async (r) => {
            if (product === 'secureflow' && r.status < 400 && r.payload?.apps) {
              const provisioning = await provisionSecureflowApps(r.payload.apps, email, locale)
              r = { ...r, payload: { ...r.payload, provisioning } }
            }
            relay(r, 'access.invite')
          })
          .catch(fail)
      })
      return true
    }
    sendJson(res, 404, { status: 'ERROR', reason: 'Operacion desconocida.' })
    return true
  }

  return { handle }
}
