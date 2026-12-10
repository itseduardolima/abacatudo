'use client'

import type { PersonalNote } from '@gastos/shared'
import { useState } from 'react'
import type { PersonalNoteFieldErrors } from './personal-note-sheet'
import { useDebouncedValue } from '@/hooks/use-debounced-value'
import { useMonthNavigation } from '@/hooks/use-month-navigation'
import { useAccounts } from '@/hooks/queries/use-accounts'
import {
  useDeletePersonalNote,
  usePersonalNotes,
  useSavePersonalNote,
  useTogglePersonalNotePaid,
} from '@/hooks/queries/use-personal-notes'
import { ApiClientError } from '@/lib/api-client'
import type { CardOption } from '@/lib/utils/charge-form'
import { currentDateKey } from '@/lib/utils/format-month'
import { groupNotesByDay } from '@/lib/utils/group-notes-by-day'
import {
  EMPTY_PERSONAL_NOTE_FILTER,
  isPersonalNoteFilterActive,
  type PersonalNoteFilter,
} from '@/lib/utils/personal-note-filter'
import {
  emptyPersonalNoteForm,
  personalNoteFormToInput,
  personalNoteToForm,
  type PersonalNoteFormValues,
} from '@/lib/utils/personal-note-form'

const FIELD_BY_API_KEY = {
  accountId: 'accountId',
  description: 'description',
  amountCents: 'amount',
  installmentTotal: 'installmentTotal',
  installmentNumber: 'installmentNumber',
  date: 'date',
} as const

const FIELD_BY_ERROR_CODE: Record<string, keyof PersonalNoteFieldErrors> = {
  ACCOUNT_NOT_FOUND: 'accountId',
  INSTALLMENT_OUT_OF_RANGE: 'installmentNumber',
}

export function usePersonalNotesPage() {
  const { month, goToPreviousMonth, goToNextMonth } = useMonthNavigation()
  const saveNote = useSavePersonalNote()
  const deleteNote = useDeletePersonalNote()
  const togglePaidNote = useTogglePersonalNotePaid()
  const accounts = useAccounts()

  const [filter, setFilter] = useState<PersonalNoteFilter>(EMPTY_PERSONAL_NOTE_FILTER)
  const typedQuery = useDebouncedValue(filter.query, 300)
  const debouncedQuery = filter.query === '' ? '' : typedQuery
  const notes = usePersonalNotes(month, { ...filter, query: debouncedQuery })

  const [editing, setEditing] = useState<PersonalNote | null>(null)
  const [isSheetOpen, setIsSheetOpen] = useState(false)
  const [form, setForm] = useState<PersonalNoteFormValues>(() => emptyPersonalNoteForm(month, ''))
  const [fieldErrors, setFieldErrors] = useState<PersonalNoteFieldErrors>({})
  const [error, setError] = useState<string | null>(null)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [listError, setListError] = useState<string | null>(null)

  const open = (note: PersonalNote | null) => {
    setEditing(note)
    const activeCards = accounts.data ?? []
    setForm(
      note
        ? personalNoteToForm(note)
        : emptyPersonalNoteForm(month, activeCards.length === 1 ? activeCards[0]!.id : ''),
    )
    setFieldErrors({})
    setError(null)
    setConfirmingDelete(false)
    setIsSheetOpen(true)
  }

  const showError = (caught: unknown) => {
    if (!(caught instanceof ApiClientError)) throw caught
    const apiFieldErrors = caught.error.details?.fieldErrors as Record<string, string[] | undefined> | undefined
    const next: PersonalNoteFieldErrors = {}
    for (const [apiKey, field] of Object.entries(FIELD_BY_API_KEY)) {
      const message = apiFieldErrors?.[apiKey]?.[0]
      if (message) next[field] = message
    }
    const codeField = FIELD_BY_ERROR_CODE[caught.error.code]
    if (codeField && !next[codeField]) next[codeField] = caught.error.message
    setFieldErrors(next)
    setError(Object.keys(next).length === 0 ? caught.error.message : null)
  }

  const save = async () => {
    setFieldErrors({})
    setError(null)
    try {
      await saveNote.mutateAsync({ id: editing?.id ?? null, input: personalNoteFormToInput(form) })
      setIsSheetOpen(false)
    } catch (caught) {
      showError(caught)
    }
  }

  const remove = async () => {
    if (!editing) return
    try {
      await deleteNote.mutateAsync(editing.id)
      setIsSheetOpen(false)
    } catch (caught) {
      setConfirmingDelete(false)
      showError(caught)
    }
  }

  const togglePaid = async (note: PersonalNote) => {
    try {
      await togglePaidNote.mutateAsync({ id: note.id, installmentNumber: note.installmentNumber, paid: !note.paid })
    } catch (caught) {
      if (!(caught instanceof ApiClientError)) throw caught
      setListError(caught.error.message)
    }
  }

  const resetFilter = (move: () => void) => () => {
    setFilter(EMPTY_PERSONAL_NOTE_FILTER)
    setListError(null)
    move()
  }

  const list = notes.data?.notes ?? []
  const isFiltering = isPersonalNoteFilterActive(filter)

  const cards: CardOption[] = (accounts.data ?? []).map(({ id, name, bankLogo }) => ({ id, name, bankLogo }))
  if (editing && !cards.some((card) => card.id === editing.accountId)) {
    cards.push({ id: editing.accountId, name: editing.accountName, bankLogo: editing.bankLogo })
  }

  return {
    month,
    goToPreviousMonth: resetFilter(goToPreviousMonth),
    goToNextMonth: resetFilter(goToNextMonth),
    isLoading: notes.isPending,
    loadError: notes.error instanceof ApiClientError ? notes.error.error.message : listError,
    notes: list,
    groups: groupNotesByDay(list, currentDateKey()),
    togglePaid: (note: PersonalNote) => {
      setListError(null)
      void togglePaid(note)
    },
    hasNotes: list.length > 0 || isFiltering,
    totalCents: notes.data?.totalCents ?? 0,
    paidCents: notes.data?.paidCents ?? 0,
    unpaidCents: notes.data?.unpaidCents ?? 0,
    filter,
    isFiltering,
    today: currentDateKey(),
    changeFilter: (patch: Partial<PersonalNoteFilter>) => setFilter((current) => ({ ...current, ...patch })),
    isSheetOpen,
    isEditing: editing !== null,
    savedDescription: editing?.description ?? '',
    cards,
    form,
    openNew: () => open(null),
    openNote: (note: PersonalNote) => open(note),
    close: () => setIsSheetOpen(false),
    change: (patch: Partial<PersonalNoteFormValues>) => {
      setForm((current) => ({ ...current, ...patch }))
      setFieldErrors((current) => {
        const next = { ...current }
        for (const key of Object.keys(patch)) delete next[key as keyof PersonalNoteFieldErrors]
        return next
      })
    },
    save: () => void save(),
    askDelete: () => setConfirmingDelete(true),
    cancelDelete: () => setConfirmingDelete(false),
    remove: () => void remove(),
    isSaving: saveNote.isPending,
    isDeleting: deleteNote.isPending,
    confirmingDelete,
    fieldErrors,
    error,
  }
}
