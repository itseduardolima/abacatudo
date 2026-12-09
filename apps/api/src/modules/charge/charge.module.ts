import { Module } from '@nestjs/common'
import { AccountModule } from '../account/account.module'
import { PersonModule } from '../person/person.module'
import { ChargeController } from './charge.controller'
import { ChargeRepository } from './charge.repository'
import { ChargeService } from './charge.service'

@Module({
  imports: [AccountModule, PersonModule],
  controllers: [ChargeController],
  providers: [ChargeService, ChargeRepository],
  exports: [ChargeService],
})
export class ChargeModule {}
