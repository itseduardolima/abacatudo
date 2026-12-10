import { personalNoteInputSchema } from '@gastos/shared'
import { createZodDto } from 'nestjs-zod'

export class PersonalNoteInputDto extends createZodDto(personalNoteInputSchema) {}
