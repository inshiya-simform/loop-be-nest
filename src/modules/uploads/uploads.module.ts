import { Module } from '@nestjs/common'

import { UploadsController } from './uploads.controller.js'
import { UploadsService } from './uploads.service.js'

/** Video upload flow: upload the clip, add details (caption, visibility), publish as a reel. */
@Module({
  controllers: [UploadsController],
  providers: [UploadsService],
})
export class UploadsModule {}
