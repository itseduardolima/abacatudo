import type { Account } from '@prisma/client'
import { NotFoundError } from '../../common/errors/domain.error'
import type { AccountRepository } from '../account/account.repository'
import type { ChargeService } from '../charge/charge.service'
import type { InvoiceRepository, InvoiceWithPaymentDetails } from './invoice.repository'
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

function invoiceRow(accountId: string, totalCents: number, payments: number[] = []): InvoiceWithPaymentDetails {
  return {
    id: `inv-${accountId}`,
    userId: 'user-1',
    accountId,
    month: '2026-12',
    totalCents,
    createdAt: new Date('2026-12-01T00:00:00.000Z'),
    updatedAt: new Date('2026-12-01T00:00:00.000Z'),
    payments: payments.map((amountCents, index) => ({
      id: `pay-${index + 1}`,
      invoiceId: `inv-${accountId}`,
      userId: 'user-1',
      date: new Date(`2026-12-${String(10 - index).padStart(2, '0')}T00:00:00Z`),
      amountCents,
      splitId: null,
      installmentNumber: null,
      split: null,
      createdAt: new Date('2026-12-10T12:00:00.000Z'),
    })),
  }
}

function setup() {
  const repo = {
    findForMonth: jest.fn().mockResolvedValue([]),
    findOne: jest.fn().mockResolvedValue(null),
    upsertTotal: jest.fn(),
    addPayment: jest.fn(),
    findPayment: jest.fn().mockResolvedValue(null),
    deletePayment: jest.fn(),
    deleteChargePayment: jest.fn(),
  } as unknown as jest.Mocked<InvoiceRepository>
  const accounts = {
    findMany: jest.fn().mockResolvedValue([account('acc-nu'), account('acc-bb')]),
    findById: jest.fn().mockResolvedValue(account('acc-nu')),
  } as unknown as jest.Mocked<AccountRepository>
  const charges = {
    findInMonth: jest.fn().mockResolvedValue([]),
    findInstallment: jest.fn(),
    getInMonth: jest.fn().mockResolvedValue({ id: 'ch-1' }),
  } as unknown as jest.Mocked<ChargeService>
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
          splits: [
            {
              personId: 'p-ana',
              amountCents: 30000,
              person: { name: 'Ana', isSelf: false },
              id: 'split-ana',
              payments: [],
            },
          ],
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
          splits: [
            {
              personId: 'p-ana',
              amountCents: 12000,
              person: { name: 'Ana', isSelf: false },
              id: 'split-ana',
              payments: [],
            },
          ],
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
  it('grava o valor do banco sem pagamentos como total e devolve o que falta', async () => {
    const { repo, service } = setup()
    repo.upsertTotal.mockResolvedValue(invoiceRow('acc-nu', 12345))

    const result = await service.update('user-1', 'acc-nu', '2026-12', { remainingCents: 12345 })

    expect(repo.upsertTotal).toHaveBeenCalledWith('user-1', 'acc-nu', '2026-12', 12345)
    expect(result).toEqual({
      accountId: 'acc-nu',
      accountName: 'Nubank',
      bankLogo: null,
      archived: false,
      totalCents: 12345,
      notMineCents: 0,
      mineCents: 12345,
      paidCents: 0,
      remainingCents: 12345,
      paid: false,
    })
  })

  it('total das compras = valor do banco + já pago (adiantamento já descontado pelo banco)', async () => {
    const { repo, service } = setup()
    repo.findOne.mockResolvedValue(invoiceRow('acc-nu', 200000, [70000]))
    repo.upsertTotal.mockResolvedValue(invoiceRow('acc-nu', 230000, [70000]))

    const result = await service.update('user-1', 'acc-nu', '2026-12', { remainingCents: 160000 })

    expect(repo.upsertTotal).toHaveBeenCalledWith('user-1', 'acc-nu', '2026-12', 230000)
    expect(result).toMatchObject({ totalCents: 230000, paidCents: 70000, remainingCents: 160000, paid: false })
  })

  it('valor do banco zero com pagamentos deixa a fatura paga', async () => {
    const { repo, service } = setup()
    repo.findOne.mockResolvedValue(invoiceRow('acc-nu', 200000, [150000]))
    repo.upsertTotal.mockResolvedValue(invoiceRow('acc-nu', 150000, [150000]))

    expect(await service.update('user-1', 'acc-nu', '2026-12', { remainingCents: 0 })).toMatchObject({ paid: true })
    expect(repo.upsertTotal).toHaveBeenCalledWith('user-1', 'acc-nu', '2026-12', 150000)
  })

  it('fatura com total zero não conta como paga', async () => {
    const { repo, service } = setup()
    repo.upsertTotal.mockResolvedValue(invoiceRow('acc-nu', 0))
    expect(await service.update('user-1', 'acc-nu', '2026-12', { remainingCents: 0 })).toMatchObject({ paid: false })
  })

  it('isolamento: cartão de outro usuário ou arquivado é 404 e nada é gravado', async () => {
    const { repo, accounts, service } = setup()
    accounts.findById.mockResolvedValueOnce(null)

    await expect(service.update('user-2', 'acc-nu', '2026-12', { remainingCents: 1 })).rejects.toBeInstanceOf(
      NotFoundError,
    )
    expect(accounts.findById).toHaveBeenCalledWith('user-2', 'acc-nu')

    accounts.findById.mockResolvedValueOnce(account('acc-nu', { archivedAt: new Date() }))
    await expect(service.update('user-1', 'acc-nu', '2026-12', { remainingCents: 1 })).rejects.toBeInstanceOf(
      NotFoundError,
    )
    expect(repo.upsertTotal).not.toHaveBeenCalled()
  })

  it('mês inválido é recusado', async () => {
    const { service } = setup()

    await expect(service.update('user-1', 'acc-nu', '2026-00', { remainingCents: 1 })).rejects.toThrow('Mês inválido')
  })
})

describe('InvoiceService pagamentos', () => {
  it('lista os pagamentos com a data em texto e o já pago somado', async () => {
    const { repo, service } = setup()
    repo.findOne.mockResolvedValue(invoiceRow('acc-nu', 200000, [70000, 50000]))

    const result = await service.listPayments('user-1', 'acc-nu', '2026-12')

    expect(result.payments).toEqual([
      { id: 'pay-1', date: '2026-12-10', amountCents: 70000, charge: null },
      { id: 'pay-2', date: '2026-12-09', amountCents: 50000, charge: null },
    ])
    expect(result.invoice).toMatchObject({ paidCents: 120000, remainingCents: 80000, paid: false })
  })

  it('lança um adiantamento e o que fecha a fatura deixa ela paga', async () => {
    const { repo, service } = setup()
    repo.findOne
      .mockResolvedValueOnce(invoiceRow('acc-nu', 200000, [120000]))
      .mockResolvedValueOnce(invoiceRow('acc-nu', 200000, [80000, 120000]))

    const result = await service.addPayment('user-1', 'acc-nu', '2026-12', { amountCents: 80000, date: '2026-12-10' })

    expect(repo.addPayment).toHaveBeenCalledWith('user-1', 'inv-acc-nu', '2026-12-10', 80000)
    expect(result.invoice).toMatchObject({ paidCents: 200000, remainingCents: 0, paid: true })
  })

  it('recusa pagamento acima do que falta, e fatura sem total', async () => {
    const { repo, service } = setup()
    repo.findOne.mockResolvedValueOnce(invoiceRow('acc-nu', 200000, [150000]))

    await expect(
      service.addPayment('user-1', 'acc-nu', '2026-12', { amountCents: 50001, date: '2026-12-10' }),
    ).rejects.toMatchObject({
      code: 'PAYMENT_ABOVE_REMAINING',
      message: 'O pagamento passa do que falta da fatura (R$ 500,00).',
    })

    repo.findOne.mockResolvedValueOnce(null)
    await expect(
      service.addPayment('user-1', 'acc-nu', '2026-12', { amountCents: 1, date: '2026-12-10' }),
    ).rejects.toMatchObject({ code: 'PAYMENT_ABOVE_REMAINING' })
    expect(repo.addPayment).not.toHaveBeenCalled()
  })

  it('apaga o pagamento e devolve a lista atualizada da fatura dele', async () => {
    const { repo, service } = setup()
    repo.findPayment.mockResolvedValue({
      id: 'pay-1',
      invoiceId: 'inv-acc-nu',
      userId: 'user-1',
      date: new Date('2026-12-10T00:00:00Z'),
      amountCents: 70000,
      splitId: null,
      installmentNumber: null,
      createdAt: new Date(),
      invoice: invoiceRow('acc-nu', 200000),
    })
    repo.findOne.mockResolvedValue(invoiceRow('acc-nu', 200000))

    const result = await service.deletePayment('user-1', 'pay-1')

    expect(repo.deletePayment).toHaveBeenCalledWith('user-1', 'pay-1')
    expect(repo.findOne).toHaveBeenCalledWith('user-1', 'acc-nu', '2026-12')
    expect(result.invoice.paidCents).toBe(0)
    expect(result.suggestedCents).toEqual([5000, 10000, 20000, 200000])
  })

  it('isolamento: pagamento de outro usuário é 404 e nada é apagado; cartão de outro usuário também', async () => {
    const { repo, accounts, service } = setup()

    await expect(service.deletePayment('user-2', 'pay-1')).rejects.toMatchObject({ code: 'PAYMENT_NOT_FOUND' })
    expect(repo.findPayment).toHaveBeenCalledWith('user-2', 'pay-1')
    expect(repo.deletePayment).not.toHaveBeenCalled()

    accounts.findById.mockResolvedValue(null)
    await expect(service.listPayments('user-2', 'acc-nu', '2026-12')).rejects.toBeInstanceOf(NotFoundError)
    await expect(
      service.addPayment('user-2', 'acc-nu', '2026-12', { amountCents: 1, date: '2026-12-10' }),
    ).rejects.toBeInstanceOf(NotFoundError)
    expect(repo.addPayment).not.toHaveBeenCalled()
  })
})

describe('InvoiceService.setChargePaid', () => {
  function jantar(payments: { installmentNumber: number }[] = []) {
    return {
      installmentNumber: 3,
      charge: {
        id: 'ch-1',
        userId: 'user-1',
        accountId: 'acc-nu',
        account: { name: 'Nubank', bankLogo: null },
        description: 'Jantar',
        amountCents: 9000,
        installmentTotal: 10,
        firstMonth: '2026-10',
        createdAt: new Date(),
        updatedAt: new Date(),
        splits: [
          { id: 'split-me', personId: 'p-me', amountCents: 3000, person: { name: 'Eu', isSelf: true }, payments: [] },
          { id: 'split-ana', personId: 'p-ana', amountCents: 6000, person: { name: 'Ana', isSelf: false }, payments },
        ],
      },
    }
  }

  it('marcar lança um pagamento da fatia na fatura do cartão, no mês da parcela', async () => {
    const { repo, charges, service } = setup()
    charges.findInstallment.mockResolvedValue(jantar())
    repo.findOne.mockResolvedValue(invoiceRow('acc-nu', 200000, [190000]))

    await service.setChargePaid('user-1', 'ch-1', '2026-12', { personId: 'p-ana', paid: true })

    expect(charges.findInstallment).toHaveBeenCalledWith('user-1', 'ch-1', '2026-12')
    expect(repo.findOne).toHaveBeenCalledWith('user-1', 'acc-nu', '2026-12')
    expect(repo.addPayment).toHaveBeenCalledWith('user-1', 'inv-acc-nu', expect.any(String), 6000, {
      splitId: 'split-ana',
      installmentNumber: 3,
    })
  })

  it('recusa se passar do que falta da fatura e não marca', async () => {
    const { repo, charges, service } = setup()
    charges.findInstallment.mockResolvedValue(jantar())
    repo.findOne.mockResolvedValue(invoiceRow('acc-nu', 200000, [195000]))

    await expect(
      service.setChargePaid('user-1', 'ch-1', '2026-12', { personId: 'p-ana', paid: true }),
    ).rejects.toMatchObject({ code: 'PAYMENT_ABOVE_REMAINING' })
    expect(repo.addPayment).not.toHaveBeenCalled()
  })

  it('marcar de novo não duplica; desmarcar apaga o pagamento daquela parcela', async () => {
    const { repo, charges, service } = setup()
    charges.findInstallment.mockResolvedValue(jantar([{ installmentNumber: 3 }]))

    await service.setChargePaid('user-1', 'ch-1', '2026-12', { personId: 'p-ana', paid: true })
    expect(repo.addPayment).not.toHaveBeenCalled()

    await service.setChargePaid('user-1', 'ch-1', '2026-12', { personId: 'p-ana', paid: false })
    expect(repo.deleteChargePayment).toHaveBeenCalledWith('user-1', 'split-ana', 3)
  })

  it('a minha fatia, pessoa fora da compra ou mês sem parcela não podem ser marcados', async () => {
    const { repo, charges, service } = setup()
    charges.findInstallment.mockResolvedValue(jantar())
    await expect(
      service.setChargePaid('user-1', 'ch-1', '2026-12', { personId: 'p-me', paid: true }),
    ).rejects.toBeInstanceOf(NotFoundError)
    await expect(
      service.setChargePaid('user-1', 'ch-1', '2026-12', { personId: 'p-bia', paid: true }),
    ).rejects.toBeInstanceOf(NotFoundError)

    charges.findInstallment.mockResolvedValue(null)
    await expect(
      service.setChargePaid('user-1', 'ch-1', '2027-12', { personId: 'p-ana', paid: true }),
    ).rejects.toMatchObject({ code: 'CHARGE_NOT_IN_MONTH' })
    expect(repo.addPayment).not.toHaveBeenCalled()
  })

  it('isolamento: compra de outro usuário é 404 e nada é gravado', async () => {
    const { repo, charges, service } = setup()
    charges.findInstallment.mockRejectedValue(new NotFoundError('CHARGE_NOT_FOUND', 'Anotação não encontrada.'))

    await expect(
      service.setChargePaid('user-2', 'ch-1', '2026-12', { personId: 'p-ana', paid: true }),
    ).rejects.toBeInstanceOf(NotFoundError)
    expect(charges.findInstallment).toHaveBeenCalledWith('user-2', 'ch-1', '2026-12')
    expect(repo.addPayment).not.toHaveBeenCalled()
  })

  it('pagamento que veio do Não é meu não é apagado em Pagamentos', async () => {
    const { repo, service } = setup()
    repo.findPayment.mockResolvedValue({
      id: 'pay-1',
      invoiceId: 'inv-acc-nu',
      userId: 'user-1',
      date: new Date('2026-12-10T00:00:00Z'),
      amountCents: 6000,
      splitId: 'split-ana',
      installmentNumber: 3,
      createdAt: new Date(),
      invoice: invoiceRow('acc-nu', 200000),
    })

    await expect(service.deletePayment('user-1', 'pay-1')).rejects.toMatchObject({ code: 'PAYMENT_FROM_CHARGE' })
    expect(repo.deletePayment).not.toHaveBeenCalled()
  })

  it('a lista de pagamentos diz de quem veio e quanto veio do Não é meu', async () => {
    const { repo, service } = setup()
    const row = invoiceRow('acc-nu', 200000, [70000, 6000])
    row.payments[1] = {
      ...row.payments[1]!,
      splitId: 'split-ana',
      installmentNumber: 3,
      split: { person: { name: 'Ana' }, charge: { description: 'Jantar', installmentTotal: 10 } },
    }
    repo.findOne.mockResolvedValue(row)

    const result = await service.listPayments('user-1', 'acc-nu', '2026-12')

    expect(result.fromChargesCents).toBe(6000)
    expect(result.payments[0]!.charge).toBeNull()
    expect(result.payments[1]!.charge).toEqual({
      personName: 'Ana',
      description: 'Jantar',
      installmentNumber: 3,
      installmentTotal: 10,
    })
  })
})
