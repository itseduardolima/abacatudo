'use client'

import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { formatLongDate, formatMonthYear, shiftMonthKey } from '@/lib/utils/format-month'
import { monthCalendarWeeks } from '@/lib/utils/period-range'

const WEEKDAYS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']

const DAY_LABEL = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' })

export function DateField({
  label,
  value,
  today,
  onChange,
  error,
}: {
  label: string
  value: string
  today: string
  onChange: (date: string) => void
  error?: string
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [shownMonth, setShownMonth] = useState(value.slice(0, 7))

  return (
    <div>
      <p className="mb-1.5 text-sm font-medium text-text">{label}</p>
      <button
        type="button"
        aria-expanded={isOpen}
        aria-label={`${label}: ${formatLongDate(value)}`}
        onClick={() => {
          setShownMonth(value.slice(0, 7))
          setIsOpen((open) => !open)
        }}
        className={`flex min-h-control w-full items-center gap-2.5 rounded-card border bg-canvas px-4 text-left text-base text-ink ${
          error ? 'border-2 border-danger' : isOpen ? 'border-border-strong' : 'border-border'
        }`}
      >
        <CalendarDays size={18} strokeWidth={1.8} className="flex-shrink-0 text-muted" />
        <span className="font-medium">{formatLongDate(value)}</span>
      </button>
      {error && <p className="mt-1.5 text-xs font-medium text-danger">{error}</p>}

      {isOpen && (
        <div className="mt-2 rounded-card bg-canvas px-3 pb-3 pt-2 shadow-hair">
          <div className="flex items-center justify-between">
            <button
              type="button"
              aria-label="Mês anterior"
              onClick={() => setShownMonth((month) => shiftMonthKey(month, -1))}
              className="flex h-9 w-9 items-center justify-center rounded-full text-text"
            >
              <ChevronLeft size={18} strokeWidth={2} />
            </button>
            <p className="text-sm font-semibold text-ink">{formatMonthYear(shownMonth)}</p>
            <button
              type="button"
              aria-label="Próximo mês"
              onClick={() => setShownMonth((month) => shiftMonthKey(month, 1))}
              className="flex h-9 w-9 items-center justify-center rounded-full text-text"
            >
              <ChevronRight size={18} strokeWidth={2} />
            </button>
          </div>
          <div className="grid grid-cols-7 text-center text-xs font-medium text-muted">
            {WEEKDAYS.map((weekday, index) => (
              <span key={index} aria-hidden className="py-2">
                {weekday}
              </span>
            ))}
          </div>
          <div role="group" aria-label="Escolha a data" className="flex flex-col gap-1">
            {monthCalendarWeeks(shownMonth).map((week, weekIndex) => (
              <div key={weekIndex} className="grid grid-cols-7 justify-items-center">
                {week.map((day, dayIndex) =>
                  day ? (
                    <button
                      key={day}
                      type="button"
                      aria-label={DAY_LABEL.format(new Date(`${day}T12:00:00Z`))}
                      aria-pressed={day === value}
                      onClick={() => {
                        onChange(day)
                        setIsOpen(false)
                      }}
                      className={`flex h-10 w-10 items-center justify-center rounded-full text-sm tabular-nums ${
                        day === value
                          ? 'bg-primary font-bold text-primary-ink'
                          : day === today
                            ? 'font-bold text-ink underline decoration-2 underline-offset-4'
                            : 'text-text'
                      }`}
                    >
                      {Number(day.slice(8))}
                    </button>
                  ) : (
                    <span key={dayIndex} />
                  ),
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
