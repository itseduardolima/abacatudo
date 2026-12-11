import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { chargeSchema } from '@gastos/shared'
import { z } from 'zod'
import { apiRequest } from '@/lib/api-client'
import type { ChargeRequest } from '@/lib/utils/charge-form'
import { CHARGES_QUERY_KEY } from './use-charges'
import { MONTH_SUMMARY_QUERY_KEY } from './use-month-summary'
import { STATEMENTS_QUERY_KEY } from './use-statements'

function invalidateMonth(queryClient: QueryClient) {
  for (const queryKey of [
    CHARGES_QUERY_KEY,
    MONTH_SUMMARY_QUERY_KEY,
    STATEMENTS_QUERY_KEY,
    ['budget-pace'],
    ['invoice-payments'],
  ]) {
    void queryClient.invalidateQueries({ queryKey })
  }
}

export function useSaveCharge() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: string | null; input: ChargeRequest }) =>
      apiRequest(id ? `/charges/${id}` : '/charges', {
        method: id ? 'PUT' : 'POST',
        body: input,
        schema: chargeSchema,
      }),
    onSuccess: () => invalidateMonth(queryClient),
  })
}

export function useSetChargePaid() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, month, personId, paid }: { id: string; month: string; personId: string; paid: boolean }) =>
      apiRequest(`/charges/${id}/paid?month=${month}`, {
        method: 'PUT',
        body: { personId, paid },
        schema: chargeSchema,
      }),
    onSuccess: () => invalidateMonth(queryClient),
  })
}

export function useDeleteCharge() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiRequest(`/charges/${id}`, { method: 'DELETE', schema: z.null() }),
    onSuccess: () => invalidateMonth(queryClient),
  })
}
