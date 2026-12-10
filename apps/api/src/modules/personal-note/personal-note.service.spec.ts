import { DomainError, NotFoundError } from '../../common/errors/domain.error'
import type { AccountRepository } from '../account/account.repository'
import { shiftDateKey } from './personal-note.mapper'
import { PersonalNoteService } from './personal-note.service'
import type { PersonalNoteRepository, PersonalNoteWithDetails } from './personal-note.repository'

const ACCOUNT = '11111111-1111-4111-8111-111111111111'

function setup() {
  const repo = {
    findStartedBetween: jest.fn().mockResolvedValue([]),
    findById: jest.fn(),
    create: jest.fn(),
    replace: jest.fn().mockResolvedValue(true),
    setPaid: jest.fn().mockResolvedValue(undefined),
    delete: jest.fn().mockResolvedValue({ count: 1 }),
  } as unknown as jest.Mocked<PersonalNoteRepository>
  const accounts = {
    findById: jest.fn().mockResolvedValue({ id: ACCOUNT, archivedAt: null }),
  } as unknown as jest.Mocked<AccountRepository>
  return { repo, accounts, service: new PersonalNoteService(repo, accounts) }
}

function row(overrides: Partial<PersonalNoteWithDetails> = {}): PersonalNoteWithDetails {
  return {
    id: 'note-1',
    userId: 'user-1',
    accountId: ACCOUNT,
    description: 'Mercado',
    amountCents: 4590,
    installmentTotal: 1,
    firstDate: new Date('2026-12-10T00:00:00.000Z'),
    createdAt: new Date('2026-12-10T12:00:00.000Z'),
    updatedAt: new Date('2026-12-10T12:00:00.000Z'),
    account: { name: 'Nubank', bankLogo: 'nubank' },
    payments: [],
    ...overrides,
  }
}

const input = {
  accountId: ACCOUNT,
  description: 'Fone',
  amountCents: 12000,
  installmentTotal: 10,
  installmentNumber: 3,
  date: '2026-12-10',
  paid: false,
}

describe('shiftDateKey', () => {
  it('mantém o dia e usa o último dia quando o mês não tem esse dia', () => {
    expect(shiftDateKey('2026-12-10', 2)).toBe('2027-02-10')
    expect(shiftDateKey('2027-01-31', 1)).toBe('2027-02-28')
    expect(shiftDateKey('2028-01-31', 1)).toBe('2028-02-29')
    expect(shiftDateKey('2026-12-10', -2)).toBe('2026-10-10')
  })
})

describe('PersonalNoteService', () => {
  it('list: busca as compras que podem ter parcela no mês e mostra a parcela certa', async () => {
    const { repo, service } = setup()
    repo.findStartedBetween.mockResolvedValue([
      row({ installmentTotal: 10, firstDate: new Date('2026-10-31T00:00:00.000Z') }),
      row({ id: 'old', installmentTotal: 2, firstDate: new Date('2026-01-05T00:00:00.000Z') }),
    ])

    const result = await service.list('user-1', { month: '2026-11' })

    expect(repo.findStartedBetween).toHaveBeenCalledWith(
      'user-1',
      new Date('2022-12-01T00:00:00.000Z'),
      new Date('2026-12-01T00:00:00.000Z'),
    )
    expect(result.notes.map((note) => [note.id, note.installmentNumber, note.date])).toEqual([
      ['note-1', 2, '2026-11-30'],
    ])
  })

  it('list: pago é por parcela, e os totais seguem a parcela do mês', async () => {
    const { repo, service } = setup()
    repo.findStartedBetween.mockResolvedValue([
      row({
        installmentTotal: 3,
        firstDate: new Date('2026-11-10T00:00:00.000Z'),
        payments: [{ installmentNumber: 1 }],
      }),
      row({ id: 'n2', amountCents: 1000, payments: [{ installmentNumber: 1 }] }),
    ])

    const result = await service.list('user-1', { month: '2026-12' })

    expect(result.notes.map((note) => [note.id, note.installmentNumber, note.paid])).toEqual([
      ['note-1', 2, false],
      ['n2', 1, true],
    ])
    expect(result).toMatchObject({ totalCents: 5590, paidCents: 1000, unpaidCents: 4590 })
  })

  it('list: filtra por status, período sobre a data da parcela e busca no cartão', async () => {
    const { repo, service } = setup()
    repo.findStartedBetween.mockResolvedValue([
      row({ id: 'a', firstDate: new Date('2026-12-05T00:00:00.000Z'), payments: [{ installmentNumber: 1 }] }),
      row({ id: 'b', firstDate: new Date('2026-12-20T00:00:00.000Z'), account: { name: 'Inter', bankLogo: null } }),
    ])

    const unpaid = await service.list('user-1', { month: '2026-12', status: 'unpaid' })
    const period = await service.list('user-1', { month: '2026-12', from: '2026-12-10' })
    const byCard = await service.list('user-1', { month: '2026-12', q: 'inter' })

    expect(unpaid.notes.map((note) => note.id)).toEqual(['b'])
    expect(period.notes.map((note) => note.id)).toEqual(['b'])
    expect(byCard.notes.map((note) => note.id)).toEqual(['b'])
  })

  it('list: recusa período fora do mês ou invertido', async () => {
    const { service } = setup()
    await expect(service.list('user-1', { month: '2026-12', from: '2026-11-30' })).rejects.toMatchObject({
      code: 'PERIOD_OUTSIDE_MONTH',
    })
    await expect(
      service.list('user-1', { month: '2026-12', from: '2026-12-20', to: '2026-12-10' }),
    ).rejects.toBeInstanceOf(DomainError)
  })

  it('create: guarda a data da 1ª parcela e o pago só da parcela anotada', async () => {
    const { repo, service } = setup()
    repo.create.mockResolvedValue(
      row({
        installmentTotal: 10,
        firstDate: new Date('2026-10-10T00:00:00.000Z'),
        payments: [{ installmentNumber: 3 }],
      }),
    )

    const note = await service.create('user-1', { ...input, paid: true })

    expect(repo.create).toHaveBeenCalledWith(
      'user-1',
      expect.objectContaining({
        accountId: ACCOUNT,
        installmentTotal: 10,
        firstDate: new Date('2026-10-10T00:00:00.000Z'),
      }),
      3,
    )
    expect(note).toMatchObject({ installmentNumber: 3, installmentTotal: 10, date: '2026-12-10', paid: true })
  })

  it('create: recusa parcela maior que o total e cartão de outro usuário ou arquivado', async () => {
    const { accounts, service } = setup()
    await expect(service.create('user-1', { ...input, installmentNumber: 11 })).rejects.toMatchObject({
      code: 'INSTALLMENT_OUT_OF_RANGE',
    })
    accounts.findById.mockResolvedValueOnce(null)
    await expect(service.create('user-1', input)).rejects.toBeInstanceOf(NotFoundError)
    accounts.findById.mockResolvedValueOnce({ id: ACCOUNT, archivedAt: new Date() } as never)
    await expect(service.create('user-1', input)).rejects.toBeInstanceOf(NotFoundError)
  })

  it('update: reescreve a compra, aceita o cartão arquivado que já era dela e grava o pago da parcela', async () => {
    const { repo, accounts, service } = setup()
    repo.findById.mockResolvedValue(row({ installmentTotal: 10, firstDate: new Date('2026-10-10T00:00:00.000Z') }))
    accounts.findById.mockResolvedValue({ id: ACCOUNT, archivedAt: new Date() } as never)

    await service.update('user-1', 'note-1', { ...input, paid: true })

    expect(repo.replace).toHaveBeenCalledWith(
      'user-1',
      'note-1',
      expect.objectContaining({ firstDate: new Date('2026-10-10T00:00:00.000Z') }),
      3,
      true,
    )
  })

  it('setPaid: marca uma parcela e recusa parcela que não existe', async () => {
    const { repo, service } = setup()
    repo.findById.mockResolvedValue(row({ installmentTotal: 3, payments: [{ installmentNumber: 2 }] }))

    const note = await service.setPaid('user-1', 'note-1', { installmentNumber: 2, paid: true })

    expect(repo.setPaid).toHaveBeenCalledWith('user-1', 'note-1', 2, true)
    expect(note).toMatchObject({ installmentNumber: 2, paid: true })
    await expect(service.setPaid('user-1', 'note-1', { installmentNumber: 4, paid: true })).rejects.toMatchObject({
      code: 'INSTALLMENT_OUT_OF_RANGE',
    })
  })

  it('isolamento: anotação de outro usuário dá 404 em editar, marcar pago e apagar', async () => {
    const { repo, service } = setup()
    repo.findById.mockResolvedValue(null)
    repo.delete.mockResolvedValue({ count: 0 })

    await expect(service.update('user-2', 'note-1', input)).rejects.toBeInstanceOf(NotFoundError)
    await expect(service.setPaid('user-2', 'note-1', { installmentNumber: 1, paid: true })).rejects.toBeInstanceOf(
      NotFoundError,
    )
    await expect(service.remove('user-2', 'note-1')).rejects.toBeInstanceOf(NotFoundError)
    expect(repo.findById).toHaveBeenCalledWith('user-2', 'note-1')
    expect(repo.setPaid).not.toHaveBeenCalled()
  })
})
