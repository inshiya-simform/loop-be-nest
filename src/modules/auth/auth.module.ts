import { Module } from '@nestjs/common'
import { AuthenticationModule, type Duration } from '@nestjs/authentication'

import { AppConfigService } from '../../config/app-config.service.js'
import { UsersModule } from '../users/users.module.js'
import './authentication.types.js'
import { AuthController } from './auth.controller.js'
import { AuthRepository } from './auth.repository.js'
import { AuthService } from './auth.service.js'
import { JwtAuth } from './jwt.auth-provider.js'
import { PrismaRefreshTokenStore } from './prisma-refresh-token.store.js'
import { VerificationMailer } from './verification-mailer.service.js'

/**
 * Sign-up, email OTP verification, login, token refresh. Registers the global authentication
 * guard: every route needs `Authorization: Bearer <accessToken>` unless marked `@Public()`.
 */
@Module({
  imports: [
    AuthenticationModule.forRootAsync({
      inject: [AppConfigService],
      useFactory: (config: AppConfigService) => ({
        accessToken: {
          key: config.get('JWT_SECRET'),
          ttl: config.get('JWT_ACCESS_TTL') as Duration,
        },
        refreshToken: { ttl: config.get('JWT_REFRESH_TTL') as Duration },
      }),
    }),
    UsersModule,
  ],
  controllers: [AuthController],
  providers: [AuthService, AuthRepository, JwtAuth, PrismaRefreshTokenStore, VerificationMailer],
})
export class AuthModule {}
