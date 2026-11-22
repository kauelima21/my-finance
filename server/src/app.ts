import { Hono } from 'hono'
import { logger } from 'hono/logger'
import { health } from './routes/health.js'

export const app = new Hono().basePath('/api').use(logger()).route('/health', health)
