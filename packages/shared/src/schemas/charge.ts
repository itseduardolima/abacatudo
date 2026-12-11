import { z } from 'zod'
import { centsSchema, idSchema, monthKeySchema } from './common'
import { bankLogoSchema } from './account'
import { splitItemSchema } from './split'

export const MAX_INSTALLMENTS = 48

// "Não é meu" (03-regras-negocio § Não é meu): amountCents é o valor de cada parcela; sem splits a API
// divide igualmente entre personIds.
export const chargeInputSchema = z
  .object({
    accountId: z.string({ required_error: 'Escolha o cartão.' }).uuid('Escolha o cartão.'),
    description: z.string().trim().min(1, 'Informe uma descrição.').max(80),
    amountCents: centsSchema.positive('Informe um valor maior que zero.'),
    installmentTotal: z
      .number()
      .int()
      .min(1)
      .max(MAX_INSTALLMENTS, `No máximo ${MAX_INSTALLMENTS} parcelas.`)
      .default(1),
    installmentNumber: z.number().int().min(1).default(1),
    month: monthKeySchema,
    personIds: z.array(idSchema).min(1, 'Escolha de quem é a compra.'),
    splits: z.array(splitItemSchema).optional(),
  })
  .strict()
export type ChargeInput = z.infer<typeof chargeInputSchema>

export const chargeSplitSchema = z
  .object({
    personId: idSchema,
    personName: z.string(),
    isSelf: z.boolean(),
    amountCents: centsSchema,
    paid: z.boolean(),
  })
  .strict()
export type ChargeSplit = z.infer<typeof chargeSplitSchema>

export const chargeSchema = z
  .object({
    id: idSchema,
    accountId: idSchema,
    accountName: z.string(),
    bankLogo: bankLogoSchema.nullable(),
    description: z.string(),
    amountCents: centsSchema,
    installmentNumber: z.number().int().positive(),
    installmentTotal: z.number().int().positive(),
    splits: z.array(chargeSplitSchema),
  })
  .strict()
export type Charge = z.infer<typeof chargeSchema>

export const chargesQuerySchema = z
  .object({
    month: monthKeySchema.optional(),
    accountId: idSchema.optional(),
    personId: idSchema.optional(),
    q: z.string().trim().max(80).optional(),
    status: z.enum(['pending', 'received']).optional(),
  })
  .strict()
export type ChargesQuery = z.infer<typeof chargesQuerySchema>

export const chargesResponseSchema = z
  .object({
    month: monthKeySchema,
    charges: z.array(chargeSchema),
    totalCents: centsSchema,
    receivedCents: centsSchema,
    pendingCents: centsSchema,
  })
  .strict()
export type ChargesResponse = z.infer<typeof chargesResponseSchema>

export const chargePaidInputSchema = z
  .object({ personId: idSchema, paid: z.boolean({ required_error: 'Informe se está pago.' }) })
  .strict()
export type ChargePaidInput = z.infer<typeof chargePaidInputSchema>
