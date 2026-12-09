import { Module } from '@nestjs/common'
import { PersonModule } from '../person/person.module'
import { ChargeController } from './charge.controller'
import { ChargeRepository } from './charge.repository'
import { ChargeService } from './charge.service'

@Module({
  imports: [PersonModule],
  controllers: [ChargeController],
  providers: [ChargeService, ChargeRepository],
  exports: [ChargeService],
})
export class ChargeModule {}
