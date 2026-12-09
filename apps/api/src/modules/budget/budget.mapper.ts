import type { BudgetMonth as BudgetMonthRow } from '@prisma/client'
import type { BudgetMonth } from '@gastos/shared'

export function toBudgetMonthDto(row: BudgetMonthRow): BudgetMonth {
  return { month: row.month, incomeCents: row.incomeCents }
}
