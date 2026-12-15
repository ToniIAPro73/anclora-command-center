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
