import { Injectable } from '@nestjs/common'
import type { Account } from '@prisma/client'
import type {
  Invoice,
  InvoicePaymentInput,
  InvoicePaymentsResponse,
  MonthSummary,
  StatementsResponse,
  UpdateInvoiceInput,
} from '@gastos/shared'
import { resolveMonthKey } from '../../common/date/timezone'
import { DomainError, NotFoundError } from '../../common/errors/domain.error'
import { AccountRepository } from '../account/account.repository'
import { ChargeService, type ChargeInMonth } from '../charge/charge.service'
import {
  buildStatements,
  computeMonth,
  formatBrl,
  notMineByAccount,
  type MonthCharge,
  type MonthTotals,
} from './invoice.mapper'
import { InvoiceRepository, type InvoiceWithPayments } from './invoice.repository'

@Injectable()
export class InvoiceService {
  constructor(
    private readonly repo: InvoiceRepository,
    private readonly accounts: AccountRepository,
    private readonly charges: ChargeService,
  ) {}

  async getMonth(userId: string, month?: string): Promise<MonthSummary> {
    const key = resolveMonthKey(month)
    const { invoices, totals } = await this.load(userId, key)
    return {
      month: key,
      invoices,
      totalCents: totals.totalCents,
      notMineCents: totals.notMineCents,
      mineCents: totals.mineCents,
      people: totals.people,
    }
  }

  async getTotals(userId: string, month: string): Promise<MonthTotals> {
    return (await this.load(userId, month)).totals
  }

  async getStatements(userId: string, month?: string): Promise<StatementsResponse> {
    const key = resolveMonthKey(month)
    const charges = await this.charges.findInMonth(userId, key)
    return { month: key, statements: buildStatements(charges.map(toMonthCharge), key) }
  }

  async update(
    userId: string,
    accountId: string,
    month: string | undefined,
    input: UpdateInvoiceInput,
  ): Promise<Invoice> {
    const key = resolveMonthKey(month)
    const account = await this.activeAccount(userId, accountId)
    const current = await this.repo.findOne(userId, accountId, key)
    const totalCents = input.totalCents ?? current?.totalCents ?? 0
    const paidCents = sumPayments(current)
    if (totalCents < paidCents) {
      throw new DomainError(
        'TOTAL_BELOW_PAID',
        `O total não pode ficar menor que o já pago (${formatBrl(paidCents)}).`,
        422,
        {
          field: 'totalCents',
        },
      )
    }
    const row = await this.repo.upsertTotal(userId, accountId, key, totalCents)
    return toDto(account, row, await this.notMineFor(userId, key, accountId))
  }

  async listPayments(userId: string, accountId: string, month?: string): Promise<InvoicePaymentsResponse> {
    const key = resolveMonthKey(month)
    const account = await this.accounts.findById(userId, accountId)
    if (!account) throw new NotFoundError('ACCOUNT_NOT_FOUND', 'Cartão não encontrado.')
    return this.paymentsResponse(userId, account, key)
  }

  async addPayment(
    userId: string,
    accountId: string,
    month: string | undefined,
    input: InvoicePaymentInput,
  ): Promise<InvoicePaymentsResponse> {
    const key = resolveMonthKey(month)
    const account = await this.activeAccount(userId, accountId)
    const current = await this.repo.findOne(userId, accountId, key)
    const remainingCents = Math.max((current?.totalCents ?? 0) - sumPayments(current), 0)
    if (!current || input.amountCents > remainingCents) {
      throw new DomainError(
        'PAYMENT_ABOVE_REMAINING',
        `O pagamento passa do que falta da fatura (${formatBrl(remainingCents)}).`,
        422,
        { field: 'amountCents' },
      )
    }
    await this.repo.addPayment(userId, current.id, input.date, input.amountCents)
    return this.paymentsResponse(userId, account, key)
  }

  async deletePayment(userId: string, paymentId: string): Promise<InvoicePaymentsResponse> {
    const payment = await this.repo.findPayment(userId, paymentId)
    if (!payment) throw new NotFoundError('PAYMENT_NOT_FOUND', 'Pagamento não encontrado.')
    const account = await this.accounts.findById(userId, payment.invoice.accountId)
    if (!account) throw new NotFoundError('ACCOUNT_NOT_FOUND', 'Cartão não encontrado.')
    await this.repo.deletePayment(userId, paymentId)
    return this.paymentsResponse(userId, account, payment.invoice.month)
  }

  private async activeAccount(userId: string, accountId: string): Promise<Account> {
    const account = await this.accounts.findById(userId, accountId)
    if (!account || account.archivedAt) throw new NotFoundError('ACCOUNT_NOT_FOUND', 'Cartão não encontrado.')
    return account
  }

  private async notMineFor(userId: string, month: string, accountId: string): Promise<number> {
    const charges = await this.charges.findInMonth(userId, month)
    return notMineByAccount(charges.map(toMonthCharge)).get(accountId) ?? 0
  }

  private async paymentsResponse(userId: string, account: Account, month: string): Promise<InvoicePaymentsResponse> {
    const row = await this.repo.findOne(userId, account.id, month)
    return {
      invoice: toDto(account, row ?? undefined, await this.notMineFor(userId, month, account.id)),
      payments: (row?.payments ?? []).map((payment) => ({
        id: payment.id,
        date: payment.date.toISOString().slice(0, 10),
        amountCents: payment.amountCents,
      })),
    }
  }

  private async load(userId: string, month: string): Promise<{ invoices: Invoice[]; totals: MonthTotals }> {
    const [accounts, rows, charges] = await Promise.all([
      this.accounts.findMany(userId, true),
      this.repo.findForMonth(userId, month),
      this.charges.findInMonth(userId, month),
    ])
    const monthCharges = charges.map(toMonthCharge)
    const byAccount = new Map(rows.map((row) => [row.accountId, row]))
    const notMine = notMineByAccount(monthCharges)
    const invoices = accounts
      .filter((account) => !account.archivedAt || byAccount.has(account.id) || notMine.has(account.id))
      .map((account) => toDto(account, byAccount.get(account.id), notMine.get(account.id) ?? 0))
    return { invoices, totals: computeMonth(invoices, monthCharges) }
  }
}

function sumPayments(row: InvoiceWithPayments | null | undefined): number {
  return (row?.payments ?? []).reduce((sum, payment) => sum + payment.amountCents, 0)
}

function toDto(account: Account, row: InvoiceWithPayments | undefined, notMineCents: number): Invoice {
  const totalCents = row?.totalCents ?? 0
  const paidCents = sumPayments(row)
  return {
    accountId: account.id,
    accountName: account.name,
    bankLogo: account.bankLogo as Invoice['bankLogo'],
    archived: account.archivedAt !== null,
    totalCents,
    notMineCents,
    mineCents: totalCents - notMineCents,
    paidCents,
    remainingCents: Math.max(totalCents - paidCents, 0),
    paid: totalCents > 0 && paidCents >= totalCents,
  }
}

function toMonthCharge({ charge, installmentNumber }: ChargeInMonth): MonthCharge {
  return {
    accountId: charge.accountId,
    description: charge.description,
    installmentNumber,
    installmentTotal: charge.installmentTotal,
    splits: charge.splits.map((split) => ({
      personId: split.personId,
      personName: split.person.name,
      isSelf: split.person.isSelf,
      amountCents: split.amountCents,
    })),
  }
}
