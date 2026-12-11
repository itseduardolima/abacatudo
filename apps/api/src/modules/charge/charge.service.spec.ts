import type { Account, Person } from '@prisma/client'
import type { AccountRepository } from '../account/account.repository'
import { DomainError, NotFoundError } from '../../common/errors/domain.error'
import type { PersonRepository } from '../person/person.repository'
import type { ChargeRepository, ChargeWithSplits } from './charge.repository'
import { ChargeService } from './charge.service'

const SELF = 'p-self'
const ANA = 'p-ana'
const BIA = 'p-bia'
const NUBANK = 'acc-nubank'
const BB = 'acc-bb'

function account(id: string, overrides: Partial<Account> = {}): Account {
  return {
    id,
    userId: 'user-1',
    name: id === NUBANK ? 'Nubank' : 'BB',
    bankLogo: id === NUBANK ? 'nubank' : 'banco-do-brasil',
    archivedAt: null,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  }
}

function person(id: string, overrides: Partial<Person> = {}): Person {
  return {
    id,
    userId: 'user-1',
    name: id === SELF ? 'Eu' : id === ANA ? 'Ana' : 'Bia',
    isSelf: id === SELF,
    archivedAt: null,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  }
}

function charge(overrides: Partial<ChargeWithSplits> = {}): ChargeWithSplits {
  return {
    id: 'ch-1',
    userId: 'user-1',
    accountId: NUBANK,
    account: { name: 'Nubank', bankLogo: 'nubank' },
    description: 'Tênis',
    amountCents: 10000,
    installmentTotal: 10,
    firstMonth: '2026-10',
    createdAt: new Date('2026-10-01T00:00:00.000Z'),
    updatedAt: new Date('2026-10-01T00:00:00.000Z'),
    splits: [
      { personId: ANA, amountCents: 10000, person: { name: 'Ana', isSelf: false }, id: 'split-ana', payments: [] },
    ],
    ...overrides,
  }
}

function setup(
  people: Person[] = [person(SELF), person(ANA), person(BIA)],
  accounts: Account[] = [account(NUBANK), account(BB)],
) {
  const repo = {
    findStartedBetween: jest.fn().mockResolvedValue([]),
    findById: jest.fn().mockResolvedValue(charge()),
    create: jest.fn().mockResolvedValue({ id: 'ch-1' }),
    replace: jest.fn().mockResolvedValue(true),
    delete: jest.fn().mockResolvedValue({ count: 1 }),
  } as unknown as jest.Mocked<ChargeRepository>
  const peopleRepo = {
    findActiveByIds: jest.fn((_userId: string, ids: string[]) =>
      Promise.resolve(people.filter((item) => ids.includes(item.id))),
    ),
  } as unknown as jest.Mocked<PersonRepository>
  const accountsRepo = {
    findById: jest.fn((_userId: string, id: string) =>
      Promise.resolve(accounts.find((item) => item.id === id) ?? null),
    ),
  } as unknown as jest.Mocked<AccountRepository>
  return { repo, peopleRepo, accountsRepo, service: new ChargeService(repo, peopleRepo, accountsRepo) }
}

const base = {
  accountId: NUBANK,
  description: 'Tênis',
  amountCents: 10000,
  installmentTotal: 10,
  installmentNumber: 3,
  month: '2026-12',
  personIds: [ANA],
}

describe('ChargeService.create', () => {
  it('uma pessoa: a parcela inteira é dela e firstMonth volta pela parcela atual', async () => {
    const { repo, service } = setup()

    const result = await service.create('user-1', base)

    expect(repo.create).toHaveBeenCalledWith(
      'user-1',
      { accountId: NUBANK, description: 'Tênis', amountCents: 10000, installmentTotal: 10, firstMonth: '2026-10' },
      [{ personId: ANA, amountCents: 10000 }],
    )
    expect(result.installmentNumber).toBe(3)
  })

  it('várias pessoas sem valores: divide igual, resto de centavos nos primeiros', async () => {
    const { repo, service } = setup()

    await service.create('user-1', { ...base, amountCents: 10001, personIds: [SELF, ANA, BIA] })

    expect(repo.create.mock.calls[0]![2]).toEqual([
      { personId: SELF, amountCents: 3334 },
      { personId: ANA, amountCents: 3334 },
      { personId: BIA, amountCents: 3333 },
    ])
  })

  it('valores digitados: precisa fechar no valor da parcela', async () => {
    const { repo, service } = setup()
    const splits = [
      { personId: SELF, amountCents: 4000 },
      { personId: ANA, amountCents: 5000 },
    ]

    await expect(service.create('user-1', { ...base, personIds: [SELF, ANA], splits })).rejects.toMatchObject({
      code: 'SPLIT_SUM_MISMATCH',
      statusCode: 422,
    })
    expect(repo.create).not.toHaveBeenCalled()

    splits[1]!.amountCents = 6000
    await service.create('user-1', { ...base, personIds: [SELF, ANA], splits })
    expect(repo.create.mock.calls[0]![2]).toEqual(splits)
  })

  it('valores digitados precisam ser das mesmas pessoas escolhidas', async () => {
    const { service } = setup()

    await expect(
      service.create('user-1', { ...base, personIds: [ANA, BIA], splits: [{ personId: ANA, amountCents: 10000 }] }),
    ).rejects.toMatchObject({ code: 'SPLIT_PEOPLE_MISMATCH' })
  })

  it('só "Eu" é recusado: o que é só meu já está na fatura', async () => {
    const { repo, service } = setup()

    await expect(service.create('user-1', { ...base, personIds: [SELF] })).rejects.toMatchObject({
      code: 'CHARGE_NEEDS_OTHER_PERSON',
    })
    expect(repo.create).not.toHaveBeenCalled()
  })

  it('parcela atual maior que o total é recusada', async () => {
    const { service } = setup()

    await expect(service.create('user-1', { ...base, installmentNumber: 11 })).rejects.toBeInstanceOf(DomainError)
  })

  it('isolamento: pessoa de outro usuário ou arquivada não é encontrada', async () => {
    const { repo, peopleRepo, service } = setup([person(SELF)])

    await expect(service.create('user-2', base)).rejects.toBeInstanceOf(NotFoundError)
    expect(peopleRepo.findActiveByIds).toHaveBeenCalledWith('user-2', [ANA])
    expect(repo.create).not.toHaveBeenCalled()
  })
})

describe('ChargeService.list', () => {
  it('só devolve as compras que têm parcela no mês, com o número da parcela', async () => {
    const { repo, service } = setup()
    repo.findStartedBetween.mockResolvedValue([
      charge(),
      charge({ id: 'ch-2', installmentTotal: 1, firstMonth: '2026-11' }),
    ])

    const result = await service.list('user-1', { month: '2026-12' })

    expect(repo.findStartedBetween).toHaveBeenCalledWith('user-1', '2023-01', '2026-12')
    expect(result.charges.map((item) => [item.id, item.installmentNumber])).toEqual([['ch-1', 3]])
    expect(result.charges[0]!.splits).toEqual([
      { personId: ANA, personName: 'Ana', isSelf: false, amountCents: 10000, paid: false },
    ])
  })
})

describe('ChargeService: editar e apagar', () => {
  it('isolamento: anotação de outro usuário é 404 e nada é gravado', async () => {
    const { repo, service } = setup()
    repo.findById.mockResolvedValue(null)
    repo.delete.mockResolvedValue({ count: 0 })

    await expect(service.update('user-2', 'ch-1', base)).rejects.toBeInstanceOf(NotFoundError)
    await expect(service.delete('user-2', 'ch-1')).rejects.toBeInstanceOf(NotFoundError)
    expect(repo.findById).toHaveBeenCalledWith('user-2', 'ch-1')
    expect(repo.replace).not.toHaveBeenCalled()
    expect(repo.delete).toHaveBeenCalledWith('user-2', 'ch-1')
  })

  it('editar mantém pessoa arquivada que já estava na anotação', async () => {
    const { repo, service } = setup([person(SELF)])

    await service.update('user-1', 'ch-1', { ...base, description: 'Tênis novo' })

    expect(repo.replace).toHaveBeenCalledWith(
      'user-1',
      'ch-1',
      { accountId: NUBANK, description: 'Tênis novo', amountCents: 10000, installmentTotal: 10, firstMonth: '2026-10' },
      [{ personId: ANA, amountCents: 10000 }],
    )
  })

  it('editar não aceita pessoa arquivada que não estava na anotação', async () => {
    const { repo, service } = setup([person(SELF), person(ANA)])

    await expect(service.update('user-1', 'ch-1', { ...base, personIds: [ANA, BIA] })).rejects.toBeInstanceOf(
      NotFoundError,
    )
    expect(repo.replace).not.toHaveBeenCalled()
  })
})

describe('ChargeService: cartão', () => {
  it('cartão de outro usuário é 404 e nada é gravado', async () => {
    const { repo, accountsRepo, service } = setup(undefined, [])

    await expect(service.create('user-1', base)).rejects.toMatchObject({ code: 'ACCOUNT_NOT_FOUND' })
    expect(accountsRepo.findById).toHaveBeenCalledWith('user-1', NUBANK)
    expect(repo.create).not.toHaveBeenCalled()
  })

  it('anotação nova não aceita cartão arquivado', async () => {
    const { repo, service } = setup(undefined, [account(NUBANK, { archivedAt: new Date() })])

    await expect(service.create('user-1', base)).rejects.toBeInstanceOf(NotFoundError)
    expect(repo.create).not.toHaveBeenCalled()
  })

  it('editar mantém o cartão arquivado que já era da anotação', async () => {
    const { repo, service } = setup(undefined, [account(NUBANK, { archivedAt: new Date() }), account(BB)])

    await service.update('user-1', 'ch-1', base)

    expect(repo.replace).toHaveBeenCalledWith('user-1', 'ch-1', expect.objectContaining({ accountId: NUBANK }), [
      { personId: ANA, amountCents: 10000 },
    ])
  })

  it('editar não troca para outro cartão arquivado', async () => {
    const { repo, service } = setup(undefined, [account(NUBANK), account(BB, { archivedAt: new Date() })])

    await expect(service.update('user-1', 'ch-1', { ...base, accountId: BB })).rejects.toBeInstanceOf(NotFoundError)
    expect(repo.replace).not.toHaveBeenCalled()
  })

  it('a resposta traz o cartão da anotação', async () => {
    const { service } = setup()

    const result = await service.create('user-1', base)

    expect(result).toMatchObject({ accountId: NUBANK, accountName: 'Nubank', bankLogo: 'nubank' })
  })
})
