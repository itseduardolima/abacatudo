'use client'

import type { InvoicePayment } from '@gastos/shared'
import { Trash2 } from 'lucide-react'
import { MoneyText } from '@/components/finance/MoneyText'
import { dayAndShortMonth, formatLongDate } from '@/lib/utils/format-month'
import { formatMoney } from '@/lib/utils/format-money'

export function PaymentList({
  payments,
  onDelete,
}: {
  payments: InvoicePayment[]
  onDelete: (payment: InvoicePayment) => void
}) {
  if (payments.length === 0) return <p className="mt-2 text-sm text-muted">Nenhum pagamento lançado.</p>
  return (
    <ul className="mt-1 divide-y divide-surface">
      {payments.map((payment) => {
        const { day, month } = dayAndShortMonth(payment.date)
        return (
          <li key={payment.id} className="flex items-center gap-3 py-2.5">
            <span
              aria-label={formatLongDate(payment.date)}
              className="flex h-11 w-11 flex-shrink-0 flex-col items-center justify-center rounded-card bg-surface leading-none"
            >
              <span className="text-base font-bold tabular-nums text-ink">{day}</span>
              <span className="mt-0.5 text-[11px] text-muted">{month}</span>
            </span>
            <MoneyText cents={payment.amountCents} className="flex-1" />
            <button
              type="button"
              aria-label={`Apagar pagamento de ${formatMoney(payment.amountCents)}`}
              onClick={() => onDelete(payment)}
              className="flex h-9 w-9 items-center justify-center rounded-full"
            >
              <Trash2 size={17} strokeWidth={1.8} className="text-muted" />
            </button>
          </li>
        )
      })}
    </ul>
  )
}
