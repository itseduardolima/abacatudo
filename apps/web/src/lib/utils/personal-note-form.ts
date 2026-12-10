import type { PersonalNote, personalNoteInputSchema } from '@gastos/shared'
import type { z } from 'zod'
import { maskMoneyInput, parseMoneyInput } from './format-money'
import { currentDateKey, currentMonthKey, monthDateRange } from './format-month'

export type PersonalNoteRequest = z.input<typeof personalNoteInputSchema>

export interface PersonalNoteFormValues {
  accountId: string
  description: string
  amount: string
  installmentTotal: string
  installmentNumber: string
  date: string
  paid: boolean
}

export function emptyPersonalNoteForm(month: string, defaultAccountId: string): PersonalNoteFormValues {
  const date = month === currentMonthKey() ? currentDateKey() : monthDateRange(month).first
  return {
    accountId: defaultAccountId,
    description: '',
    amount: '',
    installmentTotal: '1',
    installmentNumber: '1',
    date,
    paid: false,
  }
}

export function personalNoteToForm(note: PersonalNote): PersonalNoteFormValues {
  return {
    accountId: note.accountId,
    description: note.description,
    amount: maskMoneyInput(String(note.amountCents)),
    installmentTotal: String(note.installmentTotal),
    installmentNumber: String(note.installmentNumber),
    date: note.date,
    paid: note.paid,
  }
}

export function personalNoteFormToInput(form: PersonalNoteFormValues): PersonalNoteRequest {
  const installmentTotal = Number(form.installmentTotal) || 1
  return {
    accountId: form.accountId,
    description: form.description,
    amountCents: form.amount ? parseMoneyInput(form.amount) : 0,
    installmentTotal,
    installmentNumber: installmentTotal > 1 ? Number(form.installmentNumber) || 1 : 1,
    date: form.date,
    paid: form.paid,
  }
}
