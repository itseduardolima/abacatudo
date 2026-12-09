import { updateInvoiceInputSchema } from '@gastos/shared'
import { createZodDto } from 'nestjs-zod'

export class UpdateInvoiceDto extends createZodDto(updateInvoiceInputSchema) {}
