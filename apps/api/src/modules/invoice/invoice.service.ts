import { Injectable } from '@nestjs/common'
import type { Account } from '@prisma/client'
import type {
  Charge,
  ChargePaidInput,
  Invoice,
  InvoicePaymentInput,
  InvoicePaymentsResponse,
  MonthSummary,
  StatementsResponse,
  UpdateInvoiceInput,
} from '@gastos/shared'
import { dateKey, resolveMonthKey } from '../../common/date/timezone'
import { DomainError, NotFoundError } from '../../common/errors/domain.error'
import { AccountRepository } from '../account/account.repository'
import { isSplitPaid } from '../charge/charge.mapper'
import { ChargeService, type ChargeInMonth } from '../charge/charge.service'
import {
  buildStatements,
  computeMonth,
  formatBrl,
  notMineByAccount,
  type MonthCharge,
  type MonthTotals,
  paymentSuggestions,
} from './invoice.mapper'
import { InvoiceRepository, type InvoiceWithPaymentDetails, type InvoiceWithPayments } from './invoice.repository'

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
    const totalCents = input.remainingCents + sumPayments(current)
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
    const invoiceId = await this.invoiceWithRoomFor(userId, accountId, key, input.amountCents)
    await this.repo.addPayment(userId, invoiceId, input.date, input.amountCents)
    return this.paymentsResponse(userId, account, key)
  }

  async setChargePaid(
    userId: string,
    chargeId: string,
    month: string | undefined,
    input: ChargePaidInput,
  ): Promise<Charge> {
    const key = resolveMonthKey(month)
    const found = await this.charges.findInstallment(userId, chargeId, key)
    if (!found) throw new DomainError('CHARGE_NOT_IN_MONTH', 'A compra não tem parcela neste mês.', 422)
    const { charge, installmentNumber } = found
    const split = charge.splits.find((item) => item.personId === input.personId && !item.person.isSelf)
    if (!split) throw new NotFoundError('PERSON_NOT_FOUND', 'Pessoa não encontrada na compra.')
    const alreadyPaid = isSplitPaid(split, installmentNumber)
    if (input.paid && !alreadyPaid) {
      const invoiceId = await this.invoiceWithRoomFor(userId, charge.accountId, key, split.amountCents)
      await this.repo.addPayment(userId, invoiceId, dateKey(new Date()), split.amountCents, {
        splitId: split.id,
        installmentNumber,
      })
    }
    if (!input.paid && alreadyPaid) await this.repo.deleteChargePayment(userId, split.id, installmentNumber)
    return this.charges.getInMonth(userId, chargeId, key)
  }

  async deletePayment(userId: string, paymentId: string): Promise<InvoicePaymentsResponse> {
    const payment = await this.repo.findPayment(userId, paymentId)
    if (!payment) throw new NotFoundError('PAYMENT_NOT_FOUND', 'Pagamento não encontrado.')
    if (payment.splitId) {
      throw new DomainError('PAYMENT_FROM_CHARGE', 'Este pagamento veio do Não é meu: desmarque lá.', 422)
    }
    const account = await this.accounts.findById(userId, payment.invoice.accountId)
    if (!account) throw new NotFoundError('ACCOUNT_NOT_FOUND', 'Cartão não encontrado.')
    await this.repo.deletePayment(userId, paymentId)
    return this.paymentsResponse(userId, account, payment.invoice.month)
  }

  private async invoiceWithRoomFor(
    userId: string,
    accountId: string,
    month: string,
    amountCents: number,
  ): Promise<string> {
    const current = await this.repo.findOne(userId, accountId, month)
    const remainingCents = Math.max((current?.totalCents ?? 0) - sumPayments(current), 0)
    if (!current || amountCents > remainingCents) {
      throw new DomainError(
        'PAYMENT_ABOVE_REMAINING',
        `O pagamento passa do que falta da fatura (${formatBrl(remainingCents)}).`,
        422,
        { field: 'amountCents' },
      )
    }
    return current.id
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
    const invoice = toDto(account, row ?? undefined, await this.notMineFor(userId, month, account.id))
    return {
      invoice,
      suggestedCents: paymentSuggestions(invoice),
      fromChargesCents: (row?.payments ?? [])
        .filter((payment) => payment.splitId)
        .reduce((sum, payment) => sum + payment.amountCents, 0),
      payments: (row?.payments ?? []).map(toPaymentDto),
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

function toPaymentDto(
  payment: InvoiceWithPaymentDetails['payments'][number],
): InvoicePaymentsResponse['payments'][number] {
  return {
    id: payment.id,
    date: payment.date.toISOString().slice(0, 10),
    amountCents: payment.amountCents,
    charge:
      payment.split && payment.installmentNumber
        ? {
            personName: payment.split.person.name,
            description: payment.split.charge.description,
            installmentNumber: payment.installmentNumber,
            installmentTotal: payment.split.charge.installmentTotal,
          }
        : null,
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
      paid: isSplitPaid(split, installmentNumber),
    })),
  }
}
