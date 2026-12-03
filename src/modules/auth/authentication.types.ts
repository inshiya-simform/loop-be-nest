import type { AuthUser } from '../users/user.types.js'

// Types `@CurrentUser()`, `AuthenticationContext.user` and the credential providers once, app-wide.
declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: AuthUser
  }
}
