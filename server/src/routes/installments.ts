import { Hono } from 'hono'
import { z } from 'zod'
import { MONTH_PATTERN } from '../cards/billing.js'
import { getActiveInstallments, getOneTimePurchases } from '../cards/installmentsService.js'
import { parseQuery } from '../http/handlers.js'

const oneTimeQuerySchema = z.object({
  month: z.string().regex(MONTH_PATTERN, 'Mês inválido; use o formato AAAA-MM'),
})

export const installments = new Hono()
  .get('/', async (c) => c.json(await getActiveInstallments()))
  .get('/one-time', async (c) => {
    const { month } = parseQuery(c, oneTimeQuerySchema)
    return c.json(await getOneTimePurchases(month))
  })
