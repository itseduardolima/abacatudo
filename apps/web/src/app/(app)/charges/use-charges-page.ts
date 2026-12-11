'use client'

import type { Charge } from '@gastos/shared'
import { useState } from 'react'
import type { ChargeFieldErrors } from './charge-sheet'
import { useStatementsSheet } from './use-statements-sheet'
import { useDebouncedValue } from '@/hooks/use-debounced-value'
import { useMonthNavigation } from '@/hooks/use-month-navigation'
import { useAccounts } from '@/hooks/queries/use-accounts'
import { useCharges } from '@/hooks/queries/use-charges'
import { useMonthSummary } from '@/hooks/queries/use-month-summary'
import { usePeople } from '@/hooks/queries/use-people'
import { useDeleteCharge, useSaveCharge, useSetChargePaid } from '@/hooks/queries/use-save-charge'
import { ApiClientError } from '@/lib/api-client'
import { EMPTY_CHARGE_FILTER, isFilterActive, type ChargeFilter } from '@/lib/utils/charge-filter'
import {
  EMPTY_CHARGE_FORM,
  chargeFormToInput,
  chargeToForm,
  type CardOption,
  type ChargeFormValues,
} from '@/lib/utils/charge-form'

const FIELD_BY_API_KEY = {
  accountId: 'accountId',
  description: 'description',
  amountCents: 'amount',
  installmentTotal: 'installmentTotal',
  installmentNumber: 'installmentNumber',
  personIds: 'personIds',
} as const

const FIELD_BY_ERROR_CODE: Record<string, keyof ChargeFieldErrors> = {
  ACCOUNT_NOT_FOUND: 'accountId',
  PERSON_NOT_FOUND: 'personIds',
  CHARGE_NEEDS_OTHER_PERSON: 'personIds',
}

export function useChargesPage() {
  const { month, goToPreviousMonth, goToNextMonth } = useMonthNavigation()
  const summary = useMonthSummary(month)
  const people = usePeople()
  const accounts = useAccounts()
  const saveCharge = useSaveCharge()
  const deleteCharge = useDeleteCharge()
  const setChargePaid = useSetChargePaid()
  const [listError, setListError] = useState<string | null>(null)
  const statementsSheet = useStatementsSheet(month)

  const [editing, setEditing] = useState<Charge | null>(null)
  const [isSheetOpen, setIsSheetOpen] = useState(false)
  const [form, setForm] = useState<ChargeFormValues>(EMPTY_CHARGE_FORM)
  const [fieldErrors, setFieldErrors] = useState<ChargeFieldErrors>({})
  const [error, setError] = useState<string | null>(null)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [filter, setFilter] = useState<ChargeFilter>(EMPTY_CHARGE_FILTER)
  const typedQuery = useDebouncedValue(filter.query, 300)
  const debouncedQuery = filter.query === '' ? '' : typedQuery
  const charges = useCharges(month, { ...filter, query: debouncedQuery })

  const open = (charge: Charge | null) => {
    setEditing(charge)
    const activeCards = accounts.data ?? []
    setForm(
      charge
        ? chargeToForm(charge)
        : { ...EMPTY_CHARGE_FORM, accountId: activeCards.length === 1 ? activeCards[0]!.id : '' },
    )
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
    const codeField = FIELD_BY_ERROR_CODE[caught.error.code]
    if (codeField) next[codeField] = caught.error.message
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
    try {
      await deleteCharge.mutateAsync(editing.id)
      setIsSheetOpen(false)
    } catch (caught) {
      setConfirmingDelete(false)
      showError(caught)
    }
  }

  const togglePaid = async (charge: Charge, personId: string) => {
    const split = charge.splits.find((item) => item.personId === personId)
    if (!split) return
    setListError(null)
    try {
      await setChargePaid.mutateAsync({ id: charge.id, month, personId, paid: !split.paid })
    } catch (caught) {
      if (!(caught instanceof ApiClientError)) throw caught
      setListError(caught.error.message)
    }
  }

  const togglePerson = (personId: string) => {
    setFieldErrors((current) => ({ ...current, personIds: undefined }))
    setForm((current) => ({
      ...current,
      personIds: current.personIds.includes(personId)
        ? current.personIds.filter((id) => id !== personId)
        : [...current.personIds, personId],
    }))
  }

  const inCharge = new Set(editing?.splits.map((split) => split.personId) ?? [])
  const selectablePeople = (people.data ?? [])
    .filter((person) => !person.archivedAt || inCharge.has(person.id))
    .sort((a, b) => Number(b.isSelf) - Number(a.isSelf))

  const cards: CardOption[] = (accounts.data ?? []).map(({ id, name, bankLogo }) => ({ id, name, bankLogo }))
  if (editing && !cards.some((card) => card.id === editing.accountId)) {
    cards.push({ id: editing.accountId, name: editing.accountName, bankLogo: editing.bankLogo })
  }

  const monthCharges = charges.data?.charges ?? []
  const filterCards = (summary.data?.invoices ?? [])
    .filter((invoice) => invoice.notMineCents > 0)
    .map((invoice) => ({ id: invoice.accountId, name: invoice.accountName }))
  const filterPeople = (summary.data?.people ?? []).map((person) => ({ id: person.personId, name: person.personName }))

  return {
    month,
    goToPreviousMonth: () => {
      setFilter(EMPTY_CHARGE_FILTER)
      goToPreviousMonth()
    },
    goToNextMonth: () => {
      setFilter(EMPTY_CHARGE_FILTER)
      goToNextMonth()
    },
    isLoading: charges.isPending,
    hasCharges: filterPeople.length > 0 || monthCharges.length > 0,
    charges: monthCharges,
    totalCents: charges.data?.totalCents ?? 0,
    receivedCents: charges.data?.receivedCents ?? 0,
    pendingCents: charges.data?.pendingCents ?? 0,
    listError,
    togglePaid: (charge: Charge, personId: string) => void togglePaid(charge, personId),
    filter,
    isFiltering: isFilterActive(filter),
    filterCards,
    filterPeople,
    setQuery: (query: string) => setFilter((current) => ({ ...current, query })),
    setCardFilter: (accountId: string | null) => setFilter((current) => ({ ...current, accountId })),
    setPersonFilter: (personId: string | null) => setFilter((current) => ({ ...current, personId })),
    setStatusFilter: (status: ChargeFilter['status']) => setFilter((current) => ({ ...current, status })),
    clearFilter: () => setFilter(EMPTY_CHARGE_FILTER),
    statementsSheet,
    isSheetOpen,
    isEditing: editing !== null,
    savedDescription: editing?.description ?? '',
    form,
    people: selectablePeople,
    cards,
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
    askDelete: () => setConfirmingDelete(true),
    cancelDelete: () => setConfirmingDelete(false),
    remove: () => void remove(),
    isSaving: saveCharge.isPending,
    isDeleting: deleteCharge.isPending,
    confirmingDelete,
    fieldErrors,
    error,
  }
}
