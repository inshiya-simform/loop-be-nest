import { Controller } from '@nestjs/common'
import { ApiTags } from '@nestjs/swagger'

import { UsersService } from './users.service.js'

/** HTTP only: parse input with zod schemas from ./users.schemas.ts, call one service method. */
@ApiTags('users')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}
}
