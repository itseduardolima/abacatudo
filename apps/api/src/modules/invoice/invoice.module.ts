import { Module } from '@nestjs/common'
import { AccountModule } from '../account/account.module'
import { ChargeModule } from '../charge/charge.module'
import { ChargePaidController } from './charge-paid.controller'
import { InvoiceController } from './invoice.controller'
import { InvoiceRepository } from './invoice.repository'
import { InvoiceService } from './invoice.service'

@Module({
  imports: [AccountModule, ChargeModule],
  controllers: [InvoiceController, ChargePaidController],
  providers: [InvoiceService, InvoiceRepository],
  exports: [InvoiceService],
})
export class InvoiceModule {}
