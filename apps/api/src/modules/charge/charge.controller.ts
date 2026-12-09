import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Put, Query } from '@nestjs/common'
import type { Charge, ChargesResponse } from '@gastos/shared'
import { CurrentUser } from '../../common/decorators/current-user.decorator'
import { ChargeService } from './charge.service'
import { ChargeInputDto } from './dto/charge-input.dto'
import { ChargesQueryDto } from './dto/charges-query.dto'

@Controller('charges')
export class ChargeController {
  constructor(private readonly charges: ChargeService) {}

  @Get()
  list(@CurrentUser() userId: string, @Query() query: ChargesQueryDto): Promise<ChargesResponse> {
    return this.charges.list(userId, query)
  }

  @Post()
  create(@CurrentUser() userId: string, @Body() body: ChargeInputDto): Promise<Charge> {
    return this.charges.create(userId, body)
  }

  @Put(':id')
  update(
    @CurrentUser() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: ChargeInputDto,
  ): Promise<Charge> {
    return this.charges.update(userId, id, body)
  }

  @Delete(':id')
  @HttpCode(204)
  delete(@CurrentUser() userId: string, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.charges.delete(userId, id)
  }
}
