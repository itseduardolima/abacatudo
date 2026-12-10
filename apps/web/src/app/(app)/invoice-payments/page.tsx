'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect } from 'react'
import { currentMonthKey } from '@/lib/utils/format-month'
import { InvoicePaymentsView } from './invoice-payments-view'

export default function InvoicePaymentsPage() {
  return (
    <Suspense>
      <InvoicePaymentsFromUrl />
    </Suspense>
  )
}

function InvoicePaymentsFromUrl() {
  const params = useSearchParams()
  const router = useRouter()
  const accountId = params.get('account') ?? ''

  useEffect(() => {
    if (accountId === '') router.replace('/')
  }, [accountId, router])

  return <InvoicePaymentsView accountId={accountId} month={params.get('month') ?? currentMonthKey()} />
}
