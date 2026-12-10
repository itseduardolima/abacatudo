import { useQuery } from '@tanstack/react-query'
import { chargesResponseSchema } from '@gastos/shared'
import { apiRequest } from '@/lib/api-client'
import { EMPTY_CHARGE_FILTER, chargesQueryString, type ChargeFilter } from '@/lib/utils/charge-filter'

export const CHARGES_QUERY_KEY = ['charges']

export function useCharges(month: string, filter: ChargeFilter = EMPTY_CHARGE_FILTER) {
  const query = chargesQueryString(month, filter)
  return useQuery({
    queryKey: [...CHARGES_QUERY_KEY, query],
    queryFn: () => apiRequest(`/charges?${query}`, { schema: chargesResponseSchema }),
    placeholderData: (previous) => (previous?.month === month ? previous : undefined),
  })
}
