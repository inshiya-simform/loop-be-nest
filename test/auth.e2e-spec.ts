import { randomUUID } from 'node:crypto'

import { StandardSchemaValidationPipe, VersioningType, type INestApplication } from '@nestjs/common'
import {
  AuthenticationStorage,
  PasswordHasher,
  type RefreshTokenStore,
} from '@nestjs/authentication'
import { authenticationStoreContract } from '@nestjs/authentication/testing'
import { Test } from '@nestjs/testing'
import request from 'supertest'
import type { App } from 'supertest/types.js'

import { AppModule } from '../src/app.module.js'
import { PrismaRefreshTokenStore } from '../src/modules/auth/prisma-refresh-token.store.js'
import { VerificationMailer } from '../src/modules/auth/verification-mailer.service.js'
import { PrismaService } from '../src/prisma/prisma.service.js'

// Boots the whole app against the DATABASE_URL PostgreSQL. Each run uses fresh, unique accounts.
describe('Auth (e2e)', () => {
  let app: INestApplication<App>
  let prisma: PrismaService
  const codes = new Map<string, string>()
  const suffix = randomUUID().slice(0, 8)
  const account = {
    name: 'E2E Tester',
    username: `e2e_${suffix}`,
    email: `e2e_${suffix}@example.com`,
    password: 'correct horse',
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PasswordHasher)
      .useValue(new PasswordHasher({ logN: 10 }))
      .overrideProvider(VerificationMailer)
      .useValue({ sendCode: (u: { email: string }, code: string) => codes.set(u.email, code) })
      .compile()

    app = moduleRef.createNestApplication()
    app.setGlobalPrefix('api', { exclude: ['health', 'ready'] })
    app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' })
    app.useGlobalPipes(new StandardSchemaValidationPipe())
    await app.init()
    prisma = app.get(PrismaService)
  })

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: { startsWith: `e2e_${suffix}` } } })
    await app.close()
  })

  const api = () => request(app.getHttpServer())

  it('keeps /health public and closes everything else', async () => {
    await api().get('/health').expect(200)
    const res = await api().get('/api/v1/users/me').expect(401)
    expect(typeof res.body.message).toBe('string')
  })

  it('signs up, verifies by code, and reaches /users/me with the access token', async () => {
    await api()
      .post('/api/v1/auth/signup')
      .send({ ...account, username: `@${account.username}` })
      .expect(201)
    await api().post('/api/v1/auth/signup').send(account).expect(409)

    // Unverified: right password is refused with 403, wrong one with 401.
    await api()
      .post('/api/v1/auth/login')
      .send({ identifier: account.email, password: account.password })
      .expect(403)
    await api()
      .post('/api/v1/auth/login')
      .send({ identifier: account.email, password: 'wrong pass' })
      .expect(401)

    await api()
      .post('/api/v1/auth/verify')
      .send({ email: account.email, code: '000000' })
      .expect(400)
    const verified = await api()
      .post('/api/v1/auth/verify')
      .send({ email: account.email, code: codes.get(account.email) })
      .expect(200)
    expect(verified.body).toMatchObject({
      accessToken: expect.any(String),
      refreshToken: expect.any(String),
    })

    const me = await api()
      .get('/api/v1/users/me')
      .auth(verified.body.accessToken, { type: 'bearer' })
      .expect(200)
    expect(me.body).toEqual({
      id: expect.any(String),
      name: account.name,
      username: account.username,
      email: account.email,
      initials: 'ET',
      color: '#E5D9FF',
    })
    expect(me.body).not.toHaveProperty('passwordHash')

    // The code is spent.
    await api()
      .post('/api/v1/auth/verify')
      .send({ email: account.email, code: codes.get(account.email) })
      .expect(400)
  })

  it('logs in by username, rotates refresh tokens, detects reuse and logs out', async () => {
    const login = await api()
      .post('/api/v1/auth/login')
      .send({
        identifier: `@${account.username.toUpperCase()}`,
        password: account.password,
        remember: true,
      })
      .expect(200)
    const first = login.body.refreshToken as string

    const rotated = await api()
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: first })
      .expect(200)
    // Reusing the spent token revokes the whole family, including the newer token.
    await api().post('/api/v1/auth/refresh').send({ refreshToken: first }).expect(401)
    await api()
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: rotated.body.refreshToken })
      .expect(401)

    const again = await api()
      .post('/api/v1/auth/login')
      .send({ identifier: account.email, password: account.password })
      .expect(200)
    await api()
      .post('/api/v1/auth/logout')
      .send({ refreshToken: again.body.refreshToken })
      .expect(204)
    await api()
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: again.body.refreshToken })
      .expect(401)
  })

  it('rejects a forged token', async () => {
    await api().get('/api/v1/users/me').auth('a.b.c', { type: 'bearer' }).expect(401)
  })

  describe('PrismaRefreshTokenStore contract', () => {
    it('passes the @nestjs/authentication store contract', async () => {
      // The contract's user ids ("user-<uuid>") become real users (uuid column, FK), translated both ways.
      const toDb = new Map<string, string>()
      const fromDb = new Map<string, string>()
      const dbUser = async (userId: string) => {
        let id = toDb.get(userId)
        if (!id) {
          id = randomUUID()
          toDb.set(userId, id)
          fromDb.set(id, userId)
          await prisma.user.create({
            data: {
              id,
              name: 'contract',
              username: `e2e_${suffix}_${id.slice(0, 8)}`,
              email: `e2e_${suffix}_${id}@example.com`,
              passwordHash: 'x',
            },
          })
        }
        return id
      }
      const cases = authenticationStoreContract(
        () => {
          const storage = { registerSource: () => undefined } as unknown as AuthenticationStorage
          const store = new PrismaRefreshTokenStore(prisma, storage)
          const refreshTokens: RefreshTokenStore = {
            getRefreshToken: async (id) => {
              const record = await store.getRefreshToken(id)
              return record && { ...record, userId: fromDb.get(record.userId) ?? record.userId }
            },
            saveRefreshToken: async (record) =>
              store.saveRefreshToken({ ...record, userId: await dbUser(record.userId) }),
            markRefreshTokenUsed: (id, at) => store.markRefreshTokenUsed(id, at),
            revokeRefreshTokenFamily: (familyId) => store.revokeRefreshTokenFamily(familyId),
            isRefreshTokenFamilyRevoked: (familyId) => store.isRefreshTokenFamilyRevoked(familyId),
            revokeUserRefreshTokens: async (userId) =>
              store.revokeUserRefreshTokens(await dbUser(userId)),
          }
          return { refreshTokens }
        },
        { contracts: ['refreshTokens'], concurrent: true },
      )
      for (const c of cases) {
        try {
          await c.run()
        } catch (error) {
          throw new Error(`${c.name}: ${(error as Error).message}`, { cause: error })
        }
      }
    })
  })
})
