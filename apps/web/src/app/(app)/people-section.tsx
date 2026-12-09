import type { PersonTotal } from '@gastos/shared'
import { ChevronRight } from 'lucide-react'
import Link from 'next/link'
import { MoneyText } from '@/components/finance/MoneyText'
import { personAvatarClass, personInitial } from '@/lib/utils/person-avatar'

export function PeopleSection({ people }: { people: PersonTotal[] }) {
  return (
    <section>
      <Link href="/charges" className="flex items-center gap-1 text-lg font-bold text-ink">
        <h2>Não é meu</h2>
        <ChevronRight size={18} strokeWidth={2} />
      </Link>
      {people.length === 0 ? (
        <p className="mt-2 text-sm text-muted">Ninguém usou seu cartão neste mês.</p>
      ) : (
        <ul className="mt-1">
          {people.map((person, index) => (
            <li key={person.personId} className="flex items-center gap-3 border-b border-surface py-3 last:border-0">
              <span
                aria-hidden
                className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${personAvatarClass(false, index)}`}
              >
                {personInitial(person.personName)}
              </span>
              <span className="flex-1 truncate font-semibold text-ink">{person.personName}</span>
              <MoneyText cents={person.amountCents} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
