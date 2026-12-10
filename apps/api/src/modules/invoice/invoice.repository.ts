import { Inject, Injectable } from '@nestjs/common'
import type { Invoice, InvoicePayment } from '@prisma/client'
import { PRISMA, type PrismaService } from '../../prisma/prisma.client'

export type InvoiceWithPayments = Invoice & { payments: InvoicePayment[] }
export type PaymentWithInvoice = InvoicePayment & { invoice: Invoice }

const PAYMENTS_NEWEST_FIRST = { orderBy: [{ date: 'desc' as const }, { createdAt: 'desc' as const }] }

@Injectable()
export class InvoiceRepository {
  constructor(@Inject(PRISMA) private readonly prisma: PrismaService) {}

  findForMonth(userId: string, month: string): Promise<InvoiceWithPayments[]> {
    return this.prisma.invoice.findMany({ where: { userId, month }, include: { payments: true } })
  }

  findOne(userId: string, accountId: string, month: string): Promise<InvoiceWithPayments | null> {
    return this.prisma.invoice.findFirst({
      where: { userId, accountId, month },
      include: { payments: PAYMENTS_NEWEST_FIRST },
    })
  }

  upsertTotal(userId: string, accountId: string, month: string, totalCents: number): Promise<InvoiceWithPayments> {
    return this.prisma.invoice.upsert({
      where: { accountId_month: { accountId, month } },
      create: { userId, accountId, month, totalCents },
      update: { totalCents },
      include: { payments: PAYMENTS_NEWEST_FIRST },
    })
  }

  addPayment(userId: string, invoiceId: string, date: string, amountCents: number): Promise<InvoicePayment> {
    return this.prisma.invoicePayment.create({
      data: { userId, invoiceId, date: new Date(`${date}T00:00:00Z`), amountCents },
    })
  }

  findPayment(userId: string, id: string): Promise<PaymentWithInvoice | null> {
    return this.prisma.invoicePayment.findFirst({ where: { id, userId }, include: { invoice: true } })
  }

  async deletePayment(userId: string, id: string): Promise<void> {
    await this.prisma.invoicePayment.deleteMany({ where: { id, userId } })
  }
}
