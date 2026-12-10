import { monthSummarySchema, statementsResponseSchema, updateInvoiceInputSchema } from './invoice'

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
  it('aceita total e valor pago, e recusa negativo, decimal ou o antigo "paid"', () => {
    expect(updateInvoiceInputSchema.parse({ totalCents: 200000, paidCents: 100000 })).toEqual({
      totalCents: 200000,
      paidCents: 100000,
    })
    expect(updateInvoiceInputSchema.safeParse({ paidCents: -1 }).success).toBe(false)
    expect(updateInvoiceInputSchema.safeParse({ paidCents: 10.5 }).success).toBe(false)
    expect(updateInvoiceInputSchema.safeParse({ paid: true }).success).toBe(false)
    expect(updateInvoiceInputSchema.safeParse({ totalCents: -1 }).success).toBe(false)
    expect(updateInvoiceInputSchema.safeParse({ totalCents: 10.5 }).success).toBe(false)
  })
})

describe('statementsResponseSchema', () => {
  it('aceita uma mensagem por pessoa e recusa campo desconhecido', () => {
    const response = { month: '2026-12', statements: [{ personId: id, personName: 'Ana', totalCents: 1, text: 'x' }] }
    expect(statementsResponseSchema.parse(response)).toEqual(response)
    expect(statementsResponseSchema.safeParse({ ...response, isForecast: false }).success).toBe(false)
  })
})
