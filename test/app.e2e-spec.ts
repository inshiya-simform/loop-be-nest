import type { INestApplication } from '@nestjs/common'
import { Test, type TestingModule } from '@nestjs/testing'
import request from 'supertest'
import type { App } from 'supertest/types.js'

import { AppModule } from '../src/app.module.js'

// Boots the whole app, so it needs DATABASE_URL pointing at a reachable PostgreSQL.
describe('Health (e2e)', () => {
  let app: INestApplication<App>

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile()

    app = moduleFixture.createNestApplication()
    await app.init()
  })

  afterAll(async () => {
    await app.close()
  })

  it('GET /health answers ok', () => {
    return request(app.getHttpServer()).get('/health').expect(200).expect({ status: 'ok' })
  })
})
