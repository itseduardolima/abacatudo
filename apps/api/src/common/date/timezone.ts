import { DomainError } from '../errors/domain.error'

// "Mês" e "dia" do produto são sempre calculados em America/Manaus, nunca em UTC (03-regras-negocio).
export const PRODUCT_TIME_ZONE = 'America/Manaus'

const PARTS_FORMATTER = new Intl.DateTimeFormat('en-US', {
  timeZone: PRODUCT_TIME_ZONE,
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
})

function zonedParts(date: Date): {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  second: number
} {
  const parts = PARTS_FORMATTER.formatToParts(date)
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  return {
    year: get('year'),
    month: get('month'),
    day: get('day'),
    hour: get('hour'),
    minute: get('minute'),
    second: get('second'),
  }
}

const pad = (n: number) => String(n).padStart(2, '0')

export function monthKey(date: Date): string {
  const { year, month } = zonedParts(date)
  return `${year}-${pad(month)}`
}

export function dateKey(date: Date): string {
  const { year, month, day } = zonedParts(date)
  return `${year}-${pad(month)}-${pad(day)}`
}

// Dia do mês (1-31) em America/Manaus — usado pelo cálculo de ritmo (7.4) pra saber quantos dias do mês
// já passaram de verdade, nunca no fuso do servidor.
export function dayOfMonth(date: Date): number {
  return zonedParts(date).day
}

const MONTH_KEY_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/

export function resolveMonthKey(month?: string): string {
  const key = month ?? monthKey(new Date())
  if (!MONTH_KEY_PATTERN.test(key)) {
    throw new DomainError('INVALID_MONTH', 'Mês inválido (esperado AAAA-MM).', 400)
  }
  return key
}

export function shiftMonthKey(monthKeyValue: string, delta: number): string {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(monthKeyValue)
  if (!match) throw new Error(`monthKey inválido (esperado AAAA-MM): "${monthKeyValue}"`)
  const year = Number(match[1])
  const month = Number(match[2])
  const total = year * 12 + (month - 1) + delta
  const newYear = Math.floor(total / 12)
  const newMonth = (total % 12) + 1
  return `${newYear}-${pad(newMonth)}`
}
