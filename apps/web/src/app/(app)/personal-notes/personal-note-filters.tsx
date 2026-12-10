'use client'

import type { PersonalNoteStatus } from '@gastos/shared'
import { CalendarDays, Search, X } from 'lucide-react'
import { useState } from 'react'
import { formatPeriodLabel } from '@/lib/utils/format-month'
import type { PersonalNoteFilter } from '@/lib/utils/personal-note-filter'
import { PeriodCalendar } from './period-calendar'

const STATUS_TABS: { value: PersonalNoteStatus | null; label: string }[] = [
  { value: null, label: 'Todos' },
  { value: 'unpaid', label: 'Não pagos' },
  { value: 'paid', label: 'Pagos' },
]

export function PersonalNoteFilters({
  filter,
  month,
  today,
  onChange,
}: {
  filter: PersonalNoteFilter
  month: string
  today: string
  onChange: (patch: Partial<PersonalNoteFilter>) => void
}) {
  const [isPeriodOpen, setIsPeriodOpen] = useState(false)
  const hasPeriod = filter.from !== '' || filter.to !== ''

  return (
    <section className="flex flex-col gap-3">
      <label className="flex h-11 items-center gap-2 rounded-pill bg-surface px-4 focus-within:ring-2 focus-within:ring-border-strong">
        <Search size={18} strokeWidth={1.8} className="flex-shrink-0 text-muted" />
        <input
          type="text"
          inputMode="search"
          enterKeyHint="search"
          value={filter.query}
          onChange={(event) => onChange({ query: event.target.value })}
          placeholder="Buscar descrição ou valor"
          aria-label="Buscar"
          className="min-w-0 flex-1 bg-transparent text-sm text-ink placeholder:text-muted focus:outline-none focus-visible:outline-none"
        />
        {filter.query && (
          <button type="button" aria-label="Limpar busca" onClick={() => onChange({ query: '' })}>
            <X size={16} strokeWidth={2} className="text-muted" />
          </button>
        )}
      </label>

      <div className="flex items-center justify-between gap-3">
        <div role="radiogroup" aria-label="Status" className="flex gap-1">
          {STATUS_TABS.map((tab) => {
            const isActive = filter.status === tab.value
            return (
              <button
                key={tab.label}
                type="button"
                role="radio"
                aria-checked={isActive}
                onClick={() => onChange({ status: tab.value })}
                className={`h-8 rounded-pill px-3 text-sm font-semibold ${
                  isActive ? 'bg-primary text-primary-ink' : 'text-text'
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-expanded={isPeriodOpen}
            onClick={() => setIsPeriodOpen((open) => !open)}
            className={`flex h-8 items-center gap-1.5 rounded-pill px-3 text-sm font-semibold ${
              hasPeriod ? 'bg-primary text-primary-ink' : 'text-text'
            }`}
          >
            <CalendarDays size={15} strokeWidth={2} />
            {hasPeriod ? formatPeriodLabel(filter.from, filter.to) : 'Período'}
          </button>
          {hasPeriod && (
            <button
              type="button"
              aria-label="Limpar período"
              onClick={() => {
                setIsPeriodOpen(false)
                onChange({ from: '', to: '' })
              }}
              className="flex h-8 w-8 items-center justify-center rounded-full text-text"
            >
              <X size={15} strokeWidth={2} />
            </button>
          )}
        </div>
      </div>

      {isPeriodOpen && (
        <PeriodCalendar
          month={month}
          today={today}
          range={{ from: filter.from, to: filter.to }}
          onChange={(range) => onChange(range)}
        />
      )}
    </section>
  )
}
