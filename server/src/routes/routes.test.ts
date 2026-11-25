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
  db.exec('DELETE FROM items; DELETE FROM manual_items; DELETE FROM dismissed_suggestions')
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

  it('lists no one-time purchases when there are no connections', async () => {
    db.exec('DELETE FROM items')
    const res = await app.request('/api/installments/one-time?month=2026-12')

    assert.equal(res.status, 200)
    assert.deepEqual(await res.json(), { month: '2026-12', purchases: [], total: 0, errors: [] })
  })

  it('rejects an invalid month for one-time purchases', async () => {
    const res = await app.request('/api/installments/one-time?month=2026-13')

    assert.equal(res.status, 400)
    assert.match((await body<ErrorBody>(res)).error, /Mês inválido/)
  })
})

describe('/api/manual-items and /api/projection', () => {
  const create = (payload: unknown) => app.request('/api/manual-items', json('POST', payload))

  it('projects monthly items from their start month on and one-off items only in their month', async () => {
    db.exec('DELETE FROM items') // no cards: bills total 0 without calling Pluggy
    assert.equal((await create({ label: 'Aluguel', amount: 1200, kind: 'monthly', month: '2026-12' })).status, 201)
    await create({ label: 'IPVA', amount: 800.5, kind: 'once', month: '2027-01' })

    const december = await body<{ total: number; manual: { items: { label: string }[] } }>(
      await app.request('/api/projection?month=2026-12'),
    )
    const january = await body<{ total: number }>(await app.request('/api/projection?month=2027-01'))
    const november = await body<{ total: number }>(await app.request('/api/projection?month=2026-11'))

    assert.deepEqual([december.total, december.manual.items.map((i) => i.label)], [1200, ['Aluguel']])
    assert.equal(january.total, 2000.5)
    assert.equal(november.total, 0)
  })

  it('validates new items', async () => {
    const res = await create({ label: '', amount: -5, kind: 'sometimes', month: '2026-13' })

    assert.equal(res.status, 400)
    const { error } = await body<ErrorBody>(res)
    for (const message of ['Informe um nome', 'maior que zero', 'Escolha se repete', 'AAAA-MM']) assert.match(error, new RegExp(message))
  })

  it('edits and removes an item, and answers 404 for unknown ids', async () => {
    const item = await body<{ id: number }>(await create({ label: 'Escola', amount: 900, kind: 'monthly', month: '2026-12' }))

    const edited = await app.request(`/api/manual-items/${item.id}`, json('PATCH', { amount: 950 }))
    assert.equal((await body<{ amount: number; label: string }>(edited)).amount, 950)
    assert.equal((await app.request(`/api/manual-items/${item.id}`, { method: 'DELETE' })).status, 204)
    assert.equal((await app.request(`/api/manual-items/${item.id}`, { method: 'DELETE' })).status, 404)
    assert.equal((await app.request('/api/manual-items/abc', json('PATCH', { amount: 1 }))).status, 404)
  })
})

describe('/api/suggestions', () => {
  it('records a dismissed suggestion', async () => {
    const res = await app.request('/api/suggestions/doc%3A123/dismiss', { method: 'POST' })

    assert.equal(res.status, 204)
    assert.equal((db.prepare('SELECT payee_key FROM dismissed_suggestions').get() as { payee_key: string }).payee_key, 'doc:123')
  })

  it('returns the last 3 complete months as the window', async () => {
    db.exec('DELETE FROM items')
    const res = await body<{ from: string; to: string; suggestions: unknown[] }>(await app.request('/api/suggestions'))

    assert.equal(res.suggestions.length, 0)
    assert.match(res.from, /^\d{4}-\d{2}$/)
    assert.ok(res.from < res.to)
  })
})

describe('unknown routes', () => {
  it('answer with the JSON error shape', async () => {
    const res = await app.request('/api/nope')

    assert.equal(res.status, 404)
    assert.deepEqual(await res.json(), { error: 'Rota não encontrada' })
  })
})
