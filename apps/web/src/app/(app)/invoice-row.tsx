import type { Invoice } from '@gastos/shared'
import { BankAvatar } from '@/components/finance/BankAvatar'
import { MoneyText } from '@/components/finance/MoneyText'
import { Badge } from '@/components/ui/Badge'

export function InvoiceRow({ invoice, onOpen }: { invoice: Invoice; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      disabled={invoice.archived}
      className="flex w-full items-center gap-3 border-b border-surface py-3.5 text-left last:border-0"
    >
      <BankAvatar bankLogo={invoice.bankLogo} fallbackInitial={invoice.accountName.charAt(0).toUpperCase()} size={32} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold text-ink">{invoice.accountName}</span>
        {invoice.notMineCents > 0 && (
          <span className="block text-xs text-muted">
            Meu <MoneyText cents={invoice.mineCents} className="!font-medium !text-muted" />
          </span>
        )}
      </span>
      {invoice.archived && <span className="text-xs text-muted">Arquivado</span>}
      {invoice.paid ? (
        <Badge>Paga</Badge>
      ) : invoice.totalCents > 0 ? (
        <MoneyText cents={invoice.remainingCents} />
      ) : (
        <span className="text-sm text-muted">Digitar valor</span>
      )}
    </button>
  )
}
