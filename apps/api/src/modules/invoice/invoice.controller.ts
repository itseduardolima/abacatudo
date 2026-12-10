import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common'
import type { Invoice, InvoicePaymentsResponse, MonthSummary, StatementsResponse } from '@gastos/shared'
import { CurrentUser } from '../../common/decorators/current-user.decorator'
import { InvoicePaymentInputDto } from './dto/invoice-payment-input.dto'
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

  @Get(':accountId/payments')
  listPayments(
    @CurrentUser() userId: string,
    @Param('accountId', ParseUUIDPipe) accountId: string,
    @Query('month') month?: string,
  ): Promise<InvoicePaymentsResponse> {
    return this.invoices.listPayments(userId, accountId, month)
  }

  @Post(':accountId/payments')
  addPayment(
    @CurrentUser() userId: string,
    @Param('accountId', ParseUUIDPipe) accountId: string,
    @Body() body: InvoicePaymentInputDto,
    @Query('month') month?: string,
  ): Promise<InvoicePaymentsResponse> {
    return this.invoices.addPayment(userId, accountId, month, body)
  }

  @Delete('payments/:paymentId')
  deletePayment(
    @CurrentUser() userId: string,
    @Param('paymentId', ParseUUIDPipe) paymentId: string,
  ): Promise<InvoicePaymentsResponse> {
    return this.invoices.deletePayment(userId, paymentId)
  }
}
