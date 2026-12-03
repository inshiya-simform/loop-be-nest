import { Controller } from '@nestjs/common'
import { ApiTags } from '@nestjs/swagger'

import { AuthService } from './auth.service.js'

/** HTTP only: parse input with zod schemas from ./auth.schemas.ts, call one service method. */
@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}
}
