import { Injectable } from '@nestjs/common'
import type { FixedExpense as FixedExpenseRow } from '@prisma/client'
import type { CreateFixedExpenseInput, FixedExpense, UpdateFixedExpenseInput } from '@gastos/shared'
import { resolveMonthKey } from '../../common/date/timezone'
import { NotFoundError } from '../../common/errors/domain.error'
import { FixedExpenseRepository } from './fixed-expense.repository'

const NOT_FOUND = () => new NotFoundError('FIXED_EXPENSE_NOT_FOUND', 'Gasto fixo não encontrado.')

@Injectable()
export class FixedExpenseService {
  constructor(private readonly repo: FixedExpenseRepository) {}

  async create(userId: string, input: CreateFixedExpenseInput): Promise<FixedExpense> {
    return toDto(await this.repo.create(userId, input.name, input.amountCents), false)
  }

  async update(userId: string, id: string, input: UpdateFixedExpenseInput): Promise<FixedExpense> {
    const result = await this.repo.update(userId, id, input)
    if (result.count === 0) throw NOT_FOUND()
    const [row, paid] = await Promise.all([
      this.repo.findById(userId, id),
      this.repo.findPaidIds(userId, resolveMonthKey()),
    ])
    if (!row) throw NOT_FOUND()
    return toDto(row, paid.has(id))
  }

  async list(userId: string, includeArchived: boolean, month?: string): Promise<FixedExpense[]> {
    const [rows, paid] = await Promise.all([
      this.repo.findMany(userId, includeArchived),
      this.repo.findPaidIds(userId, resolveMonthKey(month)),
    ])
    return rows.map((row) => toDto(row, paid.has(row.id)))
  }

  async markPaid(userId: string, id: string, month?: string): Promise<void> {
    const key = resolveMonthKey(month)
    const row = await this.repo.findById(userId, id)
    if (!row || row.archivedAt) throw NOT_FOUND()
    await this.repo.markPaid(userId, id, key)
  }

  async unmarkPaid(userId: string, id: string, month?: string): Promise<void> {
    const key = resolveMonthKey(month)
    const row = await this.repo.findById(userId, id)
    if (!row) throw NOT_FOUND()
    await this.repo.unmarkPaid(userId, id, key)
  }

  async getFigures(userId: string, month: string): Promise<{ totalCents: number; unpaidCents: number }> {
    const [rows, paid] = await Promise.all([this.repo.findMany(userId, false), this.repo.findPaidIds(userId, month)])
    let totalCents = 0
    let unpaidCents = 0
    for (const row of rows) {
      totalCents += row.amountCents
      if (!paid.has(row.id)) unpaidCents += row.amountCents
    }
    return { totalCents, unpaidCents }
  }

  async archive(userId: string, id: string): Promise<void> {
    const result = await this.repo.archive(userId, id)
    if (result.count === 0) throw NOT_FOUND()
  }
}

function toDto(row: FixedExpenseRow, paid: boolean): FixedExpense {
  return {
    id: row.id,
    name: row.name,
    amountCents: row.amountCents,
    paid,
    archivedAt: row.archivedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  }
}
