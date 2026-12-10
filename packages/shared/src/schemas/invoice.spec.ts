import {
  invoicePaymentInputSchema,
  monthSummarySchema,
  statementsResponseSchema,
  updateInvoiceInputSchema,
} from './invoice'

const id = '11111111-1111-4111-8111-111111111111'

describe('monthSummarySchema', () => {
  it('aceita a forma completa', () => {
    const summary = {
      month: '2026-12',
      invoices: [
        {
          accountId: id,
          accountName: 'Nubank',
          bankLogo: 'nubank',
          archived: false,
          totalCents: 1000,
          notMineCents: 0,
          mineCents: 1000,
          paidCents: 0,
          remainingCents: 0,
          paid: false,
        },
      ],
      totalCents: 1000,
      notMineCents: 300,
      mineCents: 700,
      people: [{ personId: id, personName: 'Ana', amountCents: 300 }],
    }
    expect(monthSummarySchema.parse(summary)).toEqual(summary)
  })

  it('recusa mês fora do formato', () => {
    expect(
      monthSummarySchema.safeParse({
        month: '2026-1',
        invoices: [],
        totalCents: 0,
        notMineCents: 0,
        mineCents: 0,
        people: [],
      }).success,
    ).toBe(false)
  })
})

describe('updateInvoiceInputSchema', () => {
  it('aceita só o total, e recusa negativo, decimal ou valor pago', () => {
    expect(updateInvoiceInputSchema.parse({ remainingCents: 130000 })).toEqual({ remainingCents: 130000 })
    expect(updateInvoiceInputSchema.safeParse({ remainingCents: -1 }).success).toBe(false)
    expect(updateInvoiceInputSchema.safeParse({ remainingCents: 10.5 }).success).toBe(false)
    expect(updateInvoiceInputSchema.safeParse({ totalCents: 100 }).success).toBe(false)
    expect(updateInvoiceInputSchema.safeParse({}).error?.issues[0]?.message).toBe('Informe o valor da fatura.')
  })
})

describe('invoicePaymentInputSchema', () => {
  it('aceita valor e data, e recusa zero, decimal, data inválida ou campo a mais', () => {
    expect(invoicePaymentInputSchema.parse({ amountCents: 50000, date: '2026-12-10' })).toEqual({
      amountCents: 50000,
      date: '2026-12-10',
    })
    expect(invoicePaymentInputSchema.safeParse({ amountCents: 0, date: '2026-12-10' }).success).toBe(false)
    expect(invoicePaymentInputSchema.safeParse({ amountCents: 1.5, date: '2026-12-10' }).success).toBe(false)
    expect(invoicePaymentInputSchema.safeParse({ amountCents: 1, date: '2026-02-30' }).success).toBe(false)
    expect(invoicePaymentInputSchema.safeParse({ amountCents: 1, date: '2026-12-10', id: 'x' }).success).toBe(false)
  })

  it('sem valor avisa em português', () => {
    const result = invoicePaymentInputSchema.safeParse({ date: '2026-12-10' })
    expect(result.success).toBe(false)
    if (!result.success) expect(result.error.flatten().fieldErrors.amountCents).toEqual(['Informe o valor pago.'])
  })
})

describe('statementsResponseSchema', () => {
  it('aceita uma mensagem por pessoa e recusa campo desconhecido', () => {
    const response = { month: '2026-12', statements: [{ personId: id, personName: 'Ana', totalCents: 1, text: 'x' }] }
    expect(statementsResponseSchema.parse(response)).toEqual(response)
    expect(statementsResponseSchema.safeParse({ ...response, isForecast: false }).success).toBe(false)
  })
})
