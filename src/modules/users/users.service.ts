import { Injectable } from '@nestjs/common'
import { AuthenticationContext } from '@nestjs/authentication'

import { toMe, type MeResponse } from './users.mapper.js'

/** Use cases and business rules for users. No HTTP types here; data access goes in ./users.repository.ts. */
@Injectable()
export class UsersService {
  constructor(private readonly auth: AuthenticationContext) {}

  /** The signed-in user's profile. */
  me(): MeResponse {
    return toMe(this.auth.requireUser())
  }
}
