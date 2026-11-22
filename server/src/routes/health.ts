import { Hono } from 'hono'
import { env } from '../env.js'
import { pluggy } from '../pluggy.js'

export const health = new Hono().get('/', async (c) => {
  try {
    // A Pluggy não permite listar items; buscar conectores valida as credenciais.
    await pluggy.fetchConnectors({ name: 'MeuPluggy' })
  } catch (err) {
    console.error('Falha ao autenticar na Pluggy:', err)
    return c.json({ status: 'ok', pluggy: 'error' as const, item: null }, 503)
  }

  if (!env.PLUGGY_ITEM_ID) {
    return c.json({ status: 'ok', pluggy: 'ok' as const, item: null })
  }

  try {
    const item = await pluggy.fetchItem(env.PLUGGY_ITEM_ID)
    return c.json({
      status: 'ok',
      pluggy: 'ok' as const,
      item: {
        id: item.id,
        connector: item.connector.name,
        status: item.status,
        lastUpdatedAt: item.lastUpdatedAt,
      },
    })
  } catch (err) {
    console.error('Falha ao buscar o item da Pluggy:', err)
    return c.json({ status: 'ok', pluggy: 'ok' as const, item: null, itemError: 'PLUGGY_ITEM_ID inválido ou inacessível' })
  }
})
