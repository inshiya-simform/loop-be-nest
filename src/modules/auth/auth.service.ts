import { createHash, randomInt, timingSafeEqual } from 'node:crypto'

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common'
import { PasswordHasher, TokenService, type TokenPair } from '@nestjs/authentication'

import { Prisma } from '../../generated/prisma/client.js'
import { UsersRepository } from '../users/users.repository.js'
import { toMe, type MeResponse } from '../users/users.mapper.js'
import type { AuthUser } from '../users/user.types.js'
import { AuthRepository } from './auth.repository.js'
import type { Login, Resend, Signup, Verify } from './auth.schemas.js'
import { VerificationMailer } from './verification-mailer.service.js'

export const CODE_TTL_MS = 10 * 60 * 1000
export const MAX_CODE_ATTEMPTS = 5

export type AuthSession = TokenPair & { user: MeResponse }

const INVALID_CODE = 'That code is invalid or has expired'
const INVALID_CREDENTIALS = 'Incorrect email, username or password'

function hashCode(code: string): string {
  return createHash('sha256').update(code).digest('hex')
}

/** Sign-up with email OTP, sign-in with password, JWT access + rotating refresh tokens. */
@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name)

  constructor(
    private readonly users: UsersRepository,
    private readonly authRepository: AuthRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokens: TokenService,
    private readonly mailer: VerificationMailer,
  ) {}

  /** Creates an unverified account and emails a 6-digit code. */
  async signup(input: Signup): Promise<{ email: string }> {
    const passwordHash = await this.passwordHasher.hash(input.password)
    let user: AuthUser
    try {
      user = await this.users.create({
        name: input.name,
        username: input.username,
        email: input.email,
        passwordHash,
      })
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('That email or username is already taken')
      }
      throw error
    }
    this.logger.log(`User ${user.id} signed up`)
    await this.sendCode(user)
    return { email: user.email }
  }

  /** Spends the code, marks the email verified and signs the user in. */
  async verify({ email, code }: Verify): Promise<AuthSession> {
    const user = await this.users.findByEmail(email)
    if (!user || user.emailVerifiedAt) throw new BadRequestException(INVALID_CODE)

    const storedHash = await this.authRepository.takeVerificationAttempt(
      user.id,
      new Date(),
      MAX_CODE_ATTEMPTS,
    )
    const givenHash = hashCode(code)
    if (
      !storedHash ||
      !timingSafeEqual(Buffer.from(storedHash, 'hex'), Buffer.from(givenHash, 'hex'))
    ) {
      throw new BadRequestException(INVALID_CODE)
    }
    if (!(await this.authRepository.markEmailVerified(user.id, storedHash, new Date()))) {
      throw new BadRequestException(INVALID_CODE)
    }
    return this.session(user, 'email-otp')
  }

  /** Sends a new code. Answers the same whether or not the email has a pending sign-up. */
  async resend({ email }: Resend): Promise<void> {
    const user = await this.users.findByEmail(email)
    if (user && !user.emailVerifiedAt) await this.sendCode(user)
  }

  async login({ identifier, password }: Login): Promise<AuthSession> {
    const found = await this.users.findCredentials(identifier)
    // Always check a hash (a dummy one when there's no account), so timing doesn't reveal accounts.
    const valid = await this.passwordHasher.verify(password, found?.passwordHash)
    if (!valid || !found) throw new UnauthorizedException(INVALID_CREDENTIALS)

    if (this.passwordHasher.needsRehash(found.passwordHash)) {
      await this.users.updatePasswordHash(found.user.id, await this.passwordHasher.hash(password))
    }
    if (!found.user.emailVerifiedAt) {
      throw new ForbiddenException('Verify your email before signing in')
    }
    return this.session(found.user, 'password')
  }

  /** A new token pair; an unknown, expired or reused refresh token is a 401 (reuse signs out the family). */
  refresh(refreshToken: string): Promise<TokenPair> {
    return this.tokens.refresh(refreshToken)
  }

  /** Signs out the device holding this refresh token. Same answer for unknown tokens. */
  async logout(refreshToken: string): Promise<void> {
    await this.tokens.revoke(refreshToken)
  }

  private async session(user: AuthUser, method: string): Promise<AuthSession> {
    const tokens = await this.tokens.issue(user.id, { method })
    return { ...tokens, user: toMe(user) }
  }

  private async sendCode(user: AuthUser): Promise<void> {
    const code = randomInt(0, 1_000_000).toString().padStart(6, '0')
    await this.authRepository.saveVerificationCode(
      user.id,
      hashCode(code),
      new Date(Date.now() + CODE_TTL_MS),
    )
    await this.mailer.sendCode(user, code)
  }
}
