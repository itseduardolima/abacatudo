import { BankAvatar } from '@/components/finance/BankAvatar'
import type { CardOption } from '@/lib/utils/charge-form'

export function CardPicker({
  cards,
  value,
  onChange,
  error,
}: {
  cards: CardOption[]
  value: string
  onChange: (accountId: string) => void
  error?: string
}) {
  return (
    <div>
      <p className="mb-2 text-sm font-medium text-text">Cartão</p>
      <div className="flex flex-wrap gap-2">
        {cards.map((card) => {
          const isSelected = value === card.id
          return (
            <button
              key={card.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onChange(card.id)}
              className={`flex h-9 items-center gap-2 rounded-pill px-3 text-sm font-semibold ${
                isSelected ? 'bg-primary text-primary-ink' : 'bg-canvas text-text shadow-hair'
              }`}
            >
              <BankAvatar bankLogo={card.bankLogo} fallbackInitial={card.name.charAt(0).toUpperCase()} size={24} />
              {card.name}
            </button>
          )
        })}
      </div>
      {error && <p className="mt-1.5 text-xs font-medium text-danger">{error}</p>}
    </div>
  )
}
