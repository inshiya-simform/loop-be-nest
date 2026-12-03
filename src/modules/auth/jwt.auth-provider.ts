import { Injectable } from '@nestjs/common'
import { AuthenticationRegistry, JwtBearerProvider, type JwtClaims } from '@nestjs/authentication'

import { UsersRepository } from '../users/users.repository.js'
import type { AuthUser } from '../users/user.types.js'

/**
 * `Authorization: Bearer <access token>`. Verifies with the module's `accessToken` options and
 * loads the user on every request, so a deleted user is signed out at once.
 */
@Injectable()
export class JwtAuth extends JwtBearerProvider<AuthUser> {
  constructor(
    private readonly users: UsersRepository,
    registry: AuthenticationRegistry,
  ) {
    super()
    registry.registerProvider(this)
  }

  validate({ sub }: JwtClaims): Promise<AuthUser | null> | null {
    return sub ? this.users.findById(sub) : null
  }
}
