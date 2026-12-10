import { Injectable } from '@nestjs/common'
import type { PersonalNote as PersonalNoteRow } from '@prisma/client'
import type {
  PersonalNote,
  PersonalNoteInput,
  PersonalNotesQuery,
  PersonalNotesResponse,
  PersonalNoteUpdate,
} from '@gastos/shared'
import { resolveMonthKey, shiftMonthKey } from '../../common/date/timezone'
import { DomainError, NotFoundError } from '../../common/errors/domain.error'
import { normalizeSearch } from '../charge/charge.mapper'
import { formatBrl } from '../invoice/invoice.mapper'
import { PersonalNoteRepository } from './personal-note.repository'

const NOT_FOUND = () => new NotFoundError('PERSONAL_NOTE_NOT_FOUND', 'Anotação não encontrada.')

// DATE do Postgres vem como meia-noite UTC: converter sempre em UTC para o dia não escorregar.
const toDate = (key: string): Date => new Date(`${key}T00:00:00Z`)
const toKey = (date: Date): string => date.toISOString().slice(0, 10)

@Injectable()
export class PersonalNoteService {
  constructor(private readonly repo: PersonalNoteRepository) {}

  async list(userId: string, query: PersonalNotesQuery): Promise<PersonalNotesResponse> {
    const month = resolveMonthKey(query.month)
    const lastDay = toKey(new Date(toDate(`${shiftMonthKey(month, 1)}-01`).getTime() - 86_400_000))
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
    const rows = await this.repo.findMany(userId, {
      from: toDate(query.from ?? `${month}-01`),
      to: toDate(query.to ?? lastDay),
      paid: query.status === undefined ? undefined : query.status === 'paid',
    })
    const search = normalizeSearch(query.q ?? '')
    const notes = rows
      .map(toDto)
      .filter(
        (note) => !search || normalizeSearch(`${note.description}|${formatBrl(note.amountCents)}`).includes(search),
      )
    const paidCents = notes.filter((note) => note.paid).reduce((sum, note) => sum + note.amountCents, 0)
    const totalCents = notes.reduce((sum, note) => sum + note.amountCents, 0)
    return { month, notes, totalCents, paidCents, unpaidCents: totalCents - paidCents }
  }

  async create(userId: string, input: PersonalNoteInput): Promise<PersonalNote> {
    const row = await this.repo.create(userId, {
      description: input.description,
      amountCents: input.amountCents,
      date: toDate(input.date),
      paidAt: input.paid ? new Date() : null,
    })
    return toDto(row)
  }

  async update(userId: string, id: string, input: PersonalNoteUpdate): Promise<PersonalNote> {
    const row = await this.repo.findById(userId, id)
    if (!row) throw NOT_FOUND()
    const data = {
      description: input.description ?? row.description,
      amountCents: input.amountCents ?? row.amountCents,
      date: input.date ? toDate(input.date) : row.date,
      paidAt: input.paid === undefined ? row.paidAt : input.paid ? (row.paidAt ?? new Date()) : null,
    }
    const result = await this.repo.update(userId, id, data)
    if (result.count === 0) throw NOT_FOUND()
    return toDto({ ...row, ...data })
  }

  async remove(userId: string, id: string): Promise<void> {
    const result = await this.repo.delete(userId, id)
    if (result.count === 0) throw NOT_FOUND()
  }
}

function toDto(row: PersonalNoteRow): PersonalNote {
  return {
    id: row.id,
    description: row.description,
    amountCents: row.amountCents,
    date: toKey(row.date),
    paid: row.paidAt !== null,
  }
}
