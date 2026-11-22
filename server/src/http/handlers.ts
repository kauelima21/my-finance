import type { Context, ErrorHandler, NotFoundHandler } from 'hono'
import { HTTPException } from 'hono/http-exception'
import { z } from 'zod'
import { AppError, UpstreamError, ValidationError } from './errors.js'

/** Every error response has the same shape: `{ error: string }`. */
export const errorHandler: ErrorHandler = (err, c) => {
  if (err instanceof AppError) {
    if (err instanceof UpstreamError) console.error(`${c.req.method} ${c.req.path}: ${err.message}`, err.cause)
    return c.json({ error: err.message }, err.status)
  }
  if (err instanceof HTTPException) {
    return c.json({ error: err.message || 'Requisição inválida' }, err.status)
  }
  console.error(`${c.req.method} ${c.req.path}: erro inesperado`, err)
  return c.json({ error: 'Erro interno. Veja o log da API.' }, 500)
}

export const notFoundHandler: NotFoundHandler = (c) => c.json({ error: 'Rota não encontrada' }, 404)

function validate<T extends z.ZodType>(schema: T, input: unknown): z.infer<T> {
  const result = schema.safeParse(input)
  if (!result.success) throw new ValidationError(z.prettifyError(result.error))
  return result.data
}

export async function parseJson<T extends z.ZodType>(c: Context, schema: T): Promise<z.infer<T>> {
  return validate(schema, await c.req.json().catch(() => null))
}

export function parseQuery<T extends z.ZodType>(c: Context, schema: T): z.infer<T> {
  return validate(schema, c.req.query())
}
