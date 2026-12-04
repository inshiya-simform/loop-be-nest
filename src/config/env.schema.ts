import { z } from 'zod'

/**
 * Every environment variable the app reads, validated once at startup by ConfigModule.
 * A missing or malformed value stops the app at boot, not at the first request that needs it.
 * Add new variables here (and to .env.example) — never read process.env elsewhere.
 */
export const envSchema = z
  .object({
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

    /** HS256 secret for access tokens: at least 32 bytes (`openssl rand -base64 32`). */
    JWT_SECRET: z
      .string()
      .refine((value) => Buffer.byteLength(value) >= 32, 'JWT_SECRET must be at least 32 bytes'),
    /** Access-token lifetime, e.g. `15m`. Keep it short: access tokens can't be revoked. */
    JWT_ACCESS_TTL: z
      .string()
      .regex(/^\d+[smhd]$/)
      .default('15m'),
    /** Lifetime of one refresh token, e.g. `30d`. Each refresh issues a new one. */
    JWT_REFRESH_TTL: z
      .string()
      .regex(/^\d+[smhd]$/)
      .default('30d'),

    /**
     * SendGrid API key (Mail Send permission) for OTP emails. Leave empty in development to log
     * emails instead of sending them; production refuses to start without it.
     */
    SENDGRID_API_KEY: z.string().trim().optional(),
    MAIL_FROM: z.string().min(3).default('Loop <no-reply@loop.local>'),
  })
  .refine((env) => env.NODE_ENV !== 'production' || Boolean(env.SENDGRID_API_KEY), {
    message: 'SENDGRID_API_KEY is required in production (verification codes must be emailed)',
    path: ['SENDGRID_API_KEY'],
  })

export type Env = z.infer<typeof envSchema>
