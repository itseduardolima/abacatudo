import type { Account, Invoice } from '@prisma/client'
import { NotFoundError } from '../../common/errors/domain.error'
import type { AccountRepository } from '../account/account.repository'
import type { ChargeService } from '../charge/charge.service'
import type { InvoiceRepository } from './invoice.repository'
import { InvoiceService } from './invoice.service'

function account(id: string, overrides: Partial<Account> = {}): Account {
  return {
    id,
    userId: 'user-1',
    name: id === 'acc-nu' ? 'Nubank' : 'BB',
    bankLogo: null,
    archivedAt: null,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  }
}

function invoiceRow(accountId: string, totalCents: number, paidCents = 0): Invoice {
  return {
    id: `inv-${accountId}`,
    userId: 'user-1',
    accountId,
    month: '2026-12',
    totalCents,
    paidCents,
    createdAt: new Date('2026-12-01T00:00:00.000Z'),
    updatedAt: new Date('2026-12-01T00:00:00.000Z'),
  }
}

function setup() {
  const repo = {
    findForMonth: jest.fn().mockResolvedValue([]),
    upsert: jest.fn(),
  } as unknown as jest.Mocked<InvoiceRepository>
  const accounts = {
    findMany: jest.fn().mockResolvedValue([account('acc-nu'), account('acc-bb')]),
    findById: jest.fn().mockResolvedValue(account('acc-nu')),
  } as unknown as jest.Mocked<AccountRepository>
  const charges = { findInMonth: jest.fn().mockResolvedValue([]) } as unknown as jest.Mocked<ChargeService>
  return { repo, accounts, charges, service: new InvoiceService(repo, accounts, charges) }
}

describe('InvoiceService.getMonth', () => {
  it('um cartão sem fatura digitada vale zero; soma as faturas e subtrai o que não é meu', async () => {
    const { repo, charges, service } = setup()
    repo.findForMonth.mockResolvedValue([invoiceRow('acc-nu', 100000)])
    charges.findInMonth.mockResolvedValue([
      {
        installmentNumber: 1,
        charge: {
          id: 'ch-1',
          userId: 'user-1',
          accountId: 'acc-nu',
          account: { name: 'Nubank', bankLogo: null },
          description: 'Mercado',
          amountCents: 30000,
          installmentTotal: 1,
          firstMonth: '2026-12',
          createdAt: new Date(),
          updatedAt: new Date(),
          splits: [{ personId: 'p-ana', amountCents: 30000, person: { name: 'Ana', isSelf: false } }],
        },
      },
    ])

    const result = await service.getMonth('user-1', '2026-12')

    expect(repo.findForMonth).toHaveBeenCalledWith('user-1', '2026-12')
    expect(charges.findInMonth).toHaveBeenCalledWith('user-1', '2026-12')
    expect(
      result.invoices.map((item) => [item.accountName, item.totalCents, item.notMineCents, item.mineCents]),
    ).toEqual([
      ['Nubank', 100000, 30000, 70000],
      ['BB', 0, 0, 0],
    ])
    expect(result.invoices.reduce((sum, item) => sum + item.mineCents, 0)).toBe(result.mineCents)
    expect(result).toMatchObject({ totalCents: 100000, notMineCents: 30000, mineCents: 70000 })
    expect(result.people).toEqual([{ personId: 'p-ana', personName: 'Ana', amountCents: 30000 }])
  })
})

describe('InvoiceService.getMonth com cartão arquivado', () => {
  it('cartão arquivado continua no mês em que tem fatura digitada e some dos outros', async () => {
    const { repo, accounts, service } = setup()
    accounts.findMany.mockResolvedValue([account('acc-nu'), account('acc-bb', { archivedAt: new Date() })])
    repo.findForMonth.mockResolvedValueOnce([invoiceRow('acc-bb', 5000)])

    const past = await service.getMonth('user-1', '2026-11')
    expect(accounts.findMany).toHaveBeenCalledWith('user-1', true)
    expect(past.invoices.map((item) => [item.accountName, item.archived])).toEqual([
      ['Nubank', false],
      ['BB', true],
    ])
    expect(past.totalCents).toBe(5000)

    const current = await service.getMonth('user-1', '2026-12')
    expect(current.invoices.map((item) => item.accountName)).toEqual(['Nubank'])
  })

  it('cartão arquivado continua no mês em que só tem anotação, para a soma por cartão fechar', async () => {
    const { accounts, charges, service } = setup()
    accounts.findMany.mockResolvedValue([account('acc-nu'), account('acc-bb', { archivedAt: new Date() })])
    charges.findInMonth.mockResolvedValue([
      {
        installmentNumber: 2,
        charge: {
          id: 'ch-1',
          userId: 'user-1',
          accountId: 'acc-bb',
          account: { name: 'BB', bankLogo: null },
          description: 'Fone',
          amountCents: 12000,
          installmentTotal: 3,
          firstMonth: '2026-11',
          createdAt: new Date(),
          updatedAt: new Date(),
          splits: [{ personId: 'p-ana', amountCents: 12000, person: { name: 'Ana', isSelf: false } }],
        },
      },
    ])

    const result = await service.getMonth('user-1', '2026-12')

    expect(result.invoices.map((item) => [item.accountName, item.archived, item.mineCents])).toEqual([
      ['Nubank', false, 0],
      ['BB', true, -12000],
    ])
    expect(result.mineCents).toBe(-12000)
  })
})

describe('InvoiceService.update', () => {
  it('grava só o total quando só ele veio', async () => {
    const { repo, service } = setup()
    repo.upsert.mockResolvedValue(invoiceRow('acc-nu', 12345))

    const result = await service.update('user-1', 'acc-nu', '2026-12', { totalCents: 12345 })

    expect(repo.upsert).toHaveBeenCalledWith('user-1', 'acc-nu', '2026-12', { totalCents: 12345, paidCents: 0 })
    expect(result).toEqual({
      accountId: 'acc-nu',
      accountName: 'Nubank',
      bankLogo: null,
      archived: false,
      totalCents: 12345,
      notMineCents: 0,
      mineCents: 12345,
      paidCents: 0,
      paid: false,
    })
  })

  it('adiantamento grava o valor pago e mantém o total salvo; pago igual ao total é "paga"', async () => {
    const { repo, service } = setup()
    repo.findForMonth.mockResolvedValue([invoiceRow('acc-nu', 200000)])
    repo.upsert.mockResolvedValueOnce(invoiceRow('acc-nu', 200000, 100000))

    const partial = await service.update('user-1', 'acc-nu', '2026-12', { paidCents: 100000 })
    expect(repo.upsert).toHaveBeenLastCalledWith('user-1', 'acc-nu', '2026-12', {
      totalCents: 200000,
      paidCents: 100000,
    })
    expect(partial).toMatchObject({ paidCents: 100000, paid: false })

    repo.upsert.mockResolvedValueOnce(invoiceRow('acc-nu', 200000, 200000))
    const full = await service.update('user-1', 'acc-nu', '2026-12', { paidCents: 200000 })
    expect(full).toMatchObject({ paidCents: 200000, paid: true })
  })

  it('recusa valor pago maior que o total, inclusive ao baixar o total abaixo do já pago', async () => {
    const { repo, service } = setup()
    repo.findForMonth.mockResolvedValue([invoiceRow('acc-nu', 200000, 150000)])

    await expect(service.update('user-1', 'acc-nu', '2026-12', { paidCents: 200001 })).rejects.toMatchObject({
      code: 'PAID_ABOVE_TOTAL',
    })
    await expect(service.update('user-1', 'acc-nu', '2026-12', { totalCents: 100000 })).rejects.toMatchObject({
      code: 'PAID_ABOVE_TOTAL',
    })
    expect(repo.upsert).not.toHaveBeenCalled()
  })

  it('fatura com total zero não conta como paga', async () => {
    const { repo, service } = setup()
    repo.upsert.mockResolvedValue(invoiceRow('acc-nu', 0))
    expect(await service.update('user-1', 'acc-nu', '2026-12', { totalCents: 0 })).toMatchObject({ paid: false })
  })

  it('isolamento: cartão de outro usuário ou arquivado é 404 e nada é gravado', async () => {
    const { repo, accounts, service } = setup()
    accounts.findById.mockResolvedValueOnce(null)

    await expect(service.update('user-2', 'acc-nu', '2026-12', { totalCents: 1 })).rejects.toBeInstanceOf(NotFoundError)
    expect(accounts.findById).toHaveBeenCalledWith('user-2', 'acc-nu')

    accounts.findById.mockResolvedValueOnce(account('acc-nu', { archivedAt: new Date() }))
    await expect(service.update('user-1', 'acc-nu', '2026-12', { totalCents: 1 })).rejects.toBeInstanceOf(NotFoundError)
    expect(repo.upsert).not.toHaveBeenCalled()
  })

  it('mês inválido é recusado', async () => {
    const { service } = setup()

    await expect(service.update('user-1', 'acc-nu', '2026-00', { totalCents: 1 })).rejects.toThrow('Mês inválido')
  })
})
