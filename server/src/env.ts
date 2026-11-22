import { z } from 'zod'

const schema = z.object({
  PLUGGY_CLIENT_ID: z.string({ error: 'PLUGGY_CLIENT_ID não definido no .env' }).min(1, 'PLUGGY_CLIENT_ID não definido no .env'),
  PLUGGY_CLIENT_SECRET: z.string({ error: 'PLUGGY_CLIENT_SECRET não definido no .env' }).min(1, 'PLUGGY_CLIENT_SECRET não definido no .env'),
  DATABASE_PATH: z.string().min(1).default('data/my-finance.db'),
  PORT: z.coerce.number().int().positive().default(3333),
})

const parsed = schema.safeParse(process.env)

if (!parsed.success) {
  console.error('Variáveis de ambiente inválidas:\n' + z.prettifyError(parsed.error))
  process.exit(1)
}

export const env = parsed.data
