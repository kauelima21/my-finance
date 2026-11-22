import { Hono } from 'hono'
import { z } from 'zod'
import { MONTH_PATTERN } from '../cards/billing.js'
import { parseJson, parseQuery } from '../http/handlers.js'
import {
  createManualItem,
  deleteManualItem,
  dismissSuggestion,
  getProjection,
  getSuggestions,
  updateManualItem,
} from '../projection/service.js'

const month = z.string().regex(MONTH_PATTERN, 'Mês inválido; use o formato AAAA-MM')
const label = z.string().trim().min(1, 'Informe um nome').max(60, 'Nome com até 60 caracteres')
const amount = z.number({ error: 'Informe um valor' }).positive('O valor precisa ser maior que zero').max(10_000_000)

const createSchema = z.object({
  label,
  amount,
  kind: z.enum(['monthly', 'once'], { error: 'Escolha se repete todo mês ou só neste mês' }),
  month,
  payeeKey: z.string().min(1).max(200).optional(),
})

const updateSchema = z
  .object({ label: label.optional(), amount: amount.optional() })
  .refine((body) => body.label !== undefined || body.amount !== undefined, 'Nada para alterar')

const idParam = (raw: string) => {
  const id = Number(raw)
  return Number.isInteger(id) && id > 0 ? id : -1
}

export const projection = new Hono().get('/', async (c) => {
  const query = parseQuery(c, z.object({ month }))
  return c.json(await getProjection(query.month))
})

export const manualItems = new Hono()
  .post('/', async (c) => c.json(createManualItem(await parseJson(c, createSchema)), 201))
  .patch('/:id', async (c) => c.json(updateManualItem(idParam(c.req.param('id')), await parseJson(c, updateSchema))))
  .delete('/:id', (c) => {
    deleteManualItem(idParam(c.req.param('id')))
    return c.body(null, 204)
  })

export const suggestions = new Hono()
  .get('/', async (c) => c.json(await getSuggestions()))
  .post('/:key/dismiss', (c) => {
    dismissSuggestion(c.req.param('key'))
    return c.body(null, 204)
  })
