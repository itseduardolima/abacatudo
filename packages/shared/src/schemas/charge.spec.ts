import { chargeInputSchema } from './charge'

const id = '11111111-1111-4111-8111-111111111111'

describe('chargeInputSchema', () => {
  it('preenche parcelas com 1 por padrão', () => {
    expect(
      chargeInputSchema.parse({ description: ' Mercado ', amountCents: 100, month: '2026-12', personIds: [id] }),
    ).toEqual({
      description: 'Mercado',
      amountCents: 100,
      installmentTotal: 1,
      installmentNumber: 1,
      month: '2026-12',
      personIds: [id],
    })
  })

  it('rejeita valor zero, mais de 48 parcelas, sem pessoa e campo extra', () => {
    const base = { description: 'X', amountCents: 100, month: '2026-12', personIds: [id] }
    expect(chargeInputSchema.safeParse({ ...base, amountCents: 0 }).success).toBe(false)
    expect(chargeInputSchema.safeParse({ ...base, installmentTotal: 49 }).success).toBe(false)
    expect(chargeInputSchema.safeParse({ ...base, personIds: [] }).success).toBe(false)
    expect(chargeInputSchema.safeParse({ ...base, firstMonth: '2026-01' }).success).toBe(false)
  })
})
