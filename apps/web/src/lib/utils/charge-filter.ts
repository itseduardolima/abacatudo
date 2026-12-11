export interface ChargeFilter {
  query: string
  accountId: string | null
  personId: string | null
  status: 'pending' | 'received' | null
}

export const EMPTY_CHARGE_FILTER: ChargeFilter = { query: '', accountId: null, personId: null, status: null }

export function isFilterActive(filter: ChargeFilter): boolean {
  return filter.query.trim() !== '' || filter.accountId !== null || filter.personId !== null || filter.status !== null
}

export function chargesQueryString(month: string, filter: ChargeFilter): string {
  const params = new URLSearchParams({ month })
  if (filter.accountId) params.set('accountId', filter.accountId)
  if (filter.personId) params.set('personId', filter.personId)
  if (filter.status) params.set('status', filter.status)
  if (filter.query.trim()) params.set('q', filter.query.trim())
  return params.toString()
}
