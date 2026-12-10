import { z } from 'zod'
import { centsSchema, idSchema, monthKeySchema } from './common'
import { bankLogoSchema } from './account'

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
    paid: z.boolean(),
  })
  .strict()
export type Invoice = z.infer<typeof invoiceSchema>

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
    totalCents: centsSchema.nonnegative('O total não pode ser negativo.').optional(),
    paidCents: centsSchema.nonnegative('O valor pago não pode ser negativo.').optional(),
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
