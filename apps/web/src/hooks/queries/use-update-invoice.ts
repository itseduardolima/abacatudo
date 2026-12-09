import { useMutation, useQueryClient } from '@tanstack/react-query'
import { invoiceSchema, type UpdateInvoiceInput } from '@gastos/shared'
import { apiRequest } from '@/lib/api-client'
import { MONTH_SUMMARY_QUERY_KEY } from './use-month-summary'

export function useUpdateInvoice() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ accountId, month, input }: { accountId: string; month: string; input: UpdateInvoiceInput }) =>
      apiRequest(`/invoices/${accountId}?month=${month}`, { method: 'PATCH', body: input, schema: invoiceSchema }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: MONTH_SUMMARY_QUERY_KEY })
      void queryClient.invalidateQueries({ queryKey: ['budget-pace'] })
    },
  })
}
