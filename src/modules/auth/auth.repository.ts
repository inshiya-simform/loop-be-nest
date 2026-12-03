import { Injectable } from '@nestjs/common'

import { PrismaService } from '../../prisma/prisma.service.js'

/** Prisma queries for email verification codes. */
@Injectable()
export class AuthRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Replaces the user's pending code (resend), resetting the attempt count. */
  async saveVerificationCode(userId: string, codeHash: string, expiresAt: Date): Promise<void> {
    await this.prisma.emailVerificationCode.upsert({
      where: { userId },
      create: { userId, codeHash, expiresAt },
      update: { codeHash, expiresAt, attempts: 0, createdAt: new Date() },
    })
  }

  /**
   * Spends one attempt in a single conditional write, then returns the code's hash; null when
   * there is no live code or its attempts are used up. Counting before comparing means parallel
   * guesses can't exceed the limit.
   */
  async takeVerificationAttempt(
    userId: string,
    now: Date,
    maxAttempts: number,
  ): Promise<string | null> {
    const { count } = await this.prisma.emailVerificationCode.updateMany({
      where: { userId, expiresAt: { gt: now }, attempts: { lt: maxAttempts } },
      data: { attempts: { increment: 1 } },
    })
    if (count === 0) return null
    const row = await this.prisma.emailVerificationCode.findUnique({
      where: { userId },
      select: { codeHash: true },
    })
    return row?.codeHash ?? null
  }

  /** Spends the code and marks the email verified; false if the code was already spent or replaced. */
  markEmailVerified(userId: string, codeHash: string, at: Date): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.emailVerificationCode.deleteMany({ where: { userId, codeHash } })
      if (count !== 1) return false
      await tx.user.update({ where: { id: userId }, data: { emailVerifiedAt: at } })
      return true
    })
  }
}
