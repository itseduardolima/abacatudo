import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { invoicePaymentsResponseSchema, type InvoicePaymentInput, type InvoicePaymentsResponse } from '@gastos/shared'
import { apiRequest } from '@/lib/api-client'
import { MONTH_SUMMARY_QUERY_KEY } from './use-month-summary'

const paymentsKey = (accountId: string, month: string) => ['invoice-payments', accountId, month]

export function useInvoicePayments(accountId: string, month: string) {
  return useQuery({
    queryKey: paymentsKey(accountId, month),
    queryFn: () =>
      apiRequest(`/invoices/${accountId}/payments?month=${month}`, { schema: invoicePaymentsResponseSchema }),
    enabled: accountId !== '',
  })
}

function useOnPaymentsChanged(accountId: string, month: string) {
  const queryClient = useQueryClient()
  return (data: InvoicePaymentsResponse) => {
    queryClient.setQueryData(paymentsKey(accountId, month), data)
    void queryClient.invalidateQueries({ queryKey: MONTH_SUMMARY_QUERY_KEY })
    void queryClient.invalidateQueries({ queryKey: ['budget-pace'] })
  }
}

export function useAddInvoicePayment(accountId: string, month: string) {
  const onSuccess = useOnPaymentsChanged(accountId, month)
  return useMutation({
    mutationFn: (input: InvoicePaymentInput) =>
      apiRequest(`/invoices/${accountId}/payments?month=${month}`, {
        method: 'POST',
        body: input,
        schema: invoicePaymentsResponseSchema,
      }),
    onSuccess,
  })
}

export function useDeleteInvoicePayment(accountId: string, month: string) {
  const onSuccess = useOnPaymentsChanged(accountId, month)
  return useMutation({
    mutationFn: (paymentId: string) =>
      apiRequest(`/invoices/payments/${paymentId}`, { method: 'DELETE', schema: invoicePaymentsResponseSchema }),
    onSuccess,
  })
}
