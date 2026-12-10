import { Injectable } from '@nestjs/common'
import {
  MAX_INSTALLMENTS,
  type PersonalNote,
  type PersonalNoteInput,
  type PersonalNotePaymentInput,
  type PersonalNotesQuery,
  type PersonalNotesResponse,
} from '@gastos/shared'
import { resolveMonthKey, shiftMonthKey } from '../../common/date/timezone'
import { DomainError, NotFoundError } from '../../common/errors/domain.error'
import { AccountRepository } from '../account/account.repository'
import { installmentNumberIn, normalizeSearch } from '../charge/charge.mapper'
import { formatBrl } from '../invoice/invoice.mapper'
import { shiftDateKey } from './personal-note.mapper'
import { type PersonalNoteData, PersonalNoteRepository, type PersonalNoteWithDetails } from './personal-note.repository'

const NOT_FOUND = () => new NotFoundError('PERSONAL_NOTE_NOT_FOUND', 'Anotação não encontrada.')

const toDate = (key: string): Date => new Date(`${key}T00:00:00Z`)
const toKey = (date: Date): string => date.toISOString().slice(0, 10)

@Injectable()
export class PersonalNoteService {
  constructor(
    private readonly repo: PersonalNoteRepository,
    private readonly accounts: AccountRepository,
  ) {}

  async list(userId: string, query: PersonalNotesQuery): Promise<PersonalNotesResponse> {
    const month = resolveMonthKey(query.month)
    for (const [field, value] of [
      ['from', query.from],
      ['to', query.to],
    ] as const) {
      if (value && !value.startsWith(`${month}-`)) {
        throw new DomainError('PERIOD_OUTSIDE_MONTH', 'Escolha datas dentro do mês.', 422, { field })
      }
    }
    if (query.from && query.to && query.from > query.to) {
      throw new DomainError('PERIOD_INVERTED', 'A data final não pode ser antes da inicial.', 422, { field: 'to' })
    }
    const rows = await this.repo.findStartedBetween(
      userId,
      toDate(`${shiftMonthKey(month, -(MAX_INSTALLMENTS - 1))}-01`),
      toDate(shiftDateKey(`${month}-01`, 1)),
    )
    const search = normalizeSearch(query.q ?? '')
    const notes = rows
      .flatMap((row) => {
        const number = installmentNumberIn(toKey(row.firstDate).slice(0, 7), row.installmentTotal, month)
        return number === null ? [] : [{ row, note: toDto(row, number) }]
      })
      .filter(({ note }) => {
        if (query.from && note.date < query.from) return false
        if (query.to && note.date > query.to) return false
        if (query.status && note.paid !== (query.status === 'paid')) return false
        if (!search) return true
        return normalizeSearch(`${note.description}|${note.accountName}|${formatBrl(note.amountCents)}`).includes(
          search,
        )
      })
      .sort((a, b) => b.note.date.localeCompare(a.note.date) || b.row.createdAt.getTime() - a.row.createdAt.getTime())
      .map(({ note }) => note)
    const paidCents = notes.filter((note) => note.paid).reduce((sum, note) => sum + note.amountCents, 0)
    const totalCents = notes.reduce((sum, note) => sum + note.amountCents, 0)
    return { month, notes, totalCents, paidCents, unpaidCents: totalCents - paidCents }
  }

  async create(userId: string, input: PersonalNoteInput): Promise<PersonalNote> {
    const data = await this.toData(userId, input)
    const row = await this.repo.create(userId, data, input.paid ? input.installmentNumber : null)
    return toDto(row, input.installmentNumber)
  }

  async update(userId: string, id: string, input: PersonalNoteInput): Promise<PersonalNote> {
    const existing = await this.repo.findById(userId, id)
    if (!existing) throw NOT_FOUND()
    const data = await this.toData(userId, input, existing.accountId)
    const updated = await this.repo.replace(userId, id, data, input.installmentNumber, input.paid)
    if (!updated) throw NOT_FOUND()
    return this.find(userId, id, input.installmentNumber)
  }

  async setPaid(userId: string, id: string, input: PersonalNotePaymentInput): Promise<PersonalNote> {
    const existing = await this.repo.findById(userId, id)
    if (!existing) throw NOT_FOUND()
    if (input.installmentNumber > existing.installmentTotal) {
      throw new DomainError('INSTALLMENT_OUT_OF_RANGE', 'Essa parcela não existe nesta compra.', 422)
    }
    await this.repo.setPaid(userId, id, input.installmentNumber, input.paid)
    return this.find(userId, id, input.installmentNumber)
  }

  async remove(userId: string, id: string): Promise<void> {
    const result = await this.repo.delete(userId, id)
    if (result.count === 0) throw NOT_FOUND()
  }

  private async find(userId: string, id: string, installmentNumber: number): Promise<PersonalNote> {
    const row = await this.repo.findById(userId, id)
    if (!row) throw NOT_FOUND()
    return toDto(row, installmentNumber)
  }

  private async toData(userId: string, input: PersonalNoteInput, currentAccountId?: string): Promise<PersonalNoteData> {
    if (input.installmentNumber > input.installmentTotal) {
      throw new DomainError('INSTALLMENT_OUT_OF_RANGE', 'A parcela atual não pode passar do número de parcelas.', 422)
    }
    const account = await this.accounts.findById(userId, input.accountId)
    if (!account || (account.archivedAt && account.id !== currentAccountId)) {
      throw new NotFoundError('ACCOUNT_NOT_FOUND', 'Cartão não encontrado.')
    }
    return {
      accountId: account.id,
      description: input.description,
      amountCents: input.amountCents,
      installmentTotal: input.installmentTotal,
      firstDate: toDate(shiftDateKey(input.date, -(input.installmentNumber - 1))),
    }
  }
}

function toDto(row: PersonalNoteWithDetails, installmentNumber: number): PersonalNote {
  return {
    id: row.id,
    accountId: row.accountId,
    accountName: row.account.name,
    bankLogo: row.account.bankLogo as PersonalNote['bankLogo'],
    description: row.description,
    amountCents: row.amountCents,
    installmentNumber,
    installmentTotal: row.installmentTotal,
    date: shiftDateKey(toKey(row.firstDate), installmentNumber - 1),
    paid: row.payments.some((payment) => payment.installmentNumber === installmentNumber),
  }
}
