import { Controller } from '@nestjs/common'
import { ApiTags } from '@nestjs/swagger'

import { ReelsService } from './reels.service.js'

/** HTTP only: parse input with zod schemas from ./reels.schemas.ts, call one service method. */
@ApiTags('reels')
@Controller('reels')
export class ReelsController {
  constructor(private readonly reelsService: ReelsService) {}
}
