import { Controller } from '@nestjs/common'
import { ApiTags } from '@nestjs/swagger'

import { BlendsService } from './blends.service.js'

/** HTTP only: parse input with zod schemas from ./blends.schemas.ts, call one service method. */
@ApiTags('blends')
@Controller('blends')
export class BlendsController {
  constructor(private readonly blendsService: BlendsService) {}
}
