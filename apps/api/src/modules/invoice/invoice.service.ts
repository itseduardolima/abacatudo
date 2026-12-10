import { Injectable } from '@nestjs/common'
import type { Account, Invoice as InvoiceRow } from '@prisma/client'
import type { Invoice, MonthSummary, StatementsResponse, UpdateInvoiceInput } from '@gastos/shared'
import { resolveMonthKey } from '../../common/date/timezone'
import { DomainError, NotFoundError } from '../../common/errors/domain.error'
import { AccountRepository } from '../account/account.repository'
import { ChargeService, type ChargeInMonth } from '../charge/charge.service'
import { buildStatements, computeMonth, notMineByAccount, type MonthCharge, type MonthTotals } from './invoice.mapper'
import { InvoiceRepository } from './invoice.repository'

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
    const account = await this.accounts.findById(userId, accountId)
    if (!account || account.archivedAt) throw new NotFoundError('ACCOUNT_NOT_FOUND', 'Cartão não encontrado.')
    const current = (await this.repo.findForMonth(userId, key)).find((row) => row.accountId === accountId)
    const totalCents = input.totalCents ?? current?.totalCents ?? 0
    const paidCents = input.paidCents ?? current?.paidCents ?? 0
    if (paidCents > totalCents) {
      throw new DomainError('PAID_ABOVE_TOTAL', 'O valor pago não pode passar do total da fatura.', 422, {
        field: 'paidCents',
      })
    }
    const row = await this.repo.upsert(userId, accountId, key, { totalCents, paidCents })
    const charges = await this.charges.findInMonth(userId, key)
    return toDto(account, row, notMineByAccount(charges.map(toMonthCharge)).get(account.id) ?? 0)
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

function toDto(account: Account, row: InvoiceRow | undefined, notMineCents: number): Invoice {
  const totalCents = row?.totalCents ?? 0
  return {
    accountId: account.id,
    accountName: account.name,
    bankLogo: account.bankLogo as Invoice['bankLogo'],
    archived: account.archivedAt !== null,
    totalCents,
    notMineCents,
    mineCents: totalCents - notMineCents,
    paidCents: row?.paidCents ?? 0,
    paid: totalCents > 0 && (row?.paidCents ?? 0) >= totalCents,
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
