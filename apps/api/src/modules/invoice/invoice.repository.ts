import { Inject, Injectable } from '@nestjs/common'
import type { Invoice } from '@prisma/client'
import { PRISMA, type PrismaService } from '../../prisma/prisma.client'

@Injectable()
export class InvoiceRepository {
  constructor(@Inject(PRISMA) private readonly prisma: PrismaService) {}

  findForMonth(userId: string, month: string): Promise<Invoice[]> {
    return this.prisma.invoice.findMany({ where: { userId, month } })
  }

  upsert(
    userId: string,
    accountId: string,
    month: string,
    data: { totalCents?: number; paidAt?: Date | null },
  ): Promise<Invoice> {
    return this.prisma.invoice.upsert({
      where: { accountId_month: { accountId, month } },
      create: { userId, accountId, month, ...data },
      update: data,
    })
  }
}
