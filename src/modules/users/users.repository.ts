import { Injectable } from '@nestjs/common'

import { PrismaService } from '../../prisma/prisma.service.js'
import type { AuthUser } from './user.types.js'

const authUserSelect = {
  id: true,
  name: true,
  username: true,
  email: true,
  color: true,
  emailVerifiedAt: true,
} as const

/** All Prisma queries on users. The password hash never leaves this class except to the credential check. */
@Injectable()
export class UsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  findById(id: string): Promise<AuthUser | null> {
    return this.prisma.user.findUnique({ where: { id }, select: authUserSelect })
  }

  findByEmail(email: string): Promise<AuthUser | null> {
    return this.prisma.user.findUnique({ where: { email }, select: authUserSelect })
  }

  /** The user and their hash, by email or username (both stored lowercase), or null. */
  async findCredentials(
    identifier: string,
  ): Promise<{ user: AuthUser; passwordHash: string } | null> {
    const row = await this.prisma.user.findFirst({
      where: identifier.includes('@') ? { email: identifier } : { username: identifier },
      select: { ...authUserSelect, passwordHash: true },
    })
    if (!row) return null
    const { passwordHash, ...user } = row
    return { user, passwordHash }
  }

  /** Throws Prisma P2002 when the email or username is taken. */
  create(data: {
    name: string
    username: string
    email: string
    passwordHash: string
  }): Promise<AuthUser> {
    return this.prisma.user.create({ data, select: authUserSelect })
  }

  async updatePasswordHash(id: string, passwordHash: string): Promise<void> {
    await this.prisma.user.update({ where: { id }, data: { passwordHash } })
  }
}
