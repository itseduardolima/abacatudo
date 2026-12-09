import { z } from 'zod'
import { centsSchema, monthKeySchema } from './common'

export const budgetMonthSchema = z.object({ month: monthKeySchema, incomeCents: centsSchema }).strict()
export type BudgetMonth = z.infer<typeof budgetMonthSchema>

export const budgetPaceStatusSchema = z.enum(['ON_TRACK', 'OVER_PACE'])
export type BudgetPaceStatus = z.infer<typeof budgetPaceStatusSchema>

// teto = renda; gasto = meu + gastos fixos; falta pagar = faturas não pagas + fixos não pagos
// (03-regras-negocio § Orçamento mensal). Tudo calculado no backend.
export const budgetPaceSchema = z
  .object({
    month: monthKeySchema,
    capCents: centsSchema,
    spentCents: centsSchema,
    cardsMineCents: centsSchema,
    fixedExpensesCents: centsSchema,
    remainingCents: centsSchema,
    toPayCents: centsSchema,
    daysInMonth: z.number().int().positive(),
    daysElapsed: z.number().int().nonnegative(),
    daysRemaining: z.number().int().nonnegative(),
    expectedByNowCents: centsSchema,
    diffCents: centsSchema,
    status: budgetPaceStatusSchema,
    perDayRemainingCents: centsSchema,
  })
  .strict()
export type BudgetPace = z.infer<typeof budgetPaceSchema>

export const updateBudgetMonthInputSchema = z.object({ incomeCents: centsSchema.nonnegative() }).strict()
export type UpdateBudgetMonthInput = z.infer<typeof updateBudgetMonthInputSchema>
