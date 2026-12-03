/** The signed-in user as the app sees it: loaded on every request, never carries the password hash. */
export interface AuthUser {
  id: string
  name: string
  username: string
  email: string
  color: string
  emailVerifiedAt: Date | null
}
