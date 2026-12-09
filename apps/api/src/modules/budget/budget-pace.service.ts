import { Injectable } from '@nestjs/common'
import type { BudgetPace } from '@gastos/shared'
import { dayOfMonth, monthKey, resolveMonthKey } from '../../common/date/timezone'
import { FixedExpenseService } from '../fixed-expense/fixed-expense.service'
import { InvoiceService } from '../invoice/invoice.service'
import { BudgetMonthService } from './budget-month.service'
import { computePace } from './pace.mapper'

@Injectable()
export class BudgetPaceService {
  constructor(
    private readonly budgetMonth: BudgetMonthService,
    private readonly invoices: InvoiceService,
    private readonly fixedExpenses: FixedExpenseService,
  ) {}

  // Meu negativo (fatura ainda não digitada) conta como zero no gasto, senão a sobra passa da renda − fixos
  // (03-regras-negocio § Orçamento mensal).
  async getPace(userId: string, month?: string): Promise<BudgetPace> {
    const key = resolveMonthKey(month)
    const [budget, totals, fixed] = await Promise.all([
      this.budgetMonth.getOrCreate(userId, key),
      this.invoices.getTotals(userId, key),
      this.fixedExpenses.getFigures(userId, key),
    ])
    const pace = computePace({
      monthKeyValue: key,
      currentMonthKey: monthKey(new Date()),
      todayDayOfMonth: dayOfMonth(new Date()),
      capCents: budget.incomeCents,
      spentCents: Math.max(totals.mineCents, 0) + fixed.totalCents,
      cardsMineCents: totals.mineCents,
    })
    return { ...pace, fixedExpensesCents: fixed.totalCents, toPayCents: totals.unpaidCents + fixed.unpaidCents }
  }
}
