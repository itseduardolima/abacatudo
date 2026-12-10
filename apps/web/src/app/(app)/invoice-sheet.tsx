'use client'

import type { Invoice } from '@gastos/shared'
import { ChevronRight, X } from 'lucide-react'
import Link from 'next/link'
import { BankAvatar } from '@/components/finance/BankAvatar'
import { MoneyText } from '@/components/finance/MoneyText'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { InlineAlert } from '@/components/ui/InlineAlert'
import { MoneyInput } from '@/components/ui/MoneyInput'
import { formatMonthName } from '@/lib/utils/format-month'
import { useModalLock } from '@/hooks/use-modal-lock'

export function InvoiceSheet({
  invoice,
  month,
  bankValue,
  onBankValueChange,
  bankValueError,
  onSave,
  onClose,
  isSaving,
  error,
}: {
  invoice: Invoice
  month: string
  bankValue: string
  onBankValueChange: (value: string) => void
  bankValueError: string | null
  onSave: () => void
  onClose: () => void
  isSaving: boolean
  error: string | null
}) {
  useModalLock(onClose)
  const paidWidth = invoice.totalCents > 0 ? Math.min((invoice.paidCents / invoice.totalCents) * 100, 100) : 0

  return (
    <div className="fixed inset-0 z-40">
      <button type="button" aria-label="Fechar" onClick={onClose} className="absolute inset-0 bg-scrim" />
      <div
        role="dialog"
        aria-label={`Fatura ${invoice.accountName}`}
        className="absolute inset-x-2 bottom-0 mx-auto max-h-[92vh] max-w-[440px] overflow-y-auto rounded-t-card-lg bg-canvas px-5 pt-2.5 shadow-xl"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 24px)' }}
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-pill bg-border" />
        <header className="flex items-center gap-3">
          <BankAvatar
            bankLogo={invoice.bankLogo}
            fallbackInitial={invoice.accountName.charAt(0).toUpperCase()}
            size={36}
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-lg font-bold leading-tight text-ink">{invoice.accountName}</p>
            <p className="text-sm text-muted">Fatura de {formatMonthName(month)}</p>
          </div>
          <button
            type="button"
            aria-label="Fechar"
            onClick={onClose}
            className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-surface text-ink"
          >
            <X size={18} strokeWidth={2} />
          </button>
        </header>

        <form
          aria-label="Valor da fatura"
          className="mt-5 rounded-card-lg bg-surface p-4"
          onSubmit={(event) => {
            event.preventDefault()
            onSave()
          }}
          noValidate
        >
          {error && (
            <div className="mb-3">
              <InlineAlert>{error}</InlineAlert>
            </div>
          )}
          <div className="grid grid-cols-[1fr_auto] items-start gap-2">
            <MoneyInput
              label="Valor no app do banco"
              name="invoiceBankValue"
              value={bankValue}
              onChange={(event) => onBankValueChange(event.target.value)}
              error={bankValueError ?? undefined}
            />
            <Button type="submit" variant="outline" state={isSaving ? 'loading' : 'idle'} className="mt-[26px] px-5">
              Salvar
            </Button>
          </div>
          <p className="mt-2 text-xs text-muted">Pagou uma parte? Lance em Pagamentos em vez de mudar este valor.</p>
          {invoice.totalCents > 0 ? (
            <div className="mt-4">
              <div className="h-1.5 overflow-hidden rounded-pill bg-canvas">
                <div className="h-full rounded-pill bg-primary" style={{ width: `${paidWidth}%` }} />
              </div>
              <div className="mt-3 flex items-end justify-between gap-3">
                <div>
                  <p className="text-xs text-muted">Pago</p>
                  <MoneyText cents={invoice.paidCents} />
                </div>
                {invoice.paid ? (
                  <Badge>Fatura paga</Badge>
                ) : (
                  <div className="text-right">
                    <p className="text-xs text-muted">Total das compras</p>
                    <MoneyText cents={invoice.totalCents} />
                  </div>
                )}
              </div>
            </div>
          ) : (
            <p className="mt-3 text-sm text-muted">Salve o valor para lançar pagamentos.</p>
          )}
        </form>

        <Link
          href={`/invoice-payments?account=${invoice.accountId}&month=${month}`}
          className="mt-3 flex items-center justify-between gap-3 rounded-card-lg px-1 py-3"
        >
          <span>
            <span className="block font-semibold text-ink">Pagamentos</span>
            <span className="block text-sm text-muted">Adiantamentos e histórico</span>
          </span>
          <ChevronRight size={20} strokeWidth={2} className="flex-shrink-0 text-muted" />
        </Link>
      </div>
    </div>
  )
}
