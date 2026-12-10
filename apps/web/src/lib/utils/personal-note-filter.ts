import type { PersonalNoteStatus } from '@gastos/shared'

export interface PersonalNoteFilter {
  query: string
  status: PersonalNoteStatus | null
  from: string
  to: string
}

export const EMPTY_PERSONAL_NOTE_FILTER: PersonalNoteFilter = { query: '', status: null, from: '', to: '' }

export function isPersonalNoteFilterActive(filter: PersonalNoteFilter): boolean {
  return filter.query.trim() !== '' || filter.status !== null || filter.from !== '' || filter.to !== ''
}

export function personalNotesQueryString(month: string, filter: PersonalNoteFilter): string {
  const params = new URLSearchParams({ month })
  if (filter.query.trim()) params.set('q', filter.query.trim())
  if (filter.status) params.set('status', filter.status)
  if (filter.from) params.set('from', filter.from)
  if (filter.to) params.set('to', filter.to)
  return params.toString()
}
