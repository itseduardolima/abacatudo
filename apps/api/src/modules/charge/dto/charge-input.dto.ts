import { chargeInputSchema } from '@gastos/shared'
import { createZodDto } from 'nestjs-zod'

export class ChargeInputDto extends createZodDto(chargeInputSchema) {}
