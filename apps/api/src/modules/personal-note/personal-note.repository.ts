import { Inject, Injectable } from '@nestjs/common'
import type { Prisma } from '@prisma/client'
import { PRISMA, setUserInTransaction, type PrismaService } from '../../prisma/prisma.client'

const WITH_DETAILS = {
  account: { select: { name: true, bankLogo: true } },
  payments: { select: { installmentNumber: true } },
} as const

export type PersonalNoteWithDetails = Prisma.PersonalNoteGetPayload<{ include: typeof WITH_DETAILS }>

export interface PersonalNoteData {
  accountId: string
  description: string
  amountCents: number
  installmentTotal: number
  firstDate: Date
}

@Injectable()
export class PersonalNoteRepository {
  constructor(@Inject(PRISMA) private readonly prisma: PrismaService) {}

  findStartedBetween(userId: string, from: Date, to: Date): Promise<PersonalNoteWithDetails[]> {
    return this.prisma.personalNote.findMany({
      where: { userId, firstDate: { gte: from, lte: to } },
      include: WITH_DETAILS,
    })
  }

  findById(userId: string, id: string): Promise<PersonalNoteWithDetails | null> {
    return this.prisma.personalNote.findFirst({ where: { userId, id }, include: WITH_DETAILS })
  }

  create(userId: string, data: PersonalNoteData, paidInstallment: number | null): Promise<PersonalNoteWithDetails> {
    return this.prisma.personalNote.create({
      data: {
        userId,
        ...data,
        ...(paidInstallment === null ? {} : { payments: { create: { userId, installmentNumber: paidInstallment } } }),
      },
      include: WITH_DETAILS,
    })
  }

  replace(userId: string, id: string, data: PersonalNoteData, installment: number, paid: boolean): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      await setUserInTransaction(tx, userId)
      const updated = await tx.personalNote.updateMany({ where: { userId, id }, data })
      if (updated.count === 0) return false
      await tx.personalNotePayment.deleteMany({
        where: {
          userId,
          noteId: id,
          OR: [
            { installmentNumber: { gt: data.installmentTotal } },
            ...(paid ? [] : [{ installmentNumber: installment }]),
          ],
        },
      })
      if (paid) {
        await tx.personalNotePayment.upsert({
          where: { noteId_installmentNumber: { noteId: id, installmentNumber: installment } },
          create: { userId, noteId: id, installmentNumber: installment },
          update: {},
        })
      }
      return true
    })
  }

  setPaid(userId: string, id: string, installmentNumber: number, paid: boolean): Promise<unknown> {
    if (!paid) {
      return this.prisma.personalNotePayment.deleteMany({ where: { userId, noteId: id, installmentNumber } })
    }
    return this.prisma.personalNotePayment.upsert({
      where: { noteId_installmentNumber: { noteId: id, installmentNumber } },
      create: { userId, noteId: id, installmentNumber },
      update: {},
    })
  }

  delete(userId: string, id: string): Promise<Prisma.BatchPayload> {
    return this.prisma.personalNote.deleteMany({ where: { userId, id } })
  }
}
