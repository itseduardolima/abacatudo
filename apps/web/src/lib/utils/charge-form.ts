import type { BankLogo, Charge, chargeInputSchema } from '@gastos/shared'
import type { z } from 'zod'
import { maskMoneyInput, parseMoneyInput } from './format-money'

export type ChargeRequest = z.input<typeof chargeInputSchema>

export interface CardOption {
  id: string
  name: string
  bankLogo: BankLogo | null
}

export interface ChargeFormValues {
  accountId: string
  description: string
  amount: string
  installmentTotal: string
  installmentNumber: string
  personIds: string[]
  mode: 'equal' | 'custom'
  customAmounts: Record<string, string>
}

export const EMPTY_CHARGE_FORM: ChargeFormValues = {
  accountId: '',
  description: '',
  amount: '',
  installmentTotal: '1',
  installmentNumber: '1',
  personIds: [],
  mode: 'equal',
  customAmounts: {},
}

function toCents(value: string): number {
  return value ? parseMoneyInput(value) : 0
}

function toCount(value: string): number | undefined {
  return value ? Number(value) : undefined
}

export function chargeFormToInput(form: ChargeFormValues, month: string): ChargeRequest {
  const custom = form.mode === 'custom' && form.personIds.length > 1
  return {
    accountId: form.accountId,
    description: form.description,
    amountCents: toCents(form.amount),
    installmentTotal: toCount(form.installmentTotal),
    installmentNumber: Number(form.installmentTotal) > 1 ? toCount(form.installmentNumber) : 1,
    month,
    personIds: form.personIds,
    ...(custom
      ? {
          splits: form.personIds.map((personId) => ({
            personId,
            amountCents: toCents(form.customAmounts[personId] ?? ''),
          })),
        }
      : {}),
  }
}

export function chargeToForm(charge: Charge): ChargeFormValues {
  const amounts = charge.splits.map((split) => split.amountCents)
  const isEqual = Math.max(...amounts) - Math.min(...amounts) <= 1
  return {
    accountId: charge.accountId,
    description: charge.description,
    amount: maskMoneyInput(String(charge.amountCents)),
    installmentTotal: String(charge.installmentTotal),
    installmentNumber: String(charge.installmentNumber),
    personIds: charge.splits.map((split) => split.personId),
    mode: isEqual ? 'equal' : 'custom',
    customAmounts: Object.fromEntries(
      charge.splits.map((split) => [split.personId, maskMoneyInput(String(split.amountCents))]),
    ),
  }
}
