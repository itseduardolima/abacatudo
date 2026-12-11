import type { Charge } from '@gastos/shared'
import { Check } from 'lucide-react'
import { BankAvatar } from '@/components/finance/BankAvatar'
import { MoneyText } from '@/components/finance/MoneyText'

export function ChargeRow({
  charge,
  onOpen,
  onTogglePaid,
}: {
  charge: Charge
  onOpen: () => void
  onTogglePaid: (personId: string) => void
}) {
  const others = charge.splits.filter((split) => !split.isSelf)
  const allPaid = others.length > 0 && others.every((split) => split.paid)
  const single = others.length === 1 ? others[0]! : null
  return (
    <div className="border-b border-surface py-3.5 last:border-0">
      <div className="flex items-center gap-3">
        <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 items-center gap-3 text-left">
          <BankAvatar
            bankLogo={charge.bankLogo}
            fallbackInitial={charge.accountName.charAt(0).toUpperCase()}
            size={32}
          />
          <span className="min-w-0 flex-1">
            <span className={`block truncate font-semibold ${allPaid ? 'text-muted' : 'text-ink'}`}>
              {charge.description}
            </span>
            <span className="block truncate text-xs text-muted">
              {charge.accountName}
              {charge.installmentTotal > 1 && ` · ${charge.installmentNumber}/${charge.installmentTotal}`}
              {single && ` · ${charge.splits.map((split) => split.personName).join(', ')}`}
            </span>
          </span>
          <MoneyText cents={charge.amountCents} className={allPaid ? '!text-muted' : ''} />
        </button>
        {single && (
          <button
            type="button"
            aria-label={`${single.paid ? 'Desmarcar' : 'Marcar'} ${single.personName} como paga em ${charge.description}`}
            aria-pressed={single.paid}
            onClick={() => onTogglePaid(single.personId)}
            className={`flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full ${
              single.paid ? 'bg-primary text-primary-ink' : 'border-2 border-border'
            }`}
          >
            {single.paid && <Check size={16} strokeWidth={3} />}
          </button>
        )}
      </div>
      {others.length > 1 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5 pl-11">
          {others.map((split) => (
            <button
              key={split.personId}
              type="button"
              aria-label={`${split.paid ? 'Desmarcar' : 'Marcar'} ${split.personName} como paga em ${charge.description}`}
              aria-pressed={split.paid}
              onClick={() => onTogglePaid(split.personId)}
              className={`inline-flex h-7 items-center gap-1 rounded-pill px-2.5 text-xs font-semibold ${
                split.paid ? 'bg-primary text-primary-ink' : 'text-text shadow-hair'
              }`}
            >
              {split.paid && <Check size={13} strokeWidth={3} />}
              {split.personName}
              <MoneyText cents={split.amountCents} className="!font-normal !text-inherit" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
