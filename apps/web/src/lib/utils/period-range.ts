export interface PeriodRange {
  from: string
  to: string
}

export function monthCalendarWeeks(monthKey: string): (string | null)[][] {
  const [year, month] = monthKey.split('-').map(Number) as [number, number]
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay()
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const cells: (string | null)[] = Array.from({ length: firstWeekday }, () => null)
  for (let day = 1; day <= daysInMonth; day += 1) cells.push(`${monthKey}-${String(day).padStart(2, '0')}`)
  while (cells.length % 7 !== 0) cells.push(null)
  return Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7))
}

// Primeiro toque marca um dia; o segundo fecha o intervalo (em qualquer ordem); o terceiro recomeça.
export function nextPeriodRange(range: PeriodRange, day: string): PeriodRange {
  const { from, to } = range
  if (!from || (from && to && from !== to)) return { from: day, to: day }
  return day < from ? { from: day, to: from } : { from, to: day }
}
