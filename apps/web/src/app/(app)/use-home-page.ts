'use client'

import type { Invoice } from '@gastos/shared'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useMonthNavigation } from '@/hooks/use-month-navigation'
import { useBudgetPace } from '@/hooks/queries/use-budget-pace'
import { useFixedExpenses } from '@/hooks/queries/use-fixed-expenses'
import { useMe } from '@/hooks/queries/use-me'
import { useMonthSummary } from '@/hooks/queries/use-month-summary'
import { useSetFixedExpensePaid } from '@/hooks/queries/use-set-fixed-expense-paid'
import { useUpdateInvoice } from '@/hooks/queries/use-update-invoice'
import { ApiClientError } from '@/lib/api-client'
import { maskMoneyInput, parseMoneyInput } from '@/lib/utils/format-money'

export function useHomePage() {
  const router = useRouter()
  const me = useMe()
  const { month, goToPreviousMonth, goToNextMonth } = useMonthNavigation()
  const summary = useMonthSummary(month)
  const pace = useBudgetPace(month)
  const fixedExpenses = useFixedExpenses(month)
  const updateInvoice = useUpdateInvoice()
  const setFixedExpensePaid = useSetFixedExpensePaid()

  const [editing, setEditing] = useState<Invoice | null>(null)
  const [total, setTotal] = useState('')
  const [paid, setPaid] = useState(false)
  const [invoiceError, setInvoiceError] = useState<string | null>(null)
  const [paidError, setPaidError] = useState<string | null>(null)
  const [pendingIds, setPendingIds] = useState<ReadonlySet<string>>(new Set())

  useEffect(() => {
    if (me.isError) router.replace('/login')
  }, [me.isError, router])

  const openInvoice = (invoice: Invoice) => {
    setEditing(invoice)
    setTotal(invoice.totalCents > 0 ? maskMoneyInput(String(invoice.totalCents)) : '')
    setPaid(Boolean(invoice.paidAt))
    setInvoiceError(null)
  }

  const closeInvoice = () => setEditing(null)

  const saveInvoice = async () => {
    if (!editing) return
    setInvoiceError(null)
    const totalCents = total ? parseMoneyInput(total) : 0
    try {
      await updateInvoice.mutateAsync({ accountId: editing.accountId, month, input: { totalCents, paid } })
      setEditing(null)
    } catch (error) {
      if (error instanceof ApiClientError) setInvoiceError(error.error.message)
      else throw error
    }
  }

  const togglePaid = async (id: string, nextPaid: boolean) => {
    if (pendingIds.has(id)) return
    setPaidError(null)
    setPendingIds((ids) => new Set(ids).add(id))
    try {
      await setFixedExpensePaid.mutateAsync({ id, month, paid: nextPaid })
    } catch (error) {
      if (error instanceof ApiClientError) setPaidError(error.error.message)
      else throw error
    } finally {
      setPendingIds((ids) => {
        const next = new Set(ids)
        next.delete(id)
        return next
      })
    }
  }

  return {
    month,
    goToPreviousMonth,
    goToNextMonth,
    isLoading: me.isPending || me.isError || summary.isPending || pace.isPending,
    summary: summary.data,
    pace: pace.data,
    fixedExpenses: fixedExpenses.data ?? [],
    editing,
    total,
    paid,
    setTotal,
    setPaid,
    openInvoice,
    closeInvoice,
    saveInvoice,
    isSavingInvoice: updateInvoice.isPending,
    invoiceError,
    togglePaid,
    pendingIds,
    paidError,
  }
}
