import { Module } from '@nestjs/common'

import { UsersController } from './users.controller.js'
import { UsersService } from './users.service.js'

/** User accounts and the profile page (GET/PATCH /users/me, public profiles). */
@Module({
  controllers: [UsersController],
  providers: [UsersService],
})
export class UsersModule {}
