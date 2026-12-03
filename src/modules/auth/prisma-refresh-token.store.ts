import { Injectable } from '@nestjs/common'
import {
  AuthenticationStorage,
  type RefreshTokenRecord,
  type RefreshTokenStore,
} from '@nestjs/authentication'

import type { Prisma } from '../../generated/prisma/client.js'
import { PrismaService } from '../../prisma/prisma.service.js'

/** A revoked family whose tokens are all gone keeps its revocation this long. */
const ORPHAN_REVOCATION_TTL_MS = 365 * 24 * 60 * 60 * 1000

/**
 * Refresh tokens in PostgreSQL, for `TokenService`. Tokens arrive hashed (`id` is a SHA-256).
 * Revocations live in their own table, so they also cover tokens of the family saved later.
 */
@Injectable()
export class PrismaRefreshTokenStore implements RefreshTokenStore {
  constructor(
    private readonly prisma: PrismaService,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ refreshTokens: this })
  }

  async getRefreshToken(id: string): Promise<RefreshTokenRecord | undefined> {
    const row = await this.prisma.refreshToken.findUnique({ where: { id } })
    if (!row) return undefined
    return {
      id: row.id,
      familyId: row.familyId,
      userId: row.userId,
      createdAt: row.createdAt,
      expiresAt: row.expiresAt,
      familyExpiresAt: row.familyExpiresAt,
      ...(row.usedAt ? { usedAt: row.usedAt } : {}),
      ...(row.claims ? { claims: row.claims as Record<string, unknown> } : {}),
    }
  }

  async saveRefreshToken(record: RefreshTokenRecord): Promise<void> {
    await this.prisma.$transaction([
      // Keep the tables bounded: nothing past its family's absolute lifetime matters any more.
      this.prisma.refreshToken.deleteMany({ where: { familyExpiresAt: { lt: record.createdAt } } }),
      this.prisma.revokedRefreshTokenFamily.deleteMany({
        where: { familyExpiresAt: { lt: record.createdAt } },
      }),
      this.prisma.refreshToken.create({
        data: {
          id: record.id,
          familyId: record.familyId,
          userId: record.userId,
          createdAt: record.createdAt,
          expiresAt: record.expiresAt,
          familyExpiresAt: record.familyExpiresAt,
          usedAt: record.usedAt ?? null,
          claims: (record.claims ?? undefined) as Prisma.InputJsonValue | undefined,
        },
      }),
    ])
  }

  /** One conditional write: of concurrent calls, exactly one wins. */
  async markRefreshTokenUsed(id: string, at: Date): Promise<boolean> {
    const { count } = await this.prisma.refreshToken.updateMany({
      where: { id, usedAt: null },
      data: { usedAt: at },
    })
    return count === 1
  }

  async revokeRefreshTokenFamily(familyId: string): Promise<void> {
    const latest = await this.prisma.refreshToken.findFirst({
      where: { familyId },
      select: { familyExpiresAt: true },
      orderBy: { familyExpiresAt: 'desc' },
    })
    const familyExpiresAt =
      latest?.familyExpiresAt ?? new Date(Date.now() + ORPHAN_REVOCATION_TTL_MS)
    // ON CONFLICT DO NOTHING: concurrent revocations of one family (a reuse race) must not collide.
    await this.prisma.revokedRefreshTokenFamily.createMany({
      data: [{ familyId, familyExpiresAt }],
      skipDuplicates: true,
    })
  }

  async isRefreshTokenFamilyRevoked(familyId: string): Promise<boolean> {
    const row = await this.prisma.revokedRefreshTokenFamily.findUnique({
      where: { familyId },
      select: { familyId: true },
    })
    return row !== null
  }

  async revokeUserRefreshTokens(userId: string): Promise<void> {
    const families = await this.prisma.refreshToken.groupBy({
      by: ['familyId'],
      where: { userId },
      _max: { familyExpiresAt: true },
    })
    if (families.length === 0) return
    await this.prisma.revokedRefreshTokenFamily.createMany({
      data: families.map((family) => ({
        familyId: family.familyId,
        familyExpiresAt:
          family._max.familyExpiresAt ?? new Date(Date.now() + ORPHAN_REVOCATION_TTL_MS),
      })),
      skipDuplicates: true,
    })
  }
}
