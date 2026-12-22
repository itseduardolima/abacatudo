import type { Invoice, PersonStatement, PersonTotal } from '@gastos/shared'

export interface MonthCharge {
  accountId: string
  description: string
  installmentNumber: number
  installmentTotal: number
  splits: { personId: string; personName: string; isSelf: boolean; amountCents: number; paid: boolean }[]
}

export interface MonthTotals {
  totalCents: number
  notMineCents: number
  mineCents: number
  unpaidCents: number
  people: PersonTotal[]
}

const ROUND_SUGGESTIONS_CENTS = [5000, 10000, 20000]

export function paymentSuggestions(invoice: Invoice): number[] {
  if (invoice.remainingCents <= 0) return []
  return [
    ...new Set([...ROUND_SUGGESTIONS_CENTS.filter((cents) => cents < invoice.remainingCents), invoice.remainingCents]),
  ]
}

// Fatura = Meu + Não é meu (03-regras-negocio § A conta do mês); falta pagar: § Orçamento mensal.
export function computeMonth(invoices: Invoice[], charges: MonthCharge[]): MonthTotals {
  const totalCents = invoices.reduce((sum, invoice) => sum + invoice.totalCents, 0)
  const pendingByAccount = new Map<string, number>()
  for (const charge of charges) {
    const pending = charge.splits.reduce((sum, split) => sum + (split.isSelf || split.paid ? 0 : split.amountCents), 0)
    pendingByAccount.set(charge.accountId, (pendingByAccount.get(charge.accountId) ?? 0) + pending)
  }
  const unpaidCents = invoices.reduce(
    (sum, invoice) => sum + Math.max(invoice.remainingCents - (pendingByAccount.get(invoice.accountId) ?? 0), 0),
    0,
  )
  const byPerson = new Map<string, PersonTotal>()
  for (const charge of charges) {
    for (const split of charge.splits) {
      if (split.isSelf) continue
      const current = byPerson.get(split.personId) ?? {
        personId: split.personId,
        personName: split.personName,
        amountCents: 0,
      }
      current.amountCents += split.amountCents
      byPerson.set(split.personId, current)
    }
  }
  const people = [...byPerson.values()].sort((a, b) => a.personName.localeCompare(b.personName, 'pt-BR'))
  const notMineCents = people.reduce((sum, item) => sum + item.amountCents, 0)
  return { totalCents, notMineCents, mineCents: totalCents - notMineCents, unpaidCents, people }
}

export function notMineByAccount(charges: MonthCharge[]): Map<string, number> {
  const byAccount = new Map<string, number>()
  for (const charge of charges) {
    const notMine = charge.splits.reduce((sum, split) => sum + (split.isSelf ? 0 : split.amountCents), 0)
    byAccount.set(charge.accountId, (byAccount.get(charge.accountId) ?? 0) + notMine)
  }
  return byAccount
}

export function formatBrl(cents: number): string {
  const sign = cents < 0 ? '-' : ''
  const absolute = Math.abs(cents)
  const reais = Math.trunc(absolute / 100).toLocaleString('pt-BR')
  const centavos = String(absolute % 100).padStart(2, '0')
  return `${sign}R$ ${reais},${centavos}`
}

function monthName(monthKeyValue: string): string {
  return new Intl.DateTimeFormat('pt-BR', { month: 'long', timeZone: 'UTC' }).format(
    new Date(`${monthKeyValue}-15T12:00:00.000Z`),
  )
}

function formatLine(charge: MonthCharge, amountCents: number): string {
  const base = `${charge.description}: ${formatBrl(amountCents)}`
  if (charge.installmentTotal === 1) return base
  const last = charge.installmentNumber === charge.installmentTotal ? ' - última' : ''
  return `${base} (${charge.installmentNumber}/${charge.installmentTotal}${last})`
}

// Mensagem de conta (03-regras-negocio § Mensagem de conta): uma por Person não-self com valor pendente no mês.
export function buildStatements(charges: MonthCharge[], month: string): PersonStatement[] {
  const byPerson = new Map<string, { personName: string; totalCents: number; lines: string[] }>()
  for (const charge of charges) {
    for (const split of charge.splits) {
      if (split.isSelf || split.paid) continue
      const entry = byPerson.get(split.personId) ?? { personName: split.personName, totalCents: 0, lines: [] }
      entry.totalCents += split.amountCents
      entry.lines.push(formatLine(charge, split.amountCents))
      byPerson.set(split.personId, entry)
    }
  }
  return [...byPerson.entries()]
    .filter(([, entry]) => entry.totalCents > 0)
    .map(([personId, entry]) => ({
      personId,
      personName: entry.personName,
      totalCents: entry.totalCents,
      text: [`Sua conta de ${monthName(month)}`, entry.lines.join('\n'), `Total: ${formatBrl(entry.totalCents)}`].join(
        '\n\n',
      ),
    }))
    .sort((a, b) => a.personName.localeCompare(b.personName, 'pt-BR'))
}
