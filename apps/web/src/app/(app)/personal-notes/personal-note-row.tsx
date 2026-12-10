import type { PersonalNote } from '@gastos/shared'
import { Check } from 'lucide-react'
import { MoneyText } from '@/components/finance/MoneyText'

export function PersonalNoteRow({
  note,
  onOpen,
  onTogglePaid,
}: {
  note: PersonalNote
  onOpen: () => void
  onTogglePaid: () => void
}) {
  return (
    <div className="flex items-center gap-3 py-2.5">
      <button
        type="button"
        aria-label={note.paid ? `Desmarcar ${note.description} como pago` : `Marcar ${note.description} como pago`}
        aria-pressed={note.paid}
        onClick={onTogglePaid}
        className={`flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full ${
          note.paid ? 'bg-primary text-primary-ink' : 'border-2 border-border'
        }`}
      >
        {note.paid && <Check size={16} strokeWidth={3} />}
      </button>
      <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 items-center gap-3 text-left">
        <span className="min-w-0 flex-1">
          <span className={`block truncate font-medium ${note.paid ? 'text-muted' : 'text-ink'}`}>
            {note.description}
          </span>
          <span className="block truncate text-xs text-muted">
            {note.accountName}
            {note.installmentTotal > 1 && ` · ${note.installmentNumber}/${note.installmentTotal}`}
          </span>
        </span>
        <MoneyText cents={note.amountCents} className={note.paid ? '!text-muted' : ''} />
      </button>
    </div>
  )
}
