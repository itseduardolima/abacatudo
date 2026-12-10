import { personalNotesQuerySchema } from '@gastos/shared'
import { createZodDto } from 'nestjs-zod'

export class PersonalNotesQueryDto extends createZodDto(personalNotesQuerySchema) {}
