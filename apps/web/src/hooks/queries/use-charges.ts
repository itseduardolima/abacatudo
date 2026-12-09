import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { chargesResponseSchema } from '@gastos/shared'
import { apiRequest } from '@/lib/api-client'

export const CHARGES_QUERY_KEY = ['charges']

export function useCharges(month: string) {
  return useQuery({
    queryKey: [...CHARGES_QUERY_KEY, month],
    queryFn: () => apiRequest(`/charges?month=${month}`, { schema: chargesResponseSchema }),
    placeholderData: keepPreviousData,
  })
}
