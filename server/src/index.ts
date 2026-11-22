import { serve } from '@hono/node-server'
import { app } from './app.js'
import { db } from './db/index.js'
import { env } from './env.js'

const server = serve({ fetch: app.fetch, port: env.PORT }, (info) => {
  console.log(`API em http://localhost:${info.port}/api`)
})

// Stop accepting requests, let in-flight ones finish, then close SQLite so the WAL is checkpointed.
function shutdown(signal: string) {
  console.log(`${signal} recebido, encerrando…`)
  server.close(() => {
    db.close()
    process.exit(0)
  })
  setTimeout(() => process.exit(1), 5000).unref()
}

process.once('SIGINT', () => shutdown('SIGINT'))
process.once('SIGTERM', () => shutdown('SIGTERM'))
