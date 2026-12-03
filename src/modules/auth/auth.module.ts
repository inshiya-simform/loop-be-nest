import { Module } from '@nestjs/common'

import { AuthController } from './auth.controller.js'
import { AuthService } from './auth.service.js'

/** Sign-up, email OTP verification, login, resend code. Web app calls POST /auth/signup, /auth/verify, /auth/login, /auth/resend. */
@Module({
  controllers: [AuthController],
  providers: [AuthService],
})
export class AuthModule {}
