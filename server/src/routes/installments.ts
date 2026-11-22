import { Hono } from 'hono'
import { getActiveInstallments } from '../cards/installmentsService.js'

export const installments = new Hono().get('/', async (c) => c.json(await getActiveInstallments()))
