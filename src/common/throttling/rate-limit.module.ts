import { Module } from '@nestjs/common'
import { APP_GUARD } from '@nestjs/core'
import { ThrottlerModule } from '@nestjs/throttler'

import { AppConfigService } from '../../config/app-config.service.js'
import { UserThrottlerGuard } from './user-throttler.guard.js'

/**
 * Global rate limiting (THROTTLE_LIMIT requests/min). Import it AFTER AuthModule: global guards
 * run in import order, so the user is known here and limits apply per user.
 */
@Module({
  imports: [
    ThrottlerModule.forRootAsync({
      inject: [AppConfigService],
      useFactory: (config: AppConfigService) => ({
        throttlers: [{ ttl: 60_000, limit: config.get('THROTTLE_LIMIT') }],
      }),
    }),
  ],
  providers: [{ provide: APP_GUARD, useClass: UserThrottlerGuard }],
})
export class RateLimitModule {}
