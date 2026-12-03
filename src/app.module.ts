import { Module } from '@nestjs/common'
import { APP_FILTER, APP_GUARD } from '@nestjs/core'
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler'

import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js'
import { AppConfigModule } from './config/app-config.module.js'
import { AppConfigService } from './config/app-config.service.js'
import { HealthModule } from './health/health.module.js'
import { AuthModule } from './modules/auth/auth.module.js'
import { BlendsModule } from './modules/blends/blends.module.js'
import { FriendsModule } from './modules/friends/friends.module.js'
import { ReelsModule } from './modules/reels/reels.module.js'
import { UploadsModule } from './modules/uploads/uploads.module.js'
import { UsersModule } from './modules/users/users.module.js'
import { PrismaModule } from './prisma/prisma.module.js'

/** Composes infrastructure, feature modules and app-wide providers. No controllers of its own. */
@Module({
  imports: [
    // Infrastructure
    AppConfigModule,
    PrismaModule,
    ThrottlerModule.forRootAsync({
      inject: [AppConfigService],
      useFactory: (config: AppConfigService) => ({
        throttlers: [{ ttl: 60_000, limit: config.get('THROTTLE_LIMIT') }],
      }),
    }),
    HealthModule,

    // Features
    AuthModule,
    UsersModule,
    ReelsModule,
    UploadsModule,
    FriendsModule,
    BlendsModule,
  ],
  providers: [
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    // Move into a module imported after AuthModule once auth exists, so limits can be per user.
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
