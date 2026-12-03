import { Global, Module } from '@nestjs/common'

import { PrismaService } from './prisma.service.js'

/** Database infrastructure. Global so feature modules can inject PrismaService directly. */
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
