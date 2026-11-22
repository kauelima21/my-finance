import assert from 'node:assert/strict'
import { beforeEach, describe, it } from 'node:test'

// env.ts validates on import, so configure it before loading the app. Nothing here reaches Pluggy.
process.env.PLUGGY_CLIENT_ID = 'test-client'
process.env.PLUGGY_CLIENT_SECRET = 'test-secret'
process.env.DATABASE_PATH = ':memory:'

const { app } = await import('../app.js')
const { db } = await import('../db/index.js')
const { upsertItem } = await import('../items/repository.js')

const ITEM_ID = '11111111-2222-4333-8444-555555555555'

type ErrorBody = { error: string }
const body = <T>(res: Response) => res.json() as Promise<T>

const json = (method: string, payload: unknown) => ({
  method,
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(payload),
})

beforeEach(() => {
  db.exec('DELETE FROM items')
  upsertItem({ id: ITEM_ID, label: 'Nubank', connectorName: 'MeuPluggy', status: 'UPDATED', lastUpdatedAt: null })
})

describe('/api/items', () => {
  it('lists stored items', async () => {
    const res = await app.request('/api/items')

    assert.equal(res.status, 200)
    assert.deepEqual(
      (await body<{ label: string }[]>(res)).map((item) => item.label),
      ['Nubank'],
    )
  })

  it('rejects an invalid id before calling Pluggy', async () => {
    const res = await app.request('/api/items', json('POST', { id: 'not-a-uuid' }))

    assert.equal(res.status, 400)
    assert.match((await body<ErrorBody>(res)).error, /ID do item inválido/)
  })

  it('rejects a body that is not JSON', async () => {
    const res = await app.request('/api/items', { method: 'POST', body: 'nope' })

    assert.equal(res.status, 400)
  })

  it('renames an item', async () => {
    const res = await app.request(`/api/items/${ITEM_ID}`, json('PATCH', { label: '  Nu  ' }))

    assert.equal(res.status, 200)
    assert.equal((await body<{ label: string }>(res)).label, 'Nu')
  })

  it('returns 404 when renaming or removing an unknown item', async () => {
    const rename = await app.request('/api/items/unknown', json('PATCH', { label: 'X' }))
    const remove = await app.request('/api/items/unknown', { method: 'DELETE' })

    assert.equal(rename.status, 404)
    assert.deepEqual(await rename.json(), { error: 'Item não cadastrado' })
    assert.equal(remove.status, 404)
  })

  it('removes an item', async () => {
    const res = await app.request(`/api/items/${ITEM_ID}`, { method: 'DELETE' })

    assert.equal(res.status, 204)
    assert.deepEqual(await (await app.request('/api/items')).json(), [])
  })
})

describe('/api/summary', () => {
  it('rejects a malformed month', async () => {
    const res = await app.request('/api/summary?month=2026-13')

    assert.equal(res.status, 400)
    assert.match((await body<ErrorBody>(res)).error, /AAAA-MM/)
  })
})

describe('/api/statement', () => {
  it('validates the account and month', async () => {
    const res = await app.request('/api/statement?account=nope&month=2026-11')

    assert.equal(res.status, 400)
    assert.match((await body<ErrorBody>(res)).error, /Conta inválida/)
  })

  it('returns 404 for an account outside the registered connections', async () => {
    db.exec('DELETE FROM items') // no connections: nothing is fetched from Pluggy
    const res = await app.request(`/api/statement?account=${ITEM_ID}&month=2026-11`)

    assert.equal(res.status, 404)
  })
})

describe('/api/top-payees', () => {
  it('returns the 3-month window ending at the requested month', async () => {
    db.exec('DELETE FROM items')
    const res = await app.request('/api/top-payees?month=2027-01')

    assert.equal(res.status, 200)
    assert.deepEqual(await res.json(), { from: '2026-11', to: '2027-01', payees: [], errors: [] })
  })
})

describe('/api/installments', () => {
  it('returns no purchases when there are no connections', async () => {
    db.exec('DELETE FROM items')
    const res = await app.request('/api/installments')

    assert.equal(res.status, 200)
    assert.deepEqual(await res.json(), { purchases: [], totals: { remaining: 0, paid: 0, nextMonth: 0 }, errors: [] })
  })
})

describe('unknown routes', () => {
  it('answer with the JSON error shape', async () => {
    const res = await app.request('/api/nope')

    assert.equal(res.status, 404)
    assert.deepEqual(await res.json(), { error: 'Rota não encontrada' })
  })
})
