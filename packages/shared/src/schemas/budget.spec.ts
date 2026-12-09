import { budgetMonthSchema, updateBudgetMonthInputSchema } from './budget'

describe('budgetMonthSchema', () => {
  it('aceita mês e renda e rejeita mês em formato errado', () => {
    expect(budgetMonthSchema.parse({ month: '2026-12', incomeCents: 500000 })).toEqual({
      month: '2026-12',
      incomeCents: 500000,
    })
    expect(budgetMonthSchema.safeParse({ month: '2026-13', incomeCents: 0 }).success).toBe(false)
  })
})

describe('updateBudgetMonthInputSchema', () => {
  it('rejeita valor negativo e campo extra', () => {
    expect(updateBudgetMonthInputSchema.safeParse({ incomeCents: -1 }).success).toBe(false)
    expect(updateBudgetMonthInputSchema.safeParse({ incomeCents: 1, benefitCents: 1 }).success).toBe(false)
  })
})
