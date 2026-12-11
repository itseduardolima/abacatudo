import { chargeInputSchema, chargePaidInputSchema, chargesQuerySchema, chargeSplitSchema } from './charge'

const id = '11111111-1111-4111-8111-111111111111'

describe('chargeInputSchema', () => {
  it('preenche parcelas com 1 por padrão', () => {
    expect(
      chargeInputSchema.parse({
        accountId: id,
        description: ' Mercado ',
        amountCents: 100,
        month: '2026-12',
        personIds: [id],
      }),
    ).toEqual({
      accountId: id,
      description: 'Mercado',
      amountCents: 100,
      installmentTotal: 1,
      installmentNumber: 1,
      month: '2026-12',
      personIds: [id],
    })
  })

  it('rejeita valor zero, mais de 48 parcelas, sem pessoa e campo extra', () => {
    const base = { accountId: id, description: 'X', amountCents: 100, month: '2026-12', personIds: [id] }
    expect(chargeInputSchema.safeParse({ ...base, amountCents: 0 }).success).toBe(false)
    expect(chargeInputSchema.safeParse({ ...base, installmentTotal: 49 }).success).toBe(false)
    expect(chargeInputSchema.safeParse({ ...base, personIds: [] }).success).toBe(false)
    expect(chargeInputSchema.safeParse({ ...base, firstMonth: '2026-01' }).success).toBe(false)
  })
  it('exige o cartão', () => {
    const result = chargeInputSchema.safeParse({
      description: 'X',
      amountCents: 100,
      month: '2026-12',
      personIds: [id],
    })
    expect(result.success).toBe(false)
    if (!result.success) expect(result.error.flatten().fieldErrors.accountId).toEqual(['Escolha o cartão.'])
  })
})

describe('pago por pessoa', () => {
  const personId = '00000000-0000-4000-8000-000000000001'

  it('marca ou desmarca a fatia de uma pessoa', () => {
    expect(chargePaidInputSchema.parse({ personId, paid: true })).toEqual({ personId, paid: true })
    expect(chargePaidInputSchema.safeParse({ personId }).error?.issues[0]?.message).toBe('Informe se está pago.')
    expect(chargePaidInputSchema.safeParse({ personId, paid: true, installmentNumber: 2 }).success).toBe(false)
  })

  it('filtro de status aceita só pendentes ou recebidos', () => {
    expect(chargesQuerySchema.parse({ status: 'received' })).toEqual({ status: 'received' })
    expect(chargesQuerySchema.safeParse({ status: 'paid' }).success).toBe(false)
  })

  it('fatia sempre diz se está paga', () => {
    const split = { personId, personName: 'Ana', isSelf: false, amountCents: 6000 }
    expect(chargeSplitSchema.safeParse(split).success).toBe(false)
    expect(chargeSplitSchema.safeParse({ ...split, paid: false }).success).toBe(true)
  })
})
