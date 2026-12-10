import { Inject, Injectable } from '@nestjs/common'
import type { PersonalNote, Prisma } from '@prisma/client'
import { PRISMA, type PrismaService } from '../../prisma/prisma.client'

export interface PersonalNoteRange {
  from: Date
  to: Date
  paid?: boolean
}

export interface PersonalNoteData {
  description: string
  amountCents: number
  date: Date
  paidAt: Date | null
}

@Injectable()
export class PersonalNoteRepository {
  constructor(@Inject(PRISMA) private readonly prisma: PrismaService) {}

  findMany(userId: string, range: PersonalNoteRange): Promise<PersonalNote[]> {
    return this.prisma.personalNote.findMany({
      where: {
        userId,
        date: { gte: range.from, lte: range.to },
        ...(range.paid === undefined ? {} : { paidAt: range.paid ? { not: null } : null }),
      },
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    })
  }

  findById(userId: string, id: string): Promise<PersonalNote | null> {
    return this.prisma.personalNote.findFirst({ where: { userId, id } })
  }

  create(userId: string, data: PersonalNoteData): Promise<PersonalNote> {
    return this.prisma.personalNote.create({ data: { userId, ...data } })
  }

  update(userId: string, id: string, data: PersonalNoteData): Promise<Prisma.BatchPayload> {
    return this.prisma.personalNote.updateMany({ where: { userId, id }, data })
  }

  delete(userId: string, id: string): Promise<Prisma.BatchPayload> {
    return this.prisma.personalNote.deleteMany({ where: { userId, id } })
  }
}
