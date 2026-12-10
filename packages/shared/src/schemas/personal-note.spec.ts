import {
  dateKeySchema,
  personalNoteInputSchema,
  personalNotePaymentInputSchema,
  personalNotesQuerySchema,
} from './personal-note'

describe('personal note schemas', () => {
  it('dateKeySchema aceita data real e rejeita dia inexistente', () => {
    expect(dateKeySchema.safeParse('2026-12-10').success).toBe(true)
    expect(dateKeySchema.safeParse('2024-02-29').success).toBe(true)
    expect(dateKeySchema.safeParse('2026-02-30').success).toBe(false)
    expect(dateKeySchema.safeParse('2026-13-01').success).toBe(false)
    expect(dateKeySchema.safeParse('10/12/2026').success).toBe(false)
  })

  const ACCOUNT = '11111111-1111-4111-8111-111111111111'

  it('entrada apara a descrição e usa 1 parcela, parcela 1 e não pago por padrão', () => {
    expect(
      personalNoteInputSchema.parse({
        accountId: ACCOUNT,
        description: ' Mercado ',
        amountCents: 4590,
        date: '2026-12-10',
      }),
    ).toEqual({
      accountId: ACCOUNT,
      description: 'Mercado',
      amountCents: 4590,
      installmentTotal: 1,
      installmentNumber: 1,
      date: '2026-12-10',
      paid: false,
    })
  })

  it('entrada rejeita valor zero, descrição vazia ou longa, mais de 48 parcelas e campo extra', () => {
    const base = { accountId: ACCOUNT, description: 'X', amountCents: 100, date: '2026-12-10' }
    expect(personalNoteInputSchema.safeParse({ ...base, amountCents: 0 }).success).toBe(false)
    expect(personalNoteInputSchema.safeParse({ ...base, description: '  ' }).success).toBe(false)
    expect(personalNoteInputSchema.safeParse({ ...base, description: 'x'.repeat(121) }).success).toBe(false)
    expect(personalNoteInputSchema.safeParse({ ...base, installmentTotal: 49 }).success).toBe(false)
    expect(personalNoteInputSchema.safeParse({ ...base, cardId: 'x' }).success).toBe(false)
  })

  it('campos faltando têm mensagem em português', () => {
    const result = personalNoteInputSchema.safeParse({})
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.flatten().fieldErrors).toEqual({
        accountId: ['Escolha o cartão.'],
        description: ['Informe uma descrição.'],
        amountCents: ['Informe um valor maior que zero.'],
        date: ['Informe a data.'],
      })
    }
  })

  it('pago por parcela exige o número da parcela', () => {
    expect(personalNotePaymentInputSchema.parse({ installmentNumber: 3, paid: true })).toEqual({
      installmentNumber: 3,
      paid: true,
    })
    expect(personalNotePaymentInputSchema.safeParse({ paid: true }).success).toBe(false)
    expect(personalNotePaymentInputSchema.safeParse({ installmentNumber: 0, paid: true }).success).toBe(false)
  })

  it('filtros aceitam status conhecido e recusam parâmetro desconhecido', () => {
    expect(personalNotesQuerySchema.safeParse({ month: '2026-12', status: 'paid', from: '2026-12-01' }).success).toBe(
      true,
    )
    expect(personalNotesQuerySchema.safeParse({ status: 'all' }).success).toBe(false)
    expect(personalNotesQuerySchema.safeParse({ foo: '1' }).success).toBe(false)
  })
})
