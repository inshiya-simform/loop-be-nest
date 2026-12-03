import { Controller, Get } from '@nestjs/common'
import { ApiBearerAuth, ApiOkResponse, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger'

import type { MeResponse } from './users.mapper.js'
import { UsersService } from './users.service.js'

/** HTTP only: parse input with zod schemas from ./users.schemas.ts, call one service method. */
@ApiTags('users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  @ApiOkResponse({ description: 'The signed-in user: id, name, username, email, initials, color' })
  @ApiUnauthorizedResponse({ description: 'Missing, invalid or expired access token' })
  me(): MeResponse {
    return this.usersService.me()
  }
}
