import { Hono } from 'hono'
import { z } from 'zod'
import { parseJson } from '../http/handlers.js'
import { listItems, registerItem, removeItem, renameItem } from '../items/service.js'

const labelSchema = z.string().trim().min(1, 'Nome não pode ser vazio').max(60, 'Nome com até 60 caracteres')

const createItemSchema = z.object({
  id: z.uuid('ID do item inválido'),
  label: labelSchema.optional(),
})

const updateItemSchema = z.object({ label: labelSchema })

export const items = new Hono()
  .get('/', (c) => c.json(listItems()))
  .post('/', async (c) => c.json(await registerItem(await parseJson(c, createItemSchema)), 201))
  .patch('/:id', async (c) => {
    const { label } = await parseJson(c, updateItemSchema)
    return c.json(renameItem(c.req.param('id'), label))
  })
  .delete('/:id', (c) => {
    removeItem(c.req.param('id'))
    return c.body(null, 204)
  })
