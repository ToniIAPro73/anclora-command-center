#!/usr/bin/env node
// Tests del adaptador de gestion de accesos (server/accessAdmin.mjs) con un producto simulado: sin red, sin secretos reales.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createAccessAdmin } from '../server/accessAdmin.mjs'

const TOKEN = 'unit-test-token-not-a-secret'
const sendJson = (res, status, payload) => { res.status = status; res.payload = payload }
const readJsonBody = (req, cb) => cb(null, req.body)

function setup(env = { COMMAND_CENTER_ACCESS_ADMIN_ENABLED: 'true', COMMAND_CENTER_ACCESS_CLEANSHEET_TOKEN: TOKEN }, answer = { status: 200, payload: [] }) {
  const calls = []
  const audits = []
  const fetchImpl = async (url, init) => { calls.push({ url, init }); return { status: answer.status, json: async () => answer.payload } }
  const admin = createAccessAdmin({ env, fetchImpl, audit: (e) => audits.push(e), readJsonBody, sendJson })
  const run = async (method, path, { headers = {}, body } = {}) => {
    const req = { method, headers: { host: 'cc.example', ...headers }, body }
    const res = { writeHead(status) { this.status = status }, end() {} }
    const handled = admin.handle(req, res, new URL(`http://cc.example${path}`))
    await new Promise((r) => setTimeout(r, 20))
    return { handled, res }
  }
  return { run, calls, audits }
}
const write = { origin: 'http://cc.example', 'x-anclora-console': '1' }

test('fail-closed: disabled without the flag or without the product credential', async () => {
  const off = setup({ COMMAND_CENTER_ACCESS_CLEANSHEET_TOKEN: TOKEN })
  assert.equal((await off.run('GET', '/api/access/cleansheet/requests')).res.status, 503)
  const noToken = setup({ COMMAND_CENTER_ACCESS_ADMIN_ENABLED: 'true' })
  assert.equal((await noToken.run('GET', '/api/access/cleansheet/requests')).res.status, 503)
  assert.equal(off.calls.length + noToken.calls.length, 0)
})

test('products are an allowlist and the credential goes only to the product API', async () => {
  const s = setup()
  assert.equal((await s.run('GET', '/api/access/unknown/requests')).res.status, 404)
  assert.equal((await s.run('GET', '/api/access/constructor/requests')).res.status, 404)
  await s.run('GET', '/api/access/cleansheet/requests?status=pending')
  assert.equal(s.calls[0].url, 'https://api.cleansheet.anclora.com/api/auth/operator/access-requests?status=pending')
  assert.equal(s.calls[0].init.headers.Authorization, `Bearer ${TOKEN}`)
  assert.equal((await s.run('GET', '/api/access/cleansheet/requests?status=../x')).res.status, 400)
})

test('the product list never exposes credentials', async () => {
  const s = setup()
  const { res } = await s.run('GET', '/api/access/products')
  assert.equal(res.payload.products.find((p) => p.id === 'cleansheet').connected, true)
  assert.equal(JSON.stringify(res.payload).includes(TOKEN), false)
})

test('writes need POST, the console header and a same-origin request', async () => {
  const s = setup(undefined, { status: 200, payload: { status: 'approved' } })
  const id = '24b79c6b-e70a-41dd-a239-36183483eddc'
  assert.equal((await s.run('POST', `/api/access/cleansheet/requests/${id}/approve`)).res.status, 403)
  assert.equal((await s.run('POST', `/api/access/cleansheet/requests/${id}/approve`, { headers: { origin: 'http://evil.example', 'x-anclora-console': '1' } })).res.status, 403)
  assert.equal((await s.run('PUT', `/api/access/cleansheet/requests/${id}/approve`, { headers: write })).res.status, 405)
  assert.equal(s.calls.length, 0)
  const ok = await s.run('POST', `/api/access/cleansheet/requests/${id}/approve`, { headers: write })
  assert.equal(ok.res.status, 200)
  assert.equal(s.calls[0].url, `https://api.cleansheet.anclora.com/api/auth/operator/access-requests/${id}/approve`)
})

test('direct invitations validate the address and audit without personal data', async () => {
  const s = setup(undefined, { status: 200, payload: { status: 'invited', mail_sent: true } })
  assert.equal((await s.run('POST', '/api/access/cleansheet/invitations', { headers: write, body: { email: 'nope' } })).res.status, 400)
  const ok = await s.run('POST', '/api/access/cleansheet/invitations', { headers: write, body: { email: 'Someone@Example.com', locale: 'en' } })
  assert.equal(ok.res.status, 200)
  assert.deepEqual(JSON.parse(s.calls[0].init.body), { email: 'someone@example.com', locale: 'en' })
  assert.equal(JSON.stringify(s.audits).includes('example.com'), false)
})

test('an unreachable product is a 502 without leaking details', async () => {
  const admin = createAccessAdmin({ env: { COMMAND_CENTER_ACCESS_ADMIN_ENABLED: 'true', COMMAND_CENTER_ACCESS_PURGEDOC_TOKEN: TOKEN }, fetchImpl: async () => { throw new Error('connect ECONNREFUSED 10.0.0.1') }, audit() {}, readJsonBody, sendJson })
  const res = { writeHead() {}, end() {} }
  admin.handle({ method: 'GET', headers: { host: 'x' } }, res, new URL('http://x/api/access/purgedoc/requests'))
  await new Promise((r) => setTimeout(r, 20))
  assert.equal(res.status, 502)
  assert.equal(JSON.stringify(res.payload).includes('10.0.0.1'), false)
})

test('secureflow approval provisions closed apps and keeps filestudio open/pro-eligible', async () => {
  const calls = []
  const admin = createAccessAdmin({
    env: {
      COMMAND_CENTER_ACCESS_ADMIN_ENABLED: 'true',
      COMMAND_CENTER_ACCESS_SECUREFLOW_TOKEN: TOKEN,
      COMMAND_CENTER_ACCESS_PURGEDOC_TOKEN: TOKEN,
      COMMAND_CENTER_ACCESS_TABLEEXTRACTOR_TOKEN: TOKEN,
    },
    fetchImpl: async (url, init) => {
      calls.push({ url, init })
      if (url.includes('/operator/secureflow/') && url.endsWith('/notify-approved')) {
        return { status: 200, json: async () => ({ sent: true, alreadyNotified: false }) }
      }
      if (url.includes('/operator/secureflow/')) {
        return {
          status: 200,
          json: async () => ({
            id: '11111111-1111-4111-8111-111111111111',
            status: 'approved',
            email: 'qa.secureflow@anclora.local',
            locale: 'es',
            plan: 'pack-3',
            apps: ['filestudio', 'purgedoc', 'tableextract'],
          }),
        }
      }
      return { status: 200, json: async () => ({ status: 'invited', mail_sent: false, activation_url: 'https://app.anclora.com/activate?token=abc' }) }
    },
    audit() {},
    readJsonBody,
    sendJson,
  })
  const res = { writeHead() {}, end() {} }
  const id = '11111111-1111-4111-8111-111111111111'
  admin.handle({ method: 'POST', headers: { host: 'cc.example', ...write } }, res, new URL(`http://cc.example/api/access/secureflow/requests/${id}/approve`))
  await new Promise((r) => setTimeout(r, 30))
  assert.equal(res.status, 200)
  assert.equal(res.payload.mail_sent, true)
  assert.deepEqual(res.payload.provisioning, [
    { app: 'filestudio', status: 'open_core_pro_eligible', url: 'https://filestudio.anclora.com' },
    { app: 'purgedoc', status: 'invited', url: 'https://app.anclora.com/activate?token=abc' },
    { app: 'tableextract', status: 'invited', url: 'https://app.anclora.com/activate?token=abc' },
  ])
  assert.equal(calls.some((c) => c.url.endsWith('/notify-approved')), true)
  assert.equal(calls.some((c) => c.url === 'https://api.purgedoc.anclora.com/api/auth/operator/invitations'), true)
  assert.equal(calls.some((c) => c.url === 'https://api.tableextractor.anclora.com/api/auth/operator/invitations'), true)
})

test('secureflow partial failure recovers on retry without duplicating accesses', async () => {
  let tableAttempts = 0
  let purgedocAttempts = 0
  const admin = createAccessAdmin({
    env: {
      COMMAND_CENTER_ACCESS_ADMIN_ENABLED: 'true',
      COMMAND_CENTER_ACCESS_SECUREFLOW_TOKEN: TOKEN,
      COMMAND_CENTER_ACCESS_PURGEDOC_TOKEN: TOKEN,
      COMMAND_CENTER_ACCESS_TABLEEXTRACTOR_TOKEN: TOKEN,
    },
    fetchImpl: async (url) => {
      if (url.includes('/operator/secureflow/')) {
        return {
          status: 200,
          json: async () => ({
            id: '22222222-2222-4222-8222-222222222222',
            status: 'approved',
            email: 'qa.retry@anclora.local',
            locale: 'es',
            plan: 'pack-2',
            apps: ['purgedoc', 'tableextract'],
            entitlementId: 'ent-1',
          }),
        }
      }
      if (url.includes('tableextractor')) {
        tableAttempts += 1
        if (tableAttempts === 1) return { status: 502, json: async () => ({ detail: 'upstream error' }) }
        return { status: 200, json: async () => ({ status: 'invited', mail_sent: true }) }
      }
      // Second call to purgedoc finds user already active / idempotent
      purgedocAttempts += 1
      return { status: purgedocAttempts === 1 ? 200 : 400, json: async () => ({ status: 'invited' }) }
    },
    audit() {},
    readJsonBody,
    sendJson,
  })
  const id = '22222222-2222-4222-8222-222222222222'
  const first = { writeHead() {}, end() {} }
  admin.handle({ method: 'POST', headers: { host: 'cc.example', ...write } }, first, new URL(`http://cc.example/api/access/secureflow/requests/${id}/approve`))
  await new Promise((r) => setTimeout(r, 30))
  assert.equal(first.status, 200)
  assert.equal(first.payload.partialFailure, true)
  assert.deepEqual(first.payload.provisioning, [
    { app: 'purgedoc', status: 'invited' },
    { app: 'tableextract', status: 'http_502' },
  ])

  const retry = { writeHead() {}, end() {} }
  admin.handle({ method: 'POST', headers: { host: 'cc.example', ...write } }, retry, new URL(`http://cc.example/api/access/secureflow/requests/${id}/approve`))
  await new Promise((r) => setTimeout(r, 30))
  assert.equal(retry.status, 200)
  assert.equal(retry.payload.partialFailure, undefined)
  assert.deepEqual(retry.payload.provisioning, [
    { app: 'purgedoc', status: 'already_active_or_invalid' },
    { app: 'tableextract', status: 'invited' },
  ])
})

test('notifications proxy lists unread count and marks read with CSRF check', async () => {
  const admin = createAccessAdmin({
    env: { COMMAND_CENTER_ACCESS_ADMIN_ENABLED: 'true', COMMAND_CENTER_ACCESS_SECUREFLOW_TOKEN: TOKEN },
    fetchImpl: async (url) => {
      if (url.endsWith('/notifications')) {
        return { status: 200, json: async () => ({ unreadCount: 1, notifications: [{ id: '11111111-1111-4111-8111-111111111111', requestId: '22222222-2222-4222-8222-222222222222' }] }) }
      }
      return { status: 200, json: async () => ({ id: '11111111-1111-4111-8111-111111111111', readAt: '2026-12-17T07:00:00Z' }) }
    },
    audit() {},
    readJsonBody,
    sendJson,
  })
  const listRes = { writeHead() {}, end() {} }
  admin.handle({ method: 'GET', headers: { host: 'cc.example' } }, listRes, new URL('http://cc.example/api/access/notifications'))
  await new Promise((r) => setTimeout(r, 20))
  assert.equal(listRes.status, 200)
  assert.equal(listRes.payload.unreadCount, 1)

  const unauthRead = { writeHead() {}, end() {} }
  admin.handle({ method: 'POST', headers: { host: 'cc.example' } }, unauthRead, new URL('http://cc.example/api/access/notifications/11111111-1111-4111-8111-111111111111/read'))
  assert.equal(unauthRead.status, 403)

  const okRead = { writeHead() {}, end() {} }
  admin.handle({ method: 'POST', headers: { host: 'cc.example', ...write } }, okRead, new URL('http://cc.example/api/access/notifications/11111111-1111-4111-8111-111111111111/read'))
  await new Promise((r) => setTimeout(r, 20))
  assert.equal(okRead.status, 200)
})

test('nexus adapter proxies requests and aggregates notifications with secureflow', async () => {
  const seen = []
  const admin = createAccessAdmin({
    env: {
      COMMAND_CENTER_ACCESS_ADMIN_ENABLED: 'true',
      COMMAND_CENTER_ACCESS_SECUREFLOW_TOKEN: 'sf-tok',
      COMMAND_CENTER_ACCESS_NEXUS_TOKEN: 'nx-tok',
    },
    fetchImpl: async (url, init) => {
      seen.push({ url, method: init?.method || 'GET', auth: init?.headers?.Authorization })
      if (url.includes('/operator/secureflow/notifications')) {
        return { status: 200, json: async () => ({ unreadCount: 1, notifications: [{ id: 'sf-1', requestId: 'sf-req-1', createdAt: '2026-12-17T10:00:00Z' }] }) }
      }
      if (url.includes('/api/access-requests/operator/notifications/33333333-3333-4333-8333-333333333333/read')) {
        return { status: 200, json: async () => ({ ok: true, id: '33333333-3333-4333-8333-333333333333' }) }
      }
      if (url.includes('/api/access-requests/operator/notifications')) {
        return { status: 200, json: async () => ({ unreadCount: 2, notifications: [{ id: '33333333-3333-4333-8333-333333333333', requestId: 'nx-req-1', category: 'collaboration', createdAt: '2026-12-17T11:00:00Z' }] }) }
      }
      if (url.includes('/api/access-requests/operator/access-requests/11111111-1111-4111-8111-111111111111/approve')) {
        return { status: 200, json: async () => ({ id: '11111111-1111-4111-8111-111111111111', status: 'approved', provisioning_status: 'invite_ready' }) }
      }
      return { status: 200, json: async () => ([{ id: '11111111-1111-4111-8111-111111111111', category: 'access', status: 'pending' }]) }
    },
    audit() {},
    readJsonBody,
    sendJson,
  })

  const notifRes = { writeHead() {}, end() {} }
  admin.handle({ method: 'GET', headers: { host: 'cc.example' } }, notifRes, new URL('http://cc.example/api/access/notifications'))
  await new Promise((r) => setTimeout(r, 20))
  assert.equal(notifRes.status, 200)
  assert.equal(notifRes.payload.unreadCount, 3)
  assert.equal(notifRes.payload.notifications[0].sourceProduct, 'nexus')
  assert.equal(notifRes.payload.notifications[1].sourceProduct, 'secureflow')

  const readNx = { writeHead() {}, end() {} }
  admin.handle({ method: 'POST', headers: { host: 'cc.example', ...write } }, readNx, new URL('http://cc.example/api/access/notifications/33333333-3333-4333-8333-333333333333/read?product=nexus'))
  await new Promise((r) => setTimeout(r, 20))
  assert.equal(readNx.status, 200)
  assert.ok(seen.some((s) => s.url.includes('/api/access-requests/operator/notifications/33333333-3333-4333-8333-333333333333/read') && s.auth === 'Bearer nx-tok'))

  const approveRes = { writeHead() {}, end() {} }
  admin.handle({ method: 'POST', headers: { host: 'cc.example', ...write } }, approveRes, new URL('http://cc.example/api/access/nexus/requests/11111111-1111-4111-8111-111111111111/approve'))
  await new Promise((r) => setTimeout(r, 20))
  assert.equal(approveRes.status, 200)
  assert.equal(approveRes.payload.status, 'approved')
})
