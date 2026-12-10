import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Put, Query } from '@nestjs/common'
import type { PersonalNote, PersonalNotesResponse } from '@gastos/shared'
import { CurrentUser } from '../../common/decorators/current-user.decorator'
import { PersonalNoteInputDto } from './dto/personal-note-input.dto'
import { PersonalNotePaymentInputDto } from './dto/personal-note-payment-input.dto'
import { PersonalNotesQueryDto } from './dto/personal-notes-query.dto'
import { PersonalNoteService } from './personal-note.service'

@Controller('personal-notes')
export class PersonalNoteController {
  constructor(private readonly notes: PersonalNoteService) {}

  @Get()
  list(@CurrentUser() userId: string, @Query() query: PersonalNotesQueryDto): Promise<PersonalNotesResponse> {
    return this.notes.list(userId, query)
  }

  @Post()
  create(@CurrentUser() userId: string, @Body() body: PersonalNoteInputDto): Promise<PersonalNote> {
    return this.notes.create(userId, body)
  }

  @Put(':id')
  update(
    @CurrentUser() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: PersonalNoteInputDto,
  ): Promise<PersonalNote> {
    return this.notes.update(userId, id, body)
  }

  @Patch(':id/payment')
  setPaid(
    @CurrentUser() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: PersonalNotePaymentInputDto,
  ): Promise<PersonalNote> {
    return this.notes.setPaid(userId, id, body)
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@CurrentUser() userId: string, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.notes.remove(userId, id)
  }
}
