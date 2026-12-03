import { Controller, Get, VERSION_NEUTRAL } from '@nestjs/common'
import { Public } from '@nestjs/authentication'
import { ApiTags } from '@nestjs/swagger'
import { HealthCheck, HealthCheckService } from '@nestjs/terminus'
import { SkipThrottle } from '@nestjs/throttler'

import { DatabaseHealthIndicator } from './database.health.js'

/** Probes for the orchestrator. Served at /health and /ready (no /api/v1 prefix). */
@ApiTags('health')
@Public()
@SkipThrottle()
@Controller({ version: VERSION_NEUTRAL })
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly database: DatabaseHealthIndicator,
  ) {}

  /** Liveness: the process is up. Never touches the database. */
  @Get('health')
  live() {
    return { status: 'ok' }
  }

  /** Readiness: the app can serve traffic. 503 when a dependency is down. */
  @Get('ready')
  @HealthCheck()
  ready() {
    return this.health.check([() => this.database.isHealthy('database')])
  }
}
