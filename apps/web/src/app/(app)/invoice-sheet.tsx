'use client'

import type { Invoice } from '@gastos/shared'
import { useEffect } from 'react'
import { Button } from '@/components/ui/Button'
import { InlineAlert } from '@/components/ui/InlineAlert'
import { MoneyInput } from '@/components/ui/MoneyInput'
import { formatMonthName } from '@/lib/utils/format-month'

export function InvoiceSheet({
  invoice,
  month,
  total,
  paid,
  onTotalChange,
  onPaidChange,
  onSave,
  onClose,
  isSaving,
  error,
}: {
  invoice: Invoice
  month: string
  total: string
  paid: boolean
  onTotalChange: (value: string) => void
  onPaidChange: (value: boolean) => void
  onSave: () => void
  onClose: () => void
  isSaving: boolean
  error: string | null
}) {
  useEffect(() => {
    document.body.style.overflow = 'hidden'
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = ''
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [onClose])

  return (
    <div className="fixed inset-0 z-40">
      <button type="button" aria-label="Fechar" onClick={onClose} className="absolute inset-0 bg-scrim" />
      <form
        className="absolute inset-x-2 bottom-0 rounded-t-card-lg bg-canvas px-4 pt-2.5 shadow-xl"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 24px)' }}
        onSubmit={(event) => {
          event.preventDefault()
          onSave()
        }}
        noValidate
      >
        <div className="mx-auto mb-3.5 h-1 w-10 rounded-pill bg-border" />
        <p className="text-lg font-bold text-ink">{invoice.accountName}</p>
        <p className="mb-3 text-sm text-muted">Fatura de {formatMonthName(month)}, como está no app do banco.</p>
        {error && (
          <div className="mb-3">
            <InlineAlert>{error}</InlineAlert>
          </div>
        )}
        <MoneyInput
          label="Total da fatura"
          value={total}
          onChange={(event) => onTotalChange(event.target.value)}
          autoFocus
        />
        <label className="mt-4 flex items-center gap-3">
          <input
            type="checkbox"
            checked={paid}
            onChange={(event) => onPaidChange(event.target.checked)}
            className="h-5 w-5 accent-[var(--color-primary)]"
          />
          <span className="font-medium text-ink">Já paguei esta fatura</span>
        </label>
        <div className="mt-5 flex items-center gap-3">
          <Button type="submit" state={isSaving ? 'loading' : 'idle'}>
            Salvar
          </Button>
          <Button type="button" variant="link" onClick={onClose}>
            Cancelar
          </Button>
        </div>
      </form>
    </div>
  )
}
