import { z } from 'zod'

// Kept compatible with the web app's schemas (../loop/src/features/auth/schemas.ts).

const email = z.email('Enter a valid email').transform((value) => value.trim().toLowerCase())

export const signupSchema = z.object({
  name: z.string().trim().min(1, 'Enter your name').max(80, 'At most 80 characters'),
  username: z
    .string()
    .trim()
    .transform((value) => value.replace(/^@/, ''))
    .pipe(
      z
        .string()
        .min(3, 'At least 3 characters')
        .max(24, 'At most 24 characters')
        .regex(/^[a-z0-9._]+$/i, 'Letters, numbers, dots and underscores only'),
    )
    .transform((value) => value.toLowerCase()),
  email,
  password: z.string().min(8, 'At least 8 characters').max(128, 'At most 128 characters'),
})
export type Signup = z.infer<typeof signupSchema>

export const loginSchema = z.object({
  /** Email, username or @username. */
  identifier: z
    .string()
    .trim()
    .min(1, 'Enter your email or username')
    .transform((value) => value.replace(/^@/, '').toLowerCase()),
  password: z.string().min(1, 'Enter your password').max(1024),
  remember: z.boolean().optional(),
})
export type Login = z.infer<typeof loginSchema>

export const verifySchema = z.object({
  email,
  code: z.string().regex(/^\d{6}$/, 'Enter all 6 digits'),
})
export type Verify = z.infer<typeof verifySchema>

export const resendSchema = z.object({ email })
export type Resend = z.infer<typeof resendSchema>

export const refreshTokenSchema = z.object({ refreshToken: z.string().min(1).max(512) })
export type RefreshTokenBody = z.infer<typeof refreshTokenSchema>
