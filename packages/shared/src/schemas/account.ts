import { z } from 'zod'
import { idSchema } from './common'

// Só os logos servidos localmente em brand/bancos/ (DESIGN_SYSTEM § Logos de bancos), nunca string livre.
export const bankLogoSchema = z.enum(['nubank', 'banco-do-brasil', 'picpay', 'infinitepay'])
export type BankLogo = z.infer<typeof bankLogoSchema>

export const accountSchema = z
  .object({
    id: idSchema,
    name: z.string(),
    bankLogo: bankLogoSchema.nullable(),
    archivedAt: z.string().datetime().nullable(),
    createdAt: z.string().datetime(),
  })
  .strict()
export type Account = z.infer<typeof accountSchema>

export const accountNameSchema = z.string().trim().min(1, 'Informe um nome para o cartão.').max(80)

export const createAccountInputSchema = z
  .object({ name: accountNameSchema, bankLogo: bankLogoSchema.nullable().default(null) })
  .strict()
export type CreateAccountInput = z.infer<typeof createAccountInputSchema>

export const updateAccountInputSchema = z
  .object({ name: accountNameSchema.optional(), bankLogo: bankLogoSchema.nullable().optional() })
  .strict()
export type UpdateAccountInput = z.infer<typeof updateAccountInputSchema>
