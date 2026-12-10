import {
  dateKeySchema,
  personalNoteInputSchema,
  personalNoteUpdateSchema,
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

  it('entrada apara a descrição e deixa não pago por padrão', () => {
    expect(personalNoteInputSchema.parse({ description: ' Mercado ', amountCents: 4590, date: '2026-12-10' })).toEqual({
      description: 'Mercado',
      amountCents: 4590,
      date: '2026-12-10',
      paid: false,
    })
  })

  it('entrada rejeita valor zero, descrição vazia ou longa e campo extra', () => {
    const base = { description: 'X', amountCents: 100, date: '2026-12-10' }
    expect(personalNoteInputSchema.safeParse({ ...base, amountCents: 0 }).success).toBe(false)
    expect(personalNoteInputSchema.safeParse({ ...base, description: '  ' }).success).toBe(false)
    expect(personalNoteInputSchema.safeParse({ ...base, description: 'x'.repeat(121) }).success).toBe(false)
    expect(personalNoteInputSchema.safeParse({ ...base, cardId: 'x' }).success).toBe(false)
  })

  it('campos faltando têm mensagem em português', () => {
    const result = personalNoteInputSchema.safeParse({})
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.flatten().fieldErrors).toEqual({
        description: ['Informe uma descrição.'],
        amountCents: ['Informe um valor maior que zero.'],
        date: ['Informe a data.'],
      })
    }
  })

  it('edição aceita só marcar pago', () => {
    expect(personalNoteUpdateSchema.parse({ paid: true })).toEqual({ paid: true })
    expect(personalNoteUpdateSchema.safeParse({ paid: 'sim' }).success).toBe(false)
  })

  it('filtros aceitam status conhecido e recusam parâmetro desconhecido', () => {
    expect(personalNotesQuerySchema.safeParse({ month: '2026-12', status: 'paid', from: '2026-12-01' }).success).toBe(
      true,
    )
    expect(personalNotesQuerySchema.safeParse({ status: 'all' }).success).toBe(false)
    expect(personalNotesQuerySchema.safeParse({ foo: '1' }).success).toBe(false)
  })
})
