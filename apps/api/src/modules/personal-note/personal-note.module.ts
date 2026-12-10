import { Module } from '@nestjs/common'
import { AccountModule } from '../account/account.module'
import { PersonalNoteController } from './personal-note.controller'
import { PersonalNoteRepository } from './personal-note.repository'
import { PersonalNoteService } from './personal-note.service'

@Module({
  imports: [AccountModule],
  controllers: [PersonalNoteController],
  providers: [PersonalNoteService, PersonalNoteRepository],
})
export class PersonalNoteModule {}
