import { Injectable } from '@nestjs/common'
import { ThrottlerGuard } from '@nestjs/throttler'

/** Rate-limits signed-in callers per user, everyone else per IP. Runs after the authentication guard. */
@Injectable()
export class UserThrottlerGuard extends ThrottlerGuard {
  protected override getTracker(req: Record<string, unknown>): Promise<string> {
    const user = req['user'] as { id?: string } | null | undefined
    return Promise.resolve(user?.id ? `user:${user.id}` : `ip:${String(req['ip'])}`)
  }
}
