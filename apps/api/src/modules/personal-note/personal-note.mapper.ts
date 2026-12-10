import { shiftMonthKey } from '../../common/date/timezone'

export function shiftDateKey(dateKey: string, months: number): string {
  const day = Number(dateKey.slice(8, 10))
  const month = shiftMonthKey(dateKey.slice(0, 7), months)
  const lastDay = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).getUTCDate()
  return `${month}-${String(Math.min(day, lastDay)).padStart(2, '0')}`
}
