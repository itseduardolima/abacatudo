import { chargesQuerySchema } from '@gastos/shared'
import { createZodDto } from 'nestjs-zod'

export class ChargesQueryDto extends createZodDto(chargesQuerySchema) {}
