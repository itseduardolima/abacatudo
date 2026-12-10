import { Module } from '@nestjs/common'
import { PersonalNoteController } from './personal-note.controller'
import { PersonalNoteRepository } from './personal-note.repository'
import { PersonalNoteService } from './personal-note.service'

@Module({
  controllers: [PersonalNoteController],
  providers: [PersonalNoteService, PersonalNoteRepository],
})
export class PersonalNoteModule {}
