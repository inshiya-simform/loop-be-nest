import { Module } from '@nestjs/common'

import { FriendsController } from './friends.controller.js'
import { FriendsService } from './friends.service.js'

/** Friend requests, friend list, people search, hide/block. */
@Module({
  controllers: [FriendsController],
  providers: [FriendsService],
})
export class FriendsModule {}
