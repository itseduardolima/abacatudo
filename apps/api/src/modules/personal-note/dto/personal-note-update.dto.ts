import { personalNoteUpdateSchema } from '@gastos/shared'
import { createZodDto } from 'nestjs-zod'

export class PersonalNoteUpdateDto extends createZodDto(personalNoteUpdateSchema) {}
