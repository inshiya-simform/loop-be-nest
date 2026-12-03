import { Body, Controller, HttpCode, Post } from '@nestjs/common'
import { Public } from '@nestjs/authentication'
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'
import { Throttle } from '@nestjs/throttler'

import { AuthService, type AuthSession } from './auth.service.js'
import {
  loginSchema,
  refreshTokenSchema,
  resendSchema,
  signupSchema,
  verifySchema,
  type Login,
  type RefreshTokenBody,
  type Resend,
  type Signup,
  type Verify,
} from './auth.schemas.js'

/** Brute-force-sensitive routes: 5 per minute per client. */
const STRICT = { default: { limit: 5, ttl: 60_000 } }

/** Sign-up, email OTP verification, login and token refresh. All public: they issue the credentials. */
@ApiTags('auth')
@ApiTooManyRequestsResponse({ description: 'Rate limit exceeded' })
@Public()
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('signup')
  @Throttle(STRICT)
  @ApiCreatedResponse({
    description: 'Account created; a 6-digit code was emailed. Body: { email }',
  })
  @ApiConflictResponse({ description: 'Email or username already taken' })
  signup(@Body({ schema: signupSchema }) body: Signup): Promise<{ email: string }> {
    return this.authService.signup(body)
  }

  @Post('verify')
  @HttpCode(200)
  @Throttle(STRICT)
  @ApiOkResponse({
    description: 'Email verified. Body: { accessToken, expiresIn, refreshToken, user }',
  })
  @ApiBadRequestResponse({ description: 'Invalid or expired code' })
  verify(@Body({ schema: verifySchema }) body: Verify): Promise<AuthSession> {
    return this.authService.verify(body)
  }

  @Post('resend')
  @HttpCode(204)
  @Throttle(STRICT)
  @ApiNoContentResponse({ description: 'A new code was sent if the email has a pending sign-up' })
  resend(@Body({ schema: resendSchema }) body: Resend): Promise<void> {
    return this.authService.resend(body)
  }

  @Post('login')
  @HttpCode(200)
  @Throttle(STRICT)
  @ApiOkResponse({ description: 'Signed in. Body: { accessToken, expiresIn, refreshToken, user }' })
  @ApiUnauthorizedResponse({ description: 'Incorrect email, username or password' })
  @ApiForbiddenResponse({ description: 'Email not verified yet' })
  login(@Body({ schema: loginSchema }) body: Login): Promise<AuthSession> {
    return this.authService.login(body)
  }

  @Post('refresh')
  @HttpCode(200)
  @ApiOkResponse({ description: 'A new pair. Body: { accessToken, expiresIn, refreshToken }' })
  @ApiUnauthorizedResponse({ description: 'Unknown, expired or reused refresh token' })
  refresh(@Body({ schema: refreshTokenSchema }) body: RefreshTokenBody) {
    return this.authService.refresh(body.refreshToken)
  }

  @Post('logout')
  @HttpCode(204)
  @ApiNoContentResponse({ description: 'The refresh token (and its family) is revoked' })
  logout(@Body({ schema: refreshTokenSchema }) body: RefreshTokenBody): Promise<void> {
    return this.authService.logout(body.refreshToken)
  }
}
