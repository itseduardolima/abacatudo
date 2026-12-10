'use client'

import { monthCalendarWeeks, nextPeriodRange, type PeriodRange } from '@/lib/utils/period-range'

const WEEKDAYS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']

const DAY_LABEL = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', day: 'numeric', month: 'long' })

export function PeriodCalendar({
  month,
  today,
  range,
  onChange,
}: {
  month: string
  today: string
  range: PeriodRange
  onChange: (range: PeriodRange) => void
}) {
  const end = range.to || range.from

  return (
    <div className="rounded-card-lg bg-canvas px-3 pb-3 pt-2 shadow-hair">
      <div className="grid grid-cols-7 text-center text-xs font-medium text-muted">
        {WEEKDAYS.map((weekday, index) => (
          <span key={index} aria-hidden className="py-2">
            {weekday}
          </span>
        ))}
      </div>
      <div role="group" aria-label="Escolha o período" className="flex flex-col gap-1">
        {monthCalendarWeeks(month).map((week, weekIndex) => (
          <div key={weekIndex} className="grid grid-cols-7">
            {week.map((day, dayIndex) => {
              if (!day) return <span key={dayIndex} />
              const isEdge = day === range.from || day === end
              const inRange = range.from !== '' && day >= range.from && day <= end
              const isStart = day === range.from
              const isEnd = day === end
              return (
                <div
                  key={day}
                  className={`flex h-10 items-center justify-center ${
                    inRange && !(isStart && isEnd) ? 'bg-tint' : ''
                  } ${isStart || dayIndex === 0 ? 'rounded-l-full' : ''} ${isEnd || dayIndex === 6 ? 'rounded-r-full' : ''}`}
                >
                  <button
                    type="button"
                    aria-label={DAY_LABEL.format(new Date(`${day}T12:00:00Z`))}
                    aria-pressed={inRange}
                    onClick={() => onChange(nextPeriodRange(range, day))}
                    className={`flex h-10 w-10 items-center justify-center rounded-full text-sm tabular-nums ${
                      isEdge
                        ? 'bg-primary font-bold text-primary-ink'
                        : day === today
                          ? 'font-bold text-ink underline decoration-2 underline-offset-4'
                          : 'text-text'
                    }`}
                  >
                    {Number(day.slice(8))}
                  </button>
                </div>
              )
            })}
          </div>
        ))}
      </div>
      <p className="mt-2 px-1 text-xs text-muted">
        {!range.from
          ? 'Toque no primeiro dia.'
          : range.from === end
            ? 'Toque em outro dia para fechar o período.'
            : 'Toque em um dia para começar de novo.'}
      </p>
    </div>
  )
}
