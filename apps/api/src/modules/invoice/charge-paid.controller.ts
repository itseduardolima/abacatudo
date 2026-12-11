import { Body, Controller, Param, ParseUUIDPipe, Put, Query } from '@nestjs/common'
import type { Charge } from '@gastos/shared'
import { CurrentUser } from '../../common/decorators/current-user.decorator'
import { ChargePaidInputDto } from './dto/charge-paid-input.dto'
import { InvoiceService } from './invoice.service'

@Controller('charges')
export class ChargePaidController {
  constructor(private readonly invoices: InvoiceService) {}

  @Put(':id/paid')
  setPaid(
    @CurrentUser() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: ChargePaidInputDto,
    @Query('month') month?: string,
  ): Promise<Charge> {
    return this.invoices.setChargePaid(userId, id, month, body)
  }
}
