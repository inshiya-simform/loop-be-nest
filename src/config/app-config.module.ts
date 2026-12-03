import { Global, Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'

import { AppConfigService } from './app-config.service.js'
import { envSchema } from './env.schema.js'

/** Loads and validates .env once; exposes AppConfigService everywhere. */
@Global()
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      validationSchema: envSchema,
    }),
  ],
  providers: [AppConfigService],
  exports: [AppConfigService],
})
export class AppConfigModule {}
