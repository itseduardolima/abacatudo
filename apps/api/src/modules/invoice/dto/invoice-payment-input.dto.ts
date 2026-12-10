import { invoicePaymentInputSchema } from '@gastos/shared'
import { createZodDto } from 'nestjs-zod'

export class InvoicePaymentInputDto extends createZodDto(invoicePaymentInputSchema) {}
