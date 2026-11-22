import { Hono } from 'hono'
import { logger } from 'hono/logger'
import { errorHandler, notFoundHandler } from './http/handlers.js'
import { health } from './routes/health.js'
import { items } from './routes/items.js'
import { summary } from './routes/summary.js'

export const app = new Hono()
  .basePath('/api')
  .use(logger())
  .route('/health', health)
  .route('/items', items)
  .route('/summary', summary)
  .onError(errorHandler)
  .notFound(notFoundHandler)
