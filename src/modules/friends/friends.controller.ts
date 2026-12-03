import { Controller } from '@nestjs/common'
import { ApiTags } from '@nestjs/swagger'

import { FriendsService } from './friends.service.js'

/** HTTP only: parse input with zod schemas from ./friends.schemas.ts, call one service method. */
@ApiTags('friends')
@Controller('friends')
export class FriendsController {
  constructor(private readonly friendsService: FriendsService) {}
}
