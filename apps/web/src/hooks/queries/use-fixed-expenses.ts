import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { fixedExpenseSchema } from '@gastos/shared'
import { z } from 'zod'
import { apiRequest } from '@/lib/api-client'

export const FIXED_EXPENSES_QUERY_KEY = ['fixed-expenses']

export function useFixedExpenses(month?: string) {
  return useQuery({
    queryKey: [...FIXED_EXPENSES_QUERY_KEY, month ?? 'current'],
    queryFn: () =>
      apiRequest(`/fixed-expenses${month ? `?month=${month}` : ''}`, { schema: z.array(fixedExpenseSchema) }),
    placeholderData: keepPreviousData,
  })
}
