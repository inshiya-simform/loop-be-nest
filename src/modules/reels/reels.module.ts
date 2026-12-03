import { Module } from '@nestjs/common'

import { ReelsController } from './reels.controller.js'
import { ReelsService } from './reels.service.js'

/** Reel feeds (GET /reels?feed=foryou|friends|mine&cursor=), likes and visibility. */
@Module({
  controllers: [ReelsController],
  providers: [ReelsService],
})
export class ReelsModule {}
