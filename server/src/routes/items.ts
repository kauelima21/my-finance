import { Hono } from 'hono'
import { z } from 'zod'
import { deleteItem, getItem, listItems, renameItem, upsertItem } from '../items/repository.js'
import { pluggy } from '../pluggy.js'

const labelSchema = z.string().trim().min(1, 'Nome não pode ser vazio').max(60, 'Nome com até 60 caracteres')

const createItemSchema = z.object({
  id: z.uuid('ID do item inválido'),
  label: labelSchema.optional(),
})

const updateItemSchema = z.object({ label: labelSchema })

export const items = new Hono()
  .get('/', (c) => c.json(listItems()))

  // Registers (or re-syncs) an item: confirms it exists on Pluggy before storing it.
  .post('/', async (c) => {
    const body = createItemSchema.safeParse(await c.req.json().catch(() => null))
    if (!body.success) {
      return c.json({ error: z.prettifyError(body.error) }, 400)
    }

    const { id, label } = body.data
    try {
      const [item, accounts] = await Promise.all([pluggy.fetchItem(id), pluggy.fetchAccounts(id, 'BANK')])
      const saved = upsertItem({
        id: item.id,
        label: label ?? getItem(id)?.label ?? accounts.results[0]?.name ?? item.connector.name,
        connectorName: item.connector.name,
        status: item.status,
        lastUpdatedAt: item.lastUpdatedAt ? new Date(item.lastUpdatedAt).toISOString() : null,
      })
      return c.json(saved, 201)
    } catch (err) {
      console.error(`Falha ao buscar o item ${id} na Pluggy:`, err)
      return c.json({ error: 'Item não encontrado na Pluggy ou inacessível com estas credenciais' }, 422)
    }
  })

  .patch('/:id', async (c) => {
    const body = updateItemSchema.safeParse(await c.req.json().catch(() => null))
    if (!body.success) {
      return c.json({ error: z.prettifyError(body.error) }, 400)
    }
    const updated = renameItem(c.req.param('id'), body.data.label)
    return updated ? c.json(updated) : c.json({ error: 'Item não cadastrado' }, 404)
  })

  // Only forgets the item locally; the connection on Pluggy/MeuPluggy is untouched.
  .delete('/:id', (c) => {
    return deleteItem(c.req.param('id')) ? c.body(null, 204) : c.json({ error: 'Item não cadastrado' }, 404)
  })
