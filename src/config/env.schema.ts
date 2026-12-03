import { z } from 'zod'

/**
 * Every environment variable the app reads, validated once at startup by ConfigModule.
 * A missing or malformed value stops the app at boot, not at the first request that needs it.
 * Add new variables here (and to .env.example) — never read process.env elsewhere.
 */
export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),

  /** PostgreSQL connection string used by Prisma. */
  DATABASE_URL: z.string().min(1).startsWith('postgres'),

  /** Comma-separated list of origins allowed by CORS (the Loop web app). */
  CORS_ORIGINS: z
    .string()
    .default('http://localhost:5173')
    .transform((value) =>
      value
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean),
    ),

  /** Requests per minute per client before the API answers 429. */
  THROTTLE_LIMIT: z.coerce.number().int().positive().default(100),
})

export type Env = z.infer<typeof envSchema>
