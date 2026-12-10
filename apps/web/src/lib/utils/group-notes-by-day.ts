import type { PersonalNote } from '@gastos/shared'

export interface NoteDayGroup {
  date: string
  label: string
  notes: PersonalNote[]
}

const WEEKDAY_FORMATTER = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'UTC',
  weekday: 'short',
  day: 'numeric',
  month: 'short',
})

function previousDay(dateKey: string): string {
  return new Date(Date.parse(`${dateKey}T12:00:00Z`) - 86_400_000).toISOString().slice(0, 10)
}

function dayLabel(dateKey: string, today: string): string {
  if (dateKey === today) return 'Hoje'
  if (dateKey === previousDay(today)) return 'Ontem'
  return WEEKDAY_FORMATTER.format(new Date(`${dateKey}T12:00:00Z`))
    .replace(/\./g, '')
    .replace(',', '')
}

export function groupNotesByDay(notes: PersonalNote[], today: string): NoteDayGroup[] {
  const groups: NoteDayGroup[] = []
  for (const note of notes) {
    const last = groups.at(-1)
    if (last?.date === note.date) last.notes.push(note)
    else groups.push({ date: note.date, label: dayLabel(note.date, today), notes: [note] })
  }
  return groups
}
