'use client'

import type { Charge } from '@gastos/shared'
import { useState } from 'react'
import type { ChargeFieldErrors } from './charge-sheet'
import { useStatementsSheet } from './use-statements-sheet'
import { useMonthNavigation } from '@/hooks/use-month-navigation'
import { useCharges } from '@/hooks/queries/use-charges'
import { useMonthSummary } from '@/hooks/queries/use-month-summary'
import { usePeople } from '@/hooks/queries/use-people'
import { useDeleteCharge, useSaveCharge } from '@/hooks/queries/use-save-charge'
import { ApiClientError } from '@/lib/api-client'
import { EMPTY_CHARGE_FORM, chargeFormToInput, chargeToForm, type ChargeFormValues } from '@/lib/utils/charge-form'

const FIELD_BY_API_KEY = {
  description: 'description',
  amountCents: 'amount',
  installmentTotal: 'installmentTotal',
  installmentNumber: 'installmentNumber',
} as const

export function useChargesPage() {
  const { month, goToPreviousMonth, goToNextMonth } = useMonthNavigation()
  const charges = useCharges(month)
  const summary = useMonthSummary(month)
  const people = usePeople()
  const saveCharge = useSaveCharge()
  const deleteCharge = useDeleteCharge()
  const statementsSheet = useStatementsSheet(month)

  const [editing, setEditing] = useState<Charge | null>(null)
  const [isSheetOpen, setIsSheetOpen] = useState(false)
  const [form, setForm] = useState<ChargeFormValues>(EMPTY_CHARGE_FORM)
  const [fieldErrors, setFieldErrors] = useState<ChargeFieldErrors>({})
  const [error, setError] = useState<string | null>(null)
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  const open = (charge: Charge | null) => {
    setEditing(charge)
    setForm(charge ? chargeToForm(charge) : EMPTY_CHARGE_FORM)
    setFieldErrors({})
    setError(null)
    setConfirmingDelete(false)
    setIsSheetOpen(true)
  }

  const close = () => setIsSheetOpen(false)

  const showError = (caught: unknown) => {
    if (!(caught instanceof ApiClientError)) throw caught
    const apiFieldErrors = caught.error.details?.fieldErrors as Record<string, string[] | undefined> | undefined
    const next: ChargeFieldErrors = {}
    for (const [apiKey, field] of Object.entries(FIELD_BY_API_KEY)) {
      const message = apiFieldErrors?.[apiKey]?.[0]
      if (message) next[field] = message
    }
    const unmapped = Object.entries(apiFieldErrors ?? {})
      .filter(([key]) => !(key in FIELD_BY_API_KEY))
      .map(([, messages]) => messages?.[0])
      .find(Boolean)
    setFieldErrors(next)
    setError(unmapped ?? (Object.keys(next).length === 0 ? caught.error.message : null))
  }

  const save = async () => {
    setFieldErrors({})
    setError(null)
    try {
      await saveCharge.mutateAsync({ id: editing?.id ?? null, input: chargeFormToInput(form, month) })
      setIsSheetOpen(false)
    } catch (caught) {
      showError(caught)
    }
  }

  const remove = async () => {
    if (!editing) return
    if (!confirmingDelete) {
      setConfirmingDelete(true)
      return
    }
    try {
      await deleteCharge.mutateAsync(editing.id)
      setIsSheetOpen(false)
    } catch (caught) {
      showError(caught)
    }
  }

  const togglePerson = (personId: string) =>
    setForm((current) => ({
      ...current,
      personIds: current.personIds.includes(personId)
        ? current.personIds.filter((id) => id !== personId)
        : [...current.personIds, personId],
    }))

  const inCharge = new Set(editing?.splits.map((split) => split.personId) ?? [])
  const selectablePeople = (people.data ?? [])
    .filter((person) => !person.archivedAt || inCharge.has(person.id))
    .sort((a, b) => Number(b.isSelf) - Number(a.isSelf))

  return {
    month,
    goToPreviousMonth,
    goToNextMonth,
    isLoading: charges.isPending,
    charges: charges.data?.charges ?? [],
    notMineCents: summary.data?.notMineCents ?? 0,
    statementsSheet,
    isSheetOpen,
    isEditing: editing !== null,
    form,
    people: selectablePeople,
    openNew: () => open(null),
    openCharge: (charge: Charge) => open(charge),
    close,
    change: (patch: Partial<ChargeFormValues>) => {
      setForm((current) => ({ ...current, ...patch }))
      setFieldErrors((current) => {
        const next = { ...current }
        for (const key of Object.keys(patch)) delete next[key as keyof ChargeFieldErrors]
        return next
      })
    },
    togglePerson,
    changeCustomAmount: (personId: string, value: string) =>
      setForm((current) => ({ ...current, customAmounts: { ...current.customAmounts, [personId]: value } })),
    save: () => void save(),
    remove: () => void remove(),
    isSaving: saveCharge.isPending,
    isDeleting: deleteCharge.isPending,
    confirmingDelete,
    fieldErrors,
    error,
  }
}
