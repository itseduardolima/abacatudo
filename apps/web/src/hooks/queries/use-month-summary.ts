import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { monthSummarySchema } from '@gastos/shared'
import { apiRequest } from '@/lib/api-client'

export const MONTH_SUMMARY_QUERY_KEY = ['month-summary']

export function useMonthSummary(month: string) {
  return useQuery({
    queryKey: [...MONTH_SUMMARY_QUERY_KEY, month],
    queryFn: () => apiRequest(`/invoices?month=${month}`, { schema: monthSummarySchema }),
    placeholderData: keepPreviousData,
  })
}
