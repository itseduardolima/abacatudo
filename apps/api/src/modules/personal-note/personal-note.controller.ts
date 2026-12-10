import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common'
import type { PersonalNote, PersonalNotesResponse } from '@gastos/shared'
import { CurrentUser } from '../../common/decorators/current-user.decorator'
import { PersonalNoteInputDto } from './dto/personal-note-input.dto'
import { PersonalNoteUpdateDto } from './dto/personal-note-update.dto'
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

  @Patch(':id')
  update(
    @CurrentUser() userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: PersonalNoteUpdateDto,
  ): Promise<PersonalNote> {
    return this.notes.update(userId, id, body)
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@CurrentUser() userId: string, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.notes.remove(userId, id)
  }
}
