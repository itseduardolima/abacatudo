import { Inject, Injectable } from '@nestjs/common'
import type { Account, Prisma } from '@prisma/client'
import { PRISMA, type PrismaService } from '../../prisma/prisma.client'

@Injectable()
export class AccountRepository {
  constructor(@Inject(PRISMA) private readonly prisma: PrismaService) {}

  create(userId: string, data: { name: string; bankLogo: string | null }): Promise<Account> {
    return this.prisma.account.create({ data: { ...data, userId } })
  }

  findMany(userId: string, includeArchived: boolean): Promise<Account[]> {
    return this.prisma.account.findMany({
      where: { userId, ...(includeArchived ? {} : { archivedAt: null }) },
      orderBy: { createdAt: 'asc' },
    })
  }

  findById(userId: string, id: string): Promise<Account | null> {
    return this.prisma.account.findFirst({ where: { userId, id } })
  }

  update(userId: string, id: string, data: { name?: string; bankLogo?: string | null }): Promise<Prisma.BatchPayload> {
    return this.prisma.account.updateMany({ where: { userId, id }, data })
  }

  restore(userId: string, id: string): Promise<Prisma.BatchPayload> {
    return this.prisma.account.updateMany({
      where: { userId, id, archivedAt: { not: null } },
      data: { archivedAt: null },
    })
  }

  archive(userId: string, id: string): Promise<Prisma.BatchPayload> {
    return this.prisma.account.updateMany({ where: { userId, id }, data: { archivedAt: new Date() } })
  }
}
