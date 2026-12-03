import { createHash } from 'node:crypto'

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common'
import { PasswordHasher, type TokenService } from '@nestjs/authentication'

import { Prisma } from '../../generated/prisma/client.js'
import type { UsersRepository } from '../users/users.repository.js'
import type { AuthUser } from '../users/user.types.js'
import type { AuthRepository } from './auth.repository.js'
import { AuthService } from './auth.service.js'
import type { VerificationMailer } from './verification-mailer.service.js'

const user: AuthUser = {
  id: 'u1',
  name: 'Aarav Shah',
  username: 'aarav',
  email: 'aarav@example.com',
  color: '#E5D9FF',
  emailVerifiedAt: new Date(),
}
const tokens = { accessToken: 'a', expiresIn: 900, refreshToken: 'r' }
const sha = (code: string) => createHash('sha256').update(code).digest('hex')

function setup() {
  const users = {
    create: vi.fn(),
    findByEmail: vi.fn(),
    findCredentials: vi.fn(),
    updatePasswordHash: vi.fn(),
  }
  const authRepository = {
    saveVerificationCode: vi.fn(),
    takeVerificationAttempt: vi.fn(),
    markEmailVerified: vi.fn().mockResolvedValue(true),
  }
  const hasher = new PasswordHasher({ logN: 10 })
  const tokenService = {
    issue: vi.fn().mockResolvedValue(tokens),
    refresh: vi.fn(),
    revoke: vi.fn(),
  }
  const mailer = { sendCode: vi.fn() }
  const service = new AuthService(
    users as unknown as UsersRepository,
    authRepository as unknown as AuthRepository,
    hasher,
    tokenService as unknown as TokenService,
    mailer as unknown as VerificationMailer,
  )
  return { service, users, authRepository, hasher, tokenService, mailer }
}

describe('AuthService', () => {
  describe('signup', () => {
    it('stores a hash, not the password, and emails a 6-digit code whose hash is saved', async () => {
      const { service, users, authRepository, mailer } = setup()
      users.create.mockResolvedValue({ ...user, emailVerifiedAt: null })

      await expect(
        service.signup({
          name: 'Aarav Shah',
          username: 'aarav',
          email: user.email,
          password: 'secret123',
        }),
      ).resolves.toEqual({ email: user.email })

      expect(users.create.mock.calls[0]![0].passwordHash).not.toContain('secret123')
      const code = mailer.sendCode.mock.calls[0]![1] as string
      expect(code).toMatch(/^\d{6}$/)
      expect(authRepository.saveVerificationCode.mock.calls[0]![1]).toBe(sha(code))
    })

    it('maps a unique violation to 409', async () => {
      const { service, users } = setup()
      users.create.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError('dup', { code: 'P2002', clientVersion: 'x' }),
      )
      await expect(
        service.signup({ name: 'A', username: 'aarav', email: user.email, password: 'secret123' }),
      ).rejects.toBeInstanceOf(ConflictException)
    })
  })

  describe('verify', () => {
    it('signs in with the right code', async () => {
      const { service, users, authRepository } = setup()
      users.findByEmail.mockResolvedValue({ ...user, emailVerifiedAt: null })
      authRepository.takeVerificationAttempt.mockResolvedValue(sha('123456'))

      const session = await service.verify({ email: user.email, code: '123456' })

      expect(authRepository.markEmailVerified).toHaveBeenCalledWith(
        'u1',
        sha('123456'),
        expect.any(Date),
      )
      expect(session).toMatchObject({ ...tokens, user: { username: 'aarav', initials: 'AS' } })
    })

    it('rejects a wrong code, an exhausted code and an unknown email alike', async () => {
      const { service, users, authRepository } = setup()
      users.findByEmail.mockResolvedValue({ ...user, emailVerifiedAt: null })
      authRepository.takeVerificationAttempt.mockResolvedValueOnce(sha('123456'))
      await expect(service.verify({ email: user.email, code: '000000' })).rejects.toBeInstanceOf(
        BadRequestException,
      )

      authRepository.takeVerificationAttempt.mockResolvedValueOnce(null)
      await expect(service.verify({ email: user.email, code: '123456' })).rejects.toBeInstanceOf(
        BadRequestException,
      )

      users.findByEmail.mockResolvedValueOnce(null)
      await expect(service.verify({ email: 'x@y.z', code: '123456' })).rejects.toBeInstanceOf(
        BadRequestException,
      )
      expect(authRepository.markEmailVerified).not.toHaveBeenCalled()
    })
  })

  describe('login', () => {
    it('issues tokens for the right password', async () => {
      const { service, users, hasher, tokenService } = setup()
      users.findCredentials.mockResolvedValue({
        user,
        passwordHash: await hasher.hash('secret123'),
      })

      await expect(
        service.login({ identifier: 'aarav', password: 'secret123' }),
      ).resolves.toMatchObject(tokens)
      expect(tokenService.issue).toHaveBeenCalledWith('u1', { method: 'password' })
    })

    it('answers an unknown account and a wrong password the same way, after a hash check', async () => {
      const { service, users, hasher } = setup()
      const verify = vi.spyOn(hasher, 'verify')

      users.findCredentials.mockResolvedValue(null)
      const unknown = service.login({ identifier: 'nobody', password: 'secret123' })
      await expect(unknown).rejects.toBeInstanceOf(UnauthorizedException)
      expect(verify).toHaveBeenCalledWith('secret123', undefined)

      users.findCredentials.mockResolvedValue({
        user,
        passwordHash: await hasher.hash('other-pass'),
      })
      const wrong = service.login({ identifier: 'aarav', password: 'secret123' })
      await expect(wrong).rejects.toThrow('Incorrect email, username or password')
    })

    it('refuses an unverified account only after the password checks out', async () => {
      const { service, users, hasher, tokenService } = setup()
      users.findCredentials.mockResolvedValue({
        user: { ...user, emailVerifiedAt: null },
        passwordHash: await hasher.hash('secret123'),
      })
      await expect(
        service.login({ identifier: 'aarav', password: 'secret123' }),
      ).rejects.toBeInstanceOf(ForbiddenException)
      expect(tokenService.issue).not.toHaveBeenCalled()
    })
  })

  it('resend sends nothing for unknown or verified emails', async () => {
    const { service, users, mailer } = setup()
    users.findByEmail.mockResolvedValueOnce(null).mockResolvedValueOnce(user)
    await service.resend({ email: 'x@y.z' })
    await service.resend({ email: user.email })
    expect(mailer.sendCode).not.toHaveBeenCalled()
  })
})
