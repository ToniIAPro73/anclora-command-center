import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import type { DashboardLanguage } from '../../shell/dashboard-shell.types'
import { Button } from '../../ui/Button'
import { ConfirmationDialog } from '../../ui/ConfirmationDialog'
import { StatusBadge, type StatusTone } from '../../ui/StatusBadge'
import { accessCopy, type RequestStatus } from './copy'
import './access-view.css'

interface Product { id: string; label: string; admission: { kind: string; summary: string }; connected: boolean }
interface AccessRequest { id: string; email: string; display_name: string | null; company?: string | null; plan?: string | null; selected_apps?: string[]; category?: 'access' | 'collaboration'; message: string | null; status: RequestStatus; created_at: string; decided_by: string | null; decided_at: string | null }
interface Invitation { email: string; status: string; created_at: string; expires_at: string | null; plan?: string | null; apps?: string[] }
type Filter = RequestStatus | 'all'
type Pending = { request: AccessRequest; op: 'approve' | 'reject' } | null

const TONE: Record<RequestStatus, StatusTone> = { pending: 'warning', approved: 'success', rejected: 'muted' }
const WRITE_HEADERS = { 'Content-Type': 'application/json', 'X-Anclora-Console': '1' }

const date = (value: string | null, locale: string) => (value ? new Date(value).toLocaleString(locale, { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—')

export function AccessView({
  language,
  focusProduct,
  focusRequestId,
  onNotificationsChanged,
}: {
  language: DashboardLanguage
  focusProduct?: string
  focusRequestId?: string
  onNotificationsChanged?: () => void
}) {
  const t = accessCopy[language]
  const [enabled, setEnabled] = useState(true)
  const [products, setProducts] = useState<Product[]>([])
  const [productId, setProductId] = useState<string>('')
  const [filter, setFilter] = useState<Filter>(focusRequestId ? 'all' : 'pending')
  const [requests, setRequests] = useState<AccessRequest[]>([])
  const [invitations, setInvitations] = useState<Invitation[]>([])
  const [busy, setBusy] = useState(true)
  const [failed, setFailed] = useState(false)
  const [pending, setPending] = useState<Pending>(null)
  const [working, setWorking] = useState(false)
  const [notice, setNotice] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)
  const [email, setEmail] = useState('')
  const [inviteLocale, setInviteLocale] = useState<'es' | 'en'>('es')
  const [inviting, setInviting] = useState(false)

  useEffect(() => {
    let alive = true
    void fetch('/api/access/products').then((r) => r.json()).then((payload) => {
      if (!alive) return
      setEnabled(Boolean(payload.enabled))
      const list: Product[] = payload.products ?? []
      setProducts(list)
      setProductId((current) => {
        if (focusProduct && list.some((p) => p.id === focusProduct)) return focusProduct
        return current || list.find((p) => p.connected)?.id || list[0]?.id || ''
      })
      if (!list.some((p) => p.connected)) setBusy(false)
    }).catch(() => { if (alive) { setFailed(true); setBusy(false) } })
    return () => { alive = false }
  }, [focusProduct])

  useEffect(() => {
    if (focusProduct && products.some((p) => p.id === focusProduct)) {
      setProductId(focusProduct)
    }
    if (focusRequestId) {
      setFilter('all')
    }
  }, [focusProduct, focusRequestId, products])

  const product = products.find((p) => p.id === productId)

  const load = useCallback(async () => {
    if (!productId || !products.find((p) => p.id === productId)?.connected) return
    setBusy(true)
    try {
      const query = filter === 'all' ? '' : `?status=${filter}`
      const [r, i] = await Promise.all([fetch(`/api/access/${productId}/requests${query}`), fetch(`/api/access/${productId}/invitations`)])
      if (!r.ok || !i.ok) throw new Error('read')
      setRequests(await r.json())
      setInvitations(await i.json())
      setFailed(false)
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }, [productId, products, filter])

  useEffect(() => { void load() }, [load])

  const decide = async () => {
    if (!pending) return
    setWorking(true)
    try {
      const res = await fetch(`/api/access/${productId}/requests/${pending.request.id}/${pending.op}`, { method: 'POST', headers: WRITE_HEADERS })
      const payload = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error('decision')
      const word = payload.status === 'approved' ? t.status.approved : t.status.rejected
      setNotice({ tone: payload.mail_configured === false ? 'error' : 'ok', text: payload.mail_configured === false ? t.mailNotSent : t.decided(word.toLowerCase()) })
      setPending(null)
      onNotificationsChanged?.()
      await load()
    } catch {
      setNotice({ tone: 'error', text: t.actionFailed })
      setPending(null)
    } finally {
      setWorking(false)
    }
  }

  const submitInvite = async (event: FormEvent) => {
    event.preventDefault()
    setInviting(true)
    try {
      const res = await fetch(`/api/access/${productId}/invitations`, { method: 'POST', headers: WRITE_HEADERS, body: JSON.stringify({ email: email.trim(), locale: inviteLocale }) })
      const payload = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error('invite')
      setNotice(payload.mail_sent === false ? { tone: 'error', text: t.mailNotSent } : { tone: 'ok', text: t.invited })
      setEmail('')
      await load()
    } catch {
      setNotice({ tone: 'error', text: t.inviteFailed })
    } finally {
      setInviting(false)
    }
  }

  const filters: Filter[] = ['pending', 'approved', 'rejected', 'all']
  const connected = Boolean(product?.connected)

  return (
    <section className="op-section acx" aria-labelledby="access-heading" aria-busy={busy}>
      <header className="acx-header">
        <div>
          <h2 id="access-heading" className="op-section__title">{t.title}</h2>
          <p className="op-note">{t.intro}</p>
        </div>
        <Button variant="ghost" size="sm" className="op-refresh" onClick={() => void load()} disabled={busy || !connected}>{t.refresh}</Button>
      </header>

      {!enabled && <p className="op-note" role="status">{t.disabled}</p>}

      <div className="acx-filters" role="group" aria-label={t.product}>
        {products.map((p) => (
          <button key={p.id} type="button" className="acx-filter" aria-pressed={p.id === productId} onClick={() => setProductId(p.id)}>
            <span>{p.label}</span>
          </button>
        ))}
      </div>
      {product && <p className="op-note">{t.admissionModel}: {product.admission.summary}</p>}
      {product && !product.connected && <p className="op-note" role="status">{t.notConnected}</p>}

      {connected && (
        <>
          <div className="acx-filters" role="group" aria-label={t.statusLabel}>
            {filters.map((f) => (
              <button key={f} type="button" className="acx-filter" aria-pressed={f === filter} onClick={() => setFilter(f)}>
                <span>{f === 'all' ? t.all : t.status[f]}</span>
              </button>
            ))}
          </div>

          {notice && <p className={`acx-notice acx-notice--${notice.tone}`} role="status">{notice.text}</p>}
          {failed && <p className="acx-notice acx-notice--error" role="alert">{t.error}</p>}
          {busy && requests.length === 0 && !failed && <p className="op-note">{t.loading}</p>}

          {!busy && !failed && requests.length === 0 ? (
            <p className="op-note">{t.empty}</p>
          ) : requests.length > 0 && (
            <div className="ac-data-table">
              <div className="ac-data-table__scroll">
                <table>
                  <thead>
                    <tr>
                      <th scope="col">{t.colPerson}</th>
                      <th scope="col">{t.colMessage}</th>
                      <th scope="col">{t.colDate}</th>
                      <th scope="col">{t.colStatus}</th>
                      <th scope="col">{t.colDecision}</th>
                      <th scope="col">{t.colActions}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {requests.map((r) => (
                      <tr key={r.id} className={focusRequestId === r.id ? 'acx-row--focused' : undefined}>
                        <td>
                          <div className="ac-data-table__primary">{r.display_name || r.email}</div>
                          {r.display_name && <div className="ac-data-table__meta">{r.email}{r.company ? ` · ${r.company}` : ''}</div>}
                          {r.plan && <div className="ac-data-table__meta">{r.plan}{r.selected_apps?.length ? ` (${r.selected_apps.join(', ')})` : ''}</div>}
                          {r.category && <div className="mt-1"><StatusBadge tone={r.category === 'collaboration' ? 'info' : 'muted'} label={t.categoryLabel[r.category]} /></div>}
                        </td>
                        <td className="acx-message">{r.message || '—'}</td>
                        <td>{date(r.created_at, t.locale)}</td>
                        <td><StatusBadge tone={TONE[r.status]} label={t.status[r.status]} /></td>
                        <td>{r.decided_at ? <>{date(r.decided_at, t.locale)}<div className="ac-data-table__meta">{r.decided_by}</div></> : '—'}</td>
                        <td>
                          {r.status === 'pending' && (
                            <div className="acx-actions">
                              <Button variant="primary" size="sm" onClick={() => setPending({ request: r, op: 'approve' })}>{t.approve}</Button>
                              <Button variant="ghost" size="sm" onClick={() => setPending({ request: r, op: 'reject' })}>{t.reject}</Button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="acx-grid">
            {product?.admission.kind === 'nexus-identity' ? (
              <div className="acx-card">
                <h3 className="acx-card__title">{t.inviteTitle}</h3>
                <p className="op-note">{t.nexusOrgNote}</p>
              </div>
            ) : (
              <form className="acx-card" onSubmit={submitInvite} aria-labelledby="acx-invite-title">
                <h3 id="acx-invite-title" className="acx-card__title">{t.inviteTitle}</h3>
                <p className="op-note">{t.inviteHelp}</p>
                <label className="acx-field">
                  <span>{t.emailLabel}</span>
                  <input type="email" required autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} />
                </label>
                <label className="acx-field">
                  <span>{t.languageLabel}</span>
                  <select value={inviteLocale} onChange={(e) => setInviteLocale(e.target.value === 'en' ? 'en' : 'es')}>
                    <option value="es">Español</option>
                    <option value="en">English</option>
                  </select>
                </label>
                <Button type="submit" variant="primary" size="sm" disabled={inviting || !email.trim()}>{inviting ? t.inviting : t.invite}</Button>
              </form>
            )}

            <div className="acx-card" aria-labelledby="acx-inv-title">
              <h3 id="acx-inv-title" className="acx-card__title">{t.invitationsTitle}</h3>
              {invitations.length === 0 ? <p className="op-note">—</p> : (
                <ul className="acx-list">
                  {invitations.slice(0, 12).map((i) => (
                    <li key={`${i.email}-${i.plan ?? ''}`}>
                      <span className="acx-list__main">
                        {i.email}
                        {i.plan ? ` · ${i.plan}${i.apps?.length ? ` (${i.apps.join(', ')})` : ''}` : ''}
                      </span>
                      <StatusBadge tone={i.status === 'active' ? 'success' : i.status === 'pending' ? 'info' : 'muted'} label={t.invitationState[i.status] ?? i.status} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </>
      )}

      <ConfirmationDialog
        open={pending !== null}
        title={pending?.op === 'approve' ? t.confirmApproveTitle : t.confirmRejectTitle}
        summary={pending ? (pending.op === 'approve' ? t.confirmApproveSummary(pending.request.email) : t.confirmRejectSummary(pending.request.email)) : ''}
        consequence={pending?.op === 'approve' ? t.confirmApproveConsequence : t.confirmRejectConsequence}
        confirmLabel={pending?.op === 'approve' ? t.approve : t.reject}
        cancelLabel={t.cancel}
        busy={working}
        destructive={pending?.op === 'reject'}
        onConfirm={() => void decide()}
        onCancel={() => setPending(null)}
      />
    </section>
  )
}
