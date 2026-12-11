import { chargePaidInputSchema } from '@gastos/shared'
import { createZodDto } from 'nestjs-zod'

export class ChargePaidInputDto extends createZodDto(chargePaidInputSchema) {}
