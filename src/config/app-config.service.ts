import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'

import type { Env } from './env.schema.js'

/**
 * Typed access to the validated environment. Inject this instead of ConfigService
 * so every value has its parsed type (numbers are numbers, lists are arrays).
 */
@Injectable()
export class AppConfigService {
  constructor(private readonly config: ConfigService<Env, true>) {}

  get<K extends keyof Env>(key: K): Env[K] {
    return this.config.get(key, { infer: true })
  }

  get isProduction(): boolean {
    return this.get('NODE_ENV') === 'production'
  }
}
