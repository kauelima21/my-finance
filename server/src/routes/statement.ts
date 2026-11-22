import { Hono } from 'hono'
import { z } from 'zod'
import { MONTH_PATTERN } from '../cards/billing.js'
import { parseQuery } from '../http/handlers.js'
import { getStatement, getTopPayees, listCheckingAccounts } from '../statement/service.js'

const monthSchema = z.string().regex(MONTH_PATTERN, 'Mês inválido; use o formato AAAA-MM')

const statementQuerySchema = z.object({
  account: z.uuid('Conta inválida'),
  month: monthSchema,
})

const topPayeesQuerySchema = z.object({
  month: monthSchema,
  limit: z.coerce.number().int().min(1).max(20).default(5),
})

export const accounts = new Hono().get('/', async (c) => c.json(await listCheckingAccounts()))

export const statement = new Hono().get('/', async (c) => {
  const { account, month } = parseQuery(c, statementQuerySchema)
  return c.json(await getStatement(account, month))
})

export const topPayees = new Hono().get('/', async (c) => {
  const { month, limit } = parseQuery(c, topPayeesQuerySchema)
  return c.json(await getTopPayees(month, limit))
})
