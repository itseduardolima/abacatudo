import { z } from 'zod'
import { centsSchema, idSchema } from './common'

export const splitItemSchema = z.object({ personId: idSchema, amountCents: centsSchema.positive() }).strict()
export type SplitItem = z.infer<typeof splitItemSchema>
