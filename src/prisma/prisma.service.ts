import { Injectable, Logger, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common'
import { PrismaPg } from '@prisma/adapter-pg'

import { AppConfigService } from '../config/app-config.service.js'
import { PrismaClient } from '../generated/prisma/client.js'

/**
 * The app's single Prisma client (one connection pool). Inject it into repositories;
 * never create `new PrismaClient()` anywhere else.
 */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name)

  constructor(config: AppConfigService) {
    super({ adapter: new PrismaPg({ connectionString: config.get('DATABASE_URL') }) })
  }

  /** Fail fast: a bad DATABASE_URL or unreachable database stops the app at boot. */
  async onModuleInit(): Promise<void> {
    await this.$queryRaw`SELECT 1`
    this.logger.log('Connected to PostgreSQL')
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect()
  }
}
