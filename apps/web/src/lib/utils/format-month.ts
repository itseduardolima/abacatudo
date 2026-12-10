// Nome do mês por extenso, minúsculo (protótipo 07-inicio: "Meu em setembro") — sempre em
// America/Manaus, nunca no fuso do navegador.
const MONTH_NAME_FORMATTER = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Manaus', month: 'long' })

function parseMonthKey(monthKeyValue: string): { year: number; month: number } {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKeyValue)
  if (!match) throw new Error(`monthKey inválido (esperado AAAA-MM): "${monthKeyValue}"`)
  return { year: Number(match[1]), month: Number(match[2]) }
}

export function formatMonthName(monthKeyValue: string): string {
  const { year, month } = parseMonthKey(monthKeyValue)
  return MONTH_NAME_FORMATTER.format(new Date(Date.UTC(year, month - 1, 15, 12)))
}

// "AAAA-MM" de agora em America/Manaus — nunca `toISOString().slice(0,7)`, que pega o mês em UTC e vira
// errado perto da virada (23h30 em Manaus já pode ser dia seguinte em UTC).
const MONTH_KEY_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Manaus',
  year: 'numeric',
  month: '2-digit',
})

export function currentMonthKey(): string {
  return MONTH_KEY_FORMATTER.format(new Date())
}

// Desloca um "AAAA-MM" por N meses (negativo = passado). Só aritmética de calendário, sem fuso.
export function shiftMonthKey(monthKeyValue: string, delta: number): string {
  const { year, month } = parseMonthKey(monthKeyValue)
  const shifted = new Date(Date.UTC(year, month - 1 + delta, 1))
  return `${shifted.getUTCFullYear()}-${String(shifted.getUTCMonth() + 1).padStart(2, '0')}`
}

const DATE_KEY_FORMATTER = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Manaus',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

export function currentDateKey(): string {
  return DATE_KEY_FORMATTER.format(new Date())
}

export function monthDateRange(monthKeyValue: string): { first: string; last: string } {
  const { year, month } = parseMonthKey(monthKeyValue)
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate()
  return { first: `${monthKeyValue}-01`, last: `${monthKeyValue}-${String(lastDay).padStart(2, '0')}` }
}

const SHORT_MONTH_FORMATTER = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', month: 'short' })

function shortDayMonth(dateKey: string): { day: number; month: string } {
  const date = new Date(`${dateKey}T12:00:00Z`)
  return { day: date.getUTCDate(), month: SHORT_MONTH_FORMATTER.format(date).replace('.', '') }
}

export function formatPeriodLabel(from: string, to: string): string {
  const start = from ? shortDayMonth(from) : null
  const end = to ? shortDayMonth(to) : null
  if (start && end && from === to) return `${start.day} ${start.month}`
  if (start && end) return `${start.day}–${end.day} ${end.month}`
  if (start) return `De ${start.day} ${start.month}`
  return end ? `Até ${end.day} ${end.month}` : ''
}

const LONG_DATE_FORMATTER = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'UTC',
  weekday: 'short',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

export function formatLongDate(dateKey: string): string {
  return LONG_DATE_FORMATTER.format(new Date(`${dateKey}T12:00:00Z`)).replace('.', '')
}

const MONTH_YEAR_FORMATTER = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', month: 'long', year: 'numeric' })

export function formatMonthYear(monthKeyValue: string): string {
  const label = MONTH_YEAR_FORMATTER.format(new Date(`${monthKeyValue}-15T12:00:00Z`))
  return label.charAt(0).toUpperCase() + label.slice(1)
}

const DAY_SHORT_MONTH_FORMATTER = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', day: 'numeric', month: 'short' })

export function dayAndShortMonth(dateKey: string): { day: string; month: string } {
  const parts = DAY_SHORT_MONTH_FORMATTER.formatToParts(new Date(`${dateKey}T12:00:00Z`))
  return {
    day: parts.find((part) => part.type === 'day')?.value ?? '',
    month: (parts.find((part) => part.type === 'month')?.value ?? '').replace('.', ''),
  }
}
