import { Hono } from 'hono'
import { z } from 'zod'
import { MONTH_PATTERN } from '../cards/billing.js'
import { buildSummary } from '../cards/summary.js'
import { parseQuery } from '../http/handlers.js'

const summaryQuerySchema = z.object({
  month: z.string().regex(MONTH_PATTERN, 'Mês inválido; use o formato AAAA-MM').optional(),
})

export const summary = new Hono().get('/', async (c) => {
  const { month } = parseQuery(c, summaryQuerySchema)
  return c.json(await buildSummary(month))
})
