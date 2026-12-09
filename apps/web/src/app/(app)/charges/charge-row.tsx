import type { Charge } from '@gastos/shared'
import { MoneyText } from '@/components/finance/MoneyText'

export function ChargeRow({ charge, onOpen }: { charge: Charge; onOpen: () => void }) {
  const people = charge.splits.map((split) => split.personName).join(', ')
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full items-center gap-3 border-b border-surface py-3.5 text-left last:border-0"
    >
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-ink">{charge.description}</p>
        <p className="truncate text-xs text-muted">
          {charge.installmentTotal > 1 && `${charge.installmentNumber}/${charge.installmentTotal} · `}
          {people}
        </p>
      </div>
      <MoneyText cents={charge.amountCents} />
    </button>
  )
}
