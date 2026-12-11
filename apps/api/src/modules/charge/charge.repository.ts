import { Inject, Injectable } from '@nestjs/common'
import type { Prisma } from '@prisma/client'
import { PRISMA, setUserInTransaction, type PrismaService } from '../../prisma/prisma.client'

const WITH_SPLITS = {
  account: { select: { name: true, bankLogo: true } },
  splits: {
    select: {
      id: true,
      personId: true,
      amountCents: true,
      person: { select: { name: true, isSelf: true } },
      payments: { select: { installmentNumber: true } },
    },
    orderBy: { createdAt: 'asc' },
  },
} satisfies Prisma.ChargeInclude

export type ChargeWithSplits = Prisma.ChargeGetPayload<{ include: typeof WITH_SPLITS }>

export interface ChargeData {
  accountId: string
  description: string
  amountCents: number
  installmentTotal: number
  firstMonth: string
}

@Injectable()
export class ChargeRepository {
  constructor(@Inject(PRISMA) private readonly prisma: PrismaService) {}

  findStartedBetween(userId: string, fromMonth: string, toMonth: string): Promise<ChargeWithSplits[]> {
    return this.prisma.charge.findMany({
      where: { userId, firstMonth: { gte: fromMonth, lte: toMonth } },
      include: WITH_SPLITS,
      orderBy: { createdAt: 'asc' },
    })
  }

  findById(userId: string, id: string): Promise<ChargeWithSplits | null> {
    return this.prisma.charge.findFirst({ where: { userId, id }, include: WITH_SPLITS })
  }

  create(
    userId: string,
    data: ChargeData,
    splits: { personId: string; amountCents: number }[],
  ): Promise<{ id: string }> {
    return this.prisma.charge.create({
      data: { ...data, userId, splits: { create: splits.map((split) => ({ ...split, userId })) } },
      select: { id: true },
    })
  }

  replace(
    userId: string,
    id: string,
    data: ChargeData,
    splits: { personId: string; amountCents: number }[],
  ): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      await setUserInTransaction(tx, userId)
      const updated = await tx.charge.updateMany({ where: { userId, id }, data })
      if (updated.count === 0) return false
      await tx.split.deleteMany({ where: { userId, chargeId: id } })
      await tx.split.createMany({ data: splits.map((split) => ({ ...split, userId, chargeId: id })) })
      return true
    })
  }

  delete(userId: string, id: string): Promise<Prisma.BatchPayload> {
    return this.prisma.charge.deleteMany({ where: { userId, id } })
  }
}
