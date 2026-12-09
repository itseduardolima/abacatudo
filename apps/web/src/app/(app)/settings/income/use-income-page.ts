'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { useBudgetMonth } from '@/hooks/queries/use-budget-month'
import { useUpdateBudgetMonth } from '@/hooks/queries/use-update-budget-month'
import { ApiClientError } from '@/lib/api-client'
import { maskMoneyInput, parseMoneyInput } from '@/lib/utils/format-money'
import { currentMonthKey, shiftMonthKey } from '@/lib/utils/format-month'

interface FormValues {
  income: string
}

export function useIncomePage() {
  const router = useRouter()
  const currentMonth = currentMonthKey()
  const nextMonth = shiftMonthKey(currentMonth, 1)
  const [month, setMonth] = useState(currentMonth)
  const budgetMonth = useBudgetMonth(month)
  const updateBudgetMonth = useUpdateBudgetMonth()
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm<FormValues>({ defaultValues: { income: '' } })

  useEffect(() => {
    if (!budgetMonth.data) return
    reset({ income: maskMoneyInput(String(budgetMonth.data.incomeCents)) })
  }, [budgetMonth.data, reset])

  const onSubmit = handleSubmit(async (values) => {
    try {
      await updateBudgetMonth.mutateAsync({
        month,
        input: { incomeCents: values.income ? parseMoneyInput(values.income) : 0 },
      })
      router.push('/')
    } catch (error) {
      if (!(error instanceof ApiClientError)) throw error
      const fieldErrors = error.error.details?.fieldErrors as Record<string, string[] | undefined> | undefined
      setError('income', { message: fieldErrors?.incomeCents?.[0] ?? error.error.message })
    }
  })

  return {
    isLoading: budgetMonth.isPending,
    month,
    isNextMonth: month === nextMonth,
    goToPreviousMonth: () => setMonth(currentMonth),
    goToNextMonth: () => setMonth(nextMonth),
    register,
    errors,
    onSubmit,
    isSaving: updateBudgetMonth.isPending,
    isDirty,
  }
}
