import { z } from 'zod'
import { centsSchema, idSchema, monthKeySchema } from './common'
import { bankLogoSchema } from './account'
import { dateKeySchema } from './personal-note'

export const invoiceSchema = z
  .object({
    accountId: idSchema,
    accountName: z.string(),
    bankLogo: bankLogoSchema.nullable(),
    archived: z.boolean(),
    totalCents: centsSchema,
    notMineCents: centsSchema,
    mineCents: centsSchema,
    paidCents: centsSchema,
    remainingCents: centsSchema,
    paid: z.boolean(),
  })
  .strict()
export type Invoice = z.infer<typeof invoiceSchema>

export const invoicePaymentChargeSchema = z
  .object({
    personName: z.string(),
    description: z.string(),
    installmentNumber: z.number().int().positive(),
    installmentTotal: z.number().int().positive(),
  })
  .strict()
export type InvoicePaymentCharge = z.infer<typeof invoicePaymentChargeSchema>

export const invoicePaymentSchema = z
  .object({
    id: idSchema,
    date: dateKeySchema,
    amountCents: centsSchema,
    charge: invoicePaymentChargeSchema.nullable(),
  })
  .strict()
export type InvoicePayment = z.infer<typeof invoicePaymentSchema>

export const invoicePaymentsResponseSchema = z
  .object({
    invoice: invoiceSchema,
    suggestedCents: z.array(centsSchema),
    fromChargesCents: centsSchema,
    payments: z.array(invoicePaymentSchema),
  })
  .strict()
export type InvoicePaymentsResponse = z.infer<typeof invoicePaymentsResponseSchema>

export const invoicePaymentInputSchema = z
  .object({
    amountCents: z
      .number({ required_error: 'Informe o valor pago.' })
      .int()
      .positive('Informe um valor maior que zero.'),
    date: dateKeySchema,
  })
  .strict()
export type InvoicePaymentInput = z.infer<typeof invoicePaymentInputSchema>

export const personTotalSchema = z
  .object({ personId: idSchema, personName: z.string(), amountCents: centsSchema })
  .strict()
export type PersonTotal = z.infer<typeof personTotalSchema>

// Fatura = Meu + Não é meu, sempre (03-regras-negocio § A conta do mês).
export const monthSummarySchema = z
  .object({
    month: monthKeySchema,
    invoices: z.array(invoiceSchema),
    totalCents: centsSchema,
    notMineCents: centsSchema,
    mineCents: centsSchema,
    people: z.array(personTotalSchema),
  })
  .strict()
export type MonthSummary = z.infer<typeof monthSummarySchema>

export const updateInvoiceInputSchema = z
  .object({
    remainingCents: z
      .number({ required_error: 'Informe o valor da fatura.' })
      .int()
      .nonnegative('O valor não pode ser negativo.'),
  })
  .strict()
export type UpdateInvoiceInput = z.infer<typeof updateInvoiceInputSchema>

// Mensagem de conta por pessoa (03-regras-negocio § Mensagem de conta): o texto já vem pronto do backend.
export const personStatementSchema = z
  .object({ personId: idSchema, personName: z.string(), totalCents: centsSchema, text: z.string() })
  .strict()
export type PersonStatement = z.infer<typeof personStatementSchema>

export const statementsResponseSchema = z
  .object({ month: monthKeySchema, statements: z.array(personStatementSchema) })
  .strict()
export type StatementsResponse = z.infer<typeof statementsResponseSchema>
