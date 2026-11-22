import { Hono } from 'hono'
import { logger } from 'hono/logger'
import { errorHandler, notFoundHandler } from './http/handlers.js'
import { health } from './routes/health.js'
import { installments } from './routes/installments.js'
import { items } from './routes/items.js'
import { manualItems, projection, suggestions } from './routes/projection.js'
import { accounts, statement, topPayees } from './routes/statement.js'
import { summary } from './routes/summary.js'

export const app = new Hono()
  .basePath('/api')
  .use(logger())
  .route('/health', health)
  .route('/items', items)
  .route('/summary', summary)
  .route('/accounts', accounts)
  .route('/statement', statement)
  .route('/top-payees', topPayees)
  .route('/installments', installments)
  .route('/projection', projection)
  .route('/manual-items', manualItems)
  .route('/suggestions', suggestions)
  .onError(errorHandler)
  .notFound(notFoundHandler)
