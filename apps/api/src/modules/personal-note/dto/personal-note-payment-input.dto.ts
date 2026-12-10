import { createZodDto } from 'nestjs-zod'
import { personalNotePaymentInputSchema } from '@gastos/shared'

export class PersonalNotePaymentInputDto extends createZodDto(personalNotePaymentInputSchema) {}
