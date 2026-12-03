import { Module } from '@nestjs/common'

import { BlendsController } from './blends.controller.js'
import { BlendsService } from './blends.service.js'

/** Blends: a shared feed mixed from two friends interests (list, candidates, detail). */
@Module({
  controllers: [BlendsController],
  providers: [BlendsService],
})
export class BlendsModule {}
