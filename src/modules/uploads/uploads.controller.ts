import { Controller } from '@nestjs/common'
import { ApiTags } from '@nestjs/swagger'

import { UploadsService } from './uploads.service.js'

/** HTTP only: parse input with zod schemas from ./uploads.schemas.ts, call one service method. */
@ApiTags('uploads')
@Controller('uploads')
export class UploadsController {
  constructor(private readonly uploadsService: UploadsService) {}
}
