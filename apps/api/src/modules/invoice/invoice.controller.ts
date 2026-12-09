import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Query } from '@nestjs/common'
import type { Invoice, MonthSummary, StatementsResponse } from '@gastos/shared'
import { CurrentUser } from '../../common/decorators/current-user.decorator'
import { UpdateInvoiceDto } from './dto/update-invoice.dto'
import { InvoiceService } from './invoice.service'

@Controller('invoices')
export class InvoiceController {
  constructor(private readonly invoices: InvoiceService) {}

  @Get()
  getMonth(@CurrentUser() userId: string, @Query('month') month?: string): Promise<MonthSummary> {
    return this.invoices.getMonth(userId, month)
  }

  @Get('statements')
  getStatements(@CurrentUser() userId: string, @Query('month') month?: string): Promise<StatementsResponse> {
    return this.invoices.getStatements(userId, month)
  }

  @Patch(':accountId')
  update(
    @CurrentUser() userId: string,
    @Param('accountId', ParseUUIDPipe) accountId: string,
    @Body() body: UpdateInvoiceDto,
    @Query('month') month?: string,
  ): Promise<Invoice> {
    return this.invoices.update(userId, accountId, month, body)
  }
}
