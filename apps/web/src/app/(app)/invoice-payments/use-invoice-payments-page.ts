import { useState } from 'react'
import type { InvoicePayment } from '@gastos/shared'
import { ApiClientError } from '@/lib/api-client'
import { currentDateKey } from '@/lib/utils/format-month'
import { maskMoneyInput, parseMoneyInput } from '@/lib/utils/format-money'
import { useAddInvoicePayment, useDeleteInvoicePayment, useInvoicePayments } from '@/hooks/queries/use-invoice-payments'

export function useInvoicePaymentsPage(accountId: string, month: string) {
  const today = currentDateKey()
  const payments = useInvoicePayments(accountId, month)
  const addPayment = useAddInvoicePayment(accountId, month)
  const deletePayment = useDeleteInvoicePayment(accountId, month)
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(today)
  const [amountError, setAmountError] = useState<string | null>(null)
  const [dateError, setDateError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [confirming, setConfirming] = useState<InvoicePayment | null>(null)
  const [isFormOpen, setIsFormOpen] = useState(false)

  const showError = (caught: unknown) => {
    if (!(caught instanceof ApiClientError)) throw caught
    const fields = caught.error.details?.fieldErrors as Record<string, string[] | undefined> | undefined
    const field = caught.error.details?.field
    if (fields?.amountCents || fields?.date) {
      setAmountError(fields.amountCents?.[0] ?? null)
      setDateError(fields.date?.[0] ?? null)
    } else if (field === 'amountCents') setAmountError(caught.error.message)
    else setError(caught.error.message)
  }

  const submit = async () => {
    setAmountError(null)
    setDateError(null)
    setError(null)
    try {
      await addPayment.mutateAsync({ amountCents: amount ? parseMoneyInput(amount) : 0, date })
      setAmount('')
      setDate(today)
      setIsFormOpen(false)
    } catch (caught) {
      showError(caught)
    }
  }

  const confirmDelete = async () => {
    if (!confirming) return
    setError(null)
    try {
      await deletePayment.mutateAsync(confirming.id)
    } catch (caught) {
      showError(caught)
    } finally {
      setConfirming(null)
    }
  }

  return {
    today,
    invoice: payments.data?.invoice,
    payments: payments.data?.payments ?? [],
    fromChargesCents: payments.data?.fromChargesCents ?? 0,
    isLoading: payments.isPending && accountId !== '',
    loadError: payments.error instanceof ApiClientError ? payments.error.error.message : null,
    amount,
    setAmount: (value: string) => {
      setAmount(value)
      setAmountError(null)
    },
    date,
    setDate: (value: string) => {
      setDate(value)
      setDateError(null)
    },
    amountError,
    dateError,
    error,
    add: () => void submit(),
    isFormOpen,
    openForm: () => setIsFormOpen(true),
    closeForm: () => {
      setIsFormOpen(false)
      setAmount('')
      setDate(today)
      setAmountError(null)
      setDateError(null)
    },
    suggestions: payments.data?.suggestedCents ?? [],
    fill: (cents: number) => {
      setAmount(maskMoneyInput(String(cents)))
      setAmountError(null)
    },
    isAdding: addPayment.isPending,
    confirming,
    askDelete: setConfirming,
    cancelDelete: () => setConfirming(null),
    confirmDelete: () => void confirmDelete(),
    isDeleting: deletePayment.isPending,
  }
}
