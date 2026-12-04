import { Module } from '@nestjs/common'
import { APP_FILTER } from '@nestjs/core'

import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js'
import { RateLimitModule } from './common/throttling/rate-limit.module.js'
import { AppConfigModule } from './config/app-config.module.js'
import { HealthModule } from './health/health.module.js'
import { MailModule } from './mail/mail.module.js'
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
    HealthModule,
    MailModule,

    // Auth first: its global guard must run before the others (rate limiting reads the user).
    AuthModule,
    RateLimitModule,

    // Features
    UsersModule,
    ReelsModule,
    UploadsModule,
    FriendsModule,
    BlendsModule,
  ],
  providers: [{ provide: APP_FILTER, useClass: AllExceptionsFilter }],
})
export class AppModule {}
