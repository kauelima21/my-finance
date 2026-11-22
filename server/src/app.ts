import { Hono } from 'hono'
import { logger } from 'hono/logger'
import { health } from './routes/health.js'
import { items } from './routes/items.js'

export const app = new Hono().basePath('/api').use(logger()).route('/health', health).route('/items', items)
