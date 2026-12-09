import { shiftMonthKey } from '../../common/date/timezone'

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
