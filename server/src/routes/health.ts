import { Hono } from 'hono'
import { db } from '../db/index.js'
import { pluggy } from '../pluggy.js'

export const health = new Hono().get('/', async (c) => {
  let database: 'ok' | 'error' = 'ok'
  try {
    db.prepare('SELECT 1').get()
  } catch (err) {
    console.error('Falha no SQLite:', err)
    database = 'error'
  }

  let pluggyStatus: 'ok' | 'error' = 'ok'
  try {
    // A Pluggy não permite listar items; buscar conectores valida as credenciais.
    await pluggy.fetchConnectors({ name: 'MeuPluggy' })
  } catch (err) {
    console.error('Falha ao autenticar na Pluggy:', err)
    pluggyStatus = 'error'
  }

  const ok = database === 'ok' && pluggyStatus === 'ok'
  return c.json({ status: ok ? 'ok' : 'degraded', database, pluggy: pluggyStatus }, ok ? 200 : 503)
})
