import { z } from 'zod'
import { centsSchema, idSchema, monthKeySchema } from './common'
import { bankLogoSchema } from './account'
import { MAX_INSTALLMENTS } from './charge'

export const dateKeySchema = z
  .string({ required_error: 'Informe a data.' })
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Data inválida (esperado AAAA-MM-DD).')
  .refine((value) => {
    const date = new Date(`${value}T00:00:00Z`)
    return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
  }, 'Data inválida.')

export const personalNoteInputSchema = z
  .object({
    accountId: z.string({ required_error: 'Escolha o cartão.' }).uuid('Escolha o cartão.'),
    description: z
      .string({ required_error: 'Informe uma descrição.' })
      .trim()
      .min(1, 'Informe uma descrição.')
      .max(120, 'No máximo 120 caracteres.'),
    amountCents: z
      .number({ required_error: 'Informe um valor maior que zero.' })
      .int()
      .positive('Informe um valor maior que zero.'),
    installmentTotal: z
      .number()
      .int()
      .min(1)
      .max(MAX_INSTALLMENTS, `No máximo ${MAX_INSTALLMENTS} parcelas.`)
      .default(1),
    installmentNumber: z.number().int().min(1).default(1),
    date: dateKeySchema,
    paid: z.boolean().default(false),
  })
  .strict()
export type PersonalNoteInput = z.infer<typeof personalNoteInputSchema>

export const personalNotePaymentInputSchema = z
  .object({ installmentNumber: z.number().int().min(1), paid: z.boolean() })
  .strict()
export type PersonalNotePaymentInput = z.infer<typeof personalNotePaymentInputSchema>

export const personalNoteSchema = z
  .object({
    id: idSchema,
    accountId: idSchema,
    accountName: z.string(),
    bankLogo: bankLogoSchema.nullable(),
    description: z.string(),
    amountCents: centsSchema,
    installmentNumber: z.number().int().positive(),
    installmentTotal: z.number().int().positive(),
    date: dateKeySchema,
    paid: z.boolean(),
  })
  .strict()
export type PersonalNote = z.infer<typeof personalNoteSchema>

export const personalNoteStatusSchema = z.enum(['paid', 'unpaid'])
export type PersonalNoteStatus = z.infer<typeof personalNoteStatusSchema>

export const personalNotesQuerySchema = z
  .object({
    month: monthKeySchema.optional(),
    q: z.string().trim().max(80).optional(),
    status: personalNoteStatusSchema.optional(),
    from: dateKeySchema.optional(),
    to: dateKeySchema.optional(),
  })
  .strict()
export type PersonalNotesQuery = z.infer<typeof personalNotesQuerySchema>

export const personalNotesResponseSchema = z
  .object({
    month: monthKeySchema,
    notes: z.array(personalNoteSchema),
    totalCents: centsSchema,
    paidCents: centsSchema,
    unpaidCents: centsSchema,
  })
  .strict()
export type PersonalNotesResponse = z.infer<typeof personalNotesResponseSchema>
