import { Injectable } from '@nestjs/common'
import {
  MAX_INSTALLMENTS,
  type Charge,
  type ChargeInput,
  type ChargesQuery,
  type ChargesResponse,
} from '@gastos/shared'
import { resolveMonthKey } from '../../common/date/timezone'
import { DomainError, NotFoundError } from '../../common/errors/domain.error'
import { AccountRepository } from '../account/account.repository'
import { PersonRepository } from '../person/person.repository'
import { splitEqually } from '../split/split-equally'
import { earliestFirstMonthFor, filterCharges, firstMonthFor, installmentNumberIn, isSplitPaid } from './charge.mapper'
import { ChargeRepository, type ChargeData, type ChargeWithSplits } from './charge.repository'

const NOT_FOUND = () => new NotFoundError('CHARGE_NOT_FOUND', 'Anotação não encontrada.')

export interface ChargeInMonth {
  charge: ChargeWithSplits
  installmentNumber: number
}

@Injectable()
export class ChargeService {
  constructor(
    private readonly repo: ChargeRepository,
    private readonly people: PersonRepository,
    private readonly accounts: AccountRepository,
  ) {}

  async list(userId: string, query: ChargesQuery = {}): Promise<ChargesResponse> {
    const key = resolveMonthKey(query.month)
    const items = await this.findInMonth(userId, key)
    return { month: key, ...filterCharges(items.map(toDto), query) }
  }

  async findInMonth(userId: string, month: string): Promise<ChargeInMonth[]> {
    const rows = await this.repo.findStartedBetween(userId, earliestFirstMonthFor(month, MAX_INSTALLMENTS), month)
    return rows.flatMap((charge) => {
      const installmentNumber = installmentNumberIn(charge.firstMonth, charge.installmentTotal, month)
      return installmentNumber === null ? [] : [{ charge, installmentNumber }]
    })
  }

  async findInstallment(userId: string, id: string, month: string): Promise<ChargeInMonth | null> {
    const charge = await this.repo.findById(userId, id)
    if (!charge) throw NOT_FOUND()
    const installmentNumber = installmentNumberIn(charge.firstMonth, charge.installmentTotal, month)
    return installmentNumber === null ? null : { charge, installmentNumber }
  }

  async create(userId: string, input: ChargeInput): Promise<Charge> {
    const { data, splits } = await this.prepare(userId, input)
    const { id } = await this.repo.create(userId, data, splits)
    return this.getInMonth(userId, id, input.month)
  }

  async update(userId: string, id: string, input: ChargeInput): Promise<Charge> {
    const existing = await this.repo.findById(userId, id)
    if (!existing) throw NOT_FOUND()
    const { data, splits } = await this.prepare(
      userId,
      input,
      existing.splits.map((split) => split.personId),
      existing.accountId,
    )
    const replaced = await this.repo.replace(userId, id, data, splits)
    if (!replaced) throw NOT_FOUND()
    return this.getInMonth(userId, id, input.month)
  }

  async delete(userId: string, id: string): Promise<void> {
    const result = await this.repo.delete(userId, id)
    if (result.count === 0) throw NOT_FOUND()
  }

  async getInMonth(userId: string, id: string, month: string): Promise<Charge> {
    const charge = await this.repo.findById(userId, id)
    if (!charge) throw NOT_FOUND()
    const installmentNumber = installmentNumberIn(charge.firstMonth, charge.installmentTotal, month) ?? 1
    return toDto({ charge, installmentNumber })
  }

  private async prepare(
    userId: string,
    input: ChargeInput,
    alreadyInCharge: string[] = [],
    currentAccountId?: string,
  ): Promise<{ data: ChargeData; splits: { personId: string; amountCents: number }[] }> {
    if (input.installmentNumber > input.installmentTotal) {
      throw new DomainError('INSTALLMENT_OUT_OF_RANGE', 'A parcela atual não pode passar do número de parcelas.', 422)
    }
    const account = await this.accounts.findById(userId, input.accountId)
    if (!account || (account.archivedAt && account.id !== currentAccountId)) {
      throw new NotFoundError('ACCOUNT_NOT_FOUND', 'Cartão não encontrado.')
    }
    const personIds = [...new Set(input.personIds)]
    const people = await this.people.findActiveByIds(userId, personIds)
    const activeIds = new Set(people.map((person) => person.id))
    const keptArchived = personIds.filter((personId) => !activeIds.has(personId))
    if (keptArchived.some((personId) => !alreadyInCharge.includes(personId))) {
      throw new NotFoundError('PERSON_NOT_FOUND', 'Pessoa não encontrada.')
    }
    if (keptArchived.length === 0 && people.every((person) => person.isSelf)) {
      throw new DomainError('CHARGE_NEEDS_OTHER_PERSON', 'Escolha pelo menos uma pessoa além de você.', 422)
    }

    return {
      data: {
        accountId: account.id,
        description: input.description,
        amountCents: input.amountCents,
        installmentTotal: input.installmentTotal,
        firstMonth: firstMonthFor(input.month, input.installmentNumber),
      },
      splits: input.splits
        ? checkedSplits(input.splits, personIds, input.amountCents)
        : splitEqually(input.amountCents, personIds),
    }
  }
}

function checkedSplits(
  splits: { personId: string; amountCents: number }[],
  personIds: string[],
  amountCents: number,
): { personId: string; amountCents: number }[] {
  const splitPeople = new Set(splits.map((split) => split.personId))
  if (
    splitPeople.size !== splits.length ||
    splitPeople.size !== personIds.length ||
    personIds.some((id) => !splitPeople.has(id))
  ) {
    throw new DomainError('SPLIT_PEOPLE_MISMATCH', 'Informe um valor para cada pessoa escolhida.', 422)
  }
  const sum = splits.reduce((total, split) => total + split.amountCents, 0)
  if (sum !== amountCents) {
    throw new DomainError('SPLIT_SUM_MISMATCH', 'A soma da divisão precisa ser igual ao valor da parcela.', 422, {
      expectedCents: amountCents,
      actualCents: sum,
    })
  }
  return splits
}

function toDto({ charge, installmentNumber }: ChargeInMonth): Charge {
  return {
    id: charge.id,
    accountId: charge.accountId,
    accountName: charge.account.name,
    bankLogo: charge.account.bankLogo as Charge['bankLogo'],
    description: charge.description,
    amountCents: charge.amountCents,
    installmentNumber,
    installmentTotal: charge.installmentTotal,
    splits: charge.splits.map((split) => ({
      personId: split.personId,
      personName: split.person.name,
      isSelf: split.person.isSelf,
      amountCents: split.amountCents,
      paid: isSplitPaid(split, installmentNumber),
    })),
  }
}
