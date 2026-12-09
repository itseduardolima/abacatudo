import { useQuery } from '@tanstack/react-query'
import { budgetMonthSchema } from '@gastos/shared'
import { apiRequest } from '@/lib/api-client'

export const BUDGET_MONTH_QUERY_KEY = ['budget-month']

export function useBudgetMonth(month: string) {
  return useQuery({
    queryKey: [...BUDGET_MONTH_QUERY_KEY, month],
    queryFn: () => apiRequest(`/budget/month?month=${month}`, { schema: budgetMonthSchema }),
  })
}
