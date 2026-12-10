import { shiftMonthKey } from '../../common/date/timezone'
import { formatBrl } from '../invoice/invoice.mapper'

function monthIndex(monthKeyValue: string): number {
  const [year, month] = monthKeyValue.split('-').map(Number)
  return year! * 12 + month! - 1
}

// Parcela n de N que cai no mês, ou null se a compra não aparece nele (03-regras-negocio § Não é meu).
export function installmentNumberIn(firstMonth: string, installmentTotal: number, month: string): number | null {
  const number = monthIndex(month) - monthIndex(firstMonth) + 1
  return number >= 1 && number <= installmentTotal ? number : null
}

export function firstMonthFor(month: string, installmentNumber: number): string {
  return shiftMonthKey(month, -(installmentNumber - 1))
}

export function earliestFirstMonthFor(month: string, maxInstallments: number): string {
  return shiftMonthKey(month, -(maxInstallments - 1))
}

export interface ChargeListFilter {
  accountId?: string
  personId?: string
  q?: string
}

interface FilterableCharge {
  accountId: string
  accountName: string
  description: string
  amountCents: number
  splits: { personId: string; personName: string; isSelf: boolean; amountCents: number }[]
}

export function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/r\$|\.|\s/g, '')
}

function searchableText(charge: FilterableCharge): string {
  return normalizeSearch(
    [
      charge.description,
      charge.accountName,
      ...charge.splits.map((split) => split.personName),
      ...[charge.amountCents, ...charge.splits.map((split) => split.amountCents)].map(formatBrl),
    ].join('|'),
  )
}

// Busca e filtros (03-regras-negocio § Busca e filtros na lista do mês).
export function filterCharges<T extends FilterableCharge>(
  charges: T[],
  filter: ChargeListFilter,
): { charges: T[]; totalCents: number } {
  const query = normalizeSearch(filter.q ?? '')
  const matching = charges.filter(
    (charge) =>
      (!filter.accountId || charge.accountId === filter.accountId) &&
      (!filter.personId || charge.splits.some((split) => split.personId === filter.personId)) &&
      (!query || searchableText(charge).includes(query)),
  )
  const totalCents = matching
    .flatMap((charge) => charge.splits)
    .filter((split) => !split.isSelf && (!filter.personId || split.personId === filter.personId))
    .reduce((sum, split) => sum + split.amountCents, 0)
  return { charges: matching, totalCents }
}
