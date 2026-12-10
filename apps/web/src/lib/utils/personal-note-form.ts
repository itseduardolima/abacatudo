import type { PersonalNote, personalNoteInputSchema } from '@gastos/shared'
import type { z } from 'zod'
import { maskMoneyInput, parseMoneyInput } from './format-money'
import { currentDateKey, currentMonthKey, monthDateRange } from './format-month'

export type PersonalNoteRequest = z.input<typeof personalNoteInputSchema>

export interface PersonalNoteFormValues {
  description: string
  amount: string
  date: string
  paid: boolean
}

export function emptyPersonalNoteForm(month: string): PersonalNoteFormValues {
  const date = month === currentMonthKey() ? currentDateKey() : monthDateRange(month).first
  return { description: '', amount: '', date, paid: false }
}

export function personalNoteToForm(note: PersonalNote): PersonalNoteFormValues {
  return {
    description: note.description,
    amount: maskMoneyInput(String(note.amountCents)),
    date: note.date,
    paid: note.paid,
  }
}

export function personalNoteFormToInput(form: PersonalNoteFormValues): PersonalNoteRequest {
  return {
    description: form.description,
    amountCents: form.amount ? parseMoneyInput(form.amount) : 0,
    date: form.date,
    paid: form.paid,
  }
}
