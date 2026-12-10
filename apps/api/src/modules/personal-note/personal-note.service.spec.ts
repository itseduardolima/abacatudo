import type { PersonalNote as PersonalNoteRow } from '@prisma/client'
import { DomainError, NotFoundError } from '../../common/errors/domain.error'
import { PersonalNoteService } from './personal-note.service'
import type { PersonalNoteRepository } from './personal-note.repository'

function repoMock() {
  return {
    findMany: jest.fn().mockResolvedValue([]),
    findById: jest.fn(),
    create: jest.fn(),
    update: jest.fn().mockResolvedValue({ count: 1 }),
    delete: jest.fn().mockResolvedValue({ count: 1 }),
  } as unknown as jest.Mocked<PersonalNoteRepository>
}

function row(overrides: Partial<PersonalNoteRow> = {}): PersonalNoteRow {
  return {
    id: 'note-1',
    userId: 'user-1',
    description: 'Mercado',
    amountCents: 4590,
    date: new Date('2026-12-10T00:00:00.000Z'),
    paidAt: null,
    createdAt: new Date('2026-12-10T12:00:00.000Z'),
    updatedAt: new Date('2026-12-10T12:00:00.000Z'),
    ...overrides,
  }
}

describe('PersonalNoteService', () => {
  it('list: busca o mês inteiro do usuário e devolve a data sem escorregar o dia', async () => {
    const repo = repoMock()
    repo.findMany.mockResolvedValue([row({ date: new Date('2026-12-31T00:00:00.000Z') })])

    const result = await new PersonalNoteService(repo).list('user-1', { month: '2026-12' })

    expect(repo.findMany).toHaveBeenCalledWith('user-1', {
      from: new Date('2026-12-01T00:00:00.000Z'),
      to: new Date('2026-12-31T00:00:00.000Z'),
      paid: undefined,
    })
    expect(result.notes.map((note) => note.date)).toEqual(['2026-12-31'])
  })

  it('list: fevereiro termina no último dia certo', async () => {
    const repo = repoMock()
    await new PersonalNoteService(repo).list('user-1', { month: '2028-02' })
    expect(repo.findMany).toHaveBeenCalledWith(
      'user-1',
      expect.objectContaining({ to: new Date('2028-02-29T00:00:00.000Z') }),
    )
  })

  it('list: passa período e status para o banco', async () => {
    const repo = repoMock()
    await new PersonalNoteService(repo).list('user-1', {
      month: '2026-12',
      from: '2026-12-05',
      to: '2026-12-20',
      status: 'unpaid',
    })
    expect(repo.findMany).toHaveBeenCalledWith('user-1', {
      from: new Date('2026-12-05T00:00:00.000Z'),
      to: new Date('2026-12-20T00:00:00.000Z'),
      paid: false,
    })
  })

  it('list: busca por descrição sem acento e por valor, com totais do que passou', async () => {
    const repo = repoMock()
    repo.findMany.mockResolvedValue([
      row({ id: 'a', description: 'Farmácia', amountCents: 3790, paidAt: new Date() }),
      row({ id: 'b', description: 'Mercado', amountCents: 120000 }),
      row({ id: 'c', description: 'Padaria', amountCents: 1500 }),
    ])
    const service = new PersonalNoteService(repo)

    const byText = await service.list('user-1', { month: '2026-12', q: 'FARMACIA' })
    expect(byText.notes.map((note) => note.id)).toEqual(['a'])

    const byValue = await service.list('user-1', { month: '2026-12', q: 'R$ 1.200' })
    expect(byValue.notes.map((note) => note.id)).toEqual(['b'])

    const all = await service.list('user-1', { month: '2026-12' })
    expect(all).toMatchObject({ totalCents: 125290, paidCents: 3790, unpaidCents: 121500 })
  })

  it('list: recusa período fora do mês e invertido', async () => {
    const service = new PersonalNoteService(repoMock())
    await expect(service.list('user-1', { month: '2026-12', from: '2026-11-30' })).rejects.toMatchObject({
      code: 'PERIOD_OUTSIDE_MONTH',
      details: { field: 'from' },
    })
    await expect(
      service.list('user-1', { month: '2026-12', from: '2026-12-20', to: '2026-12-05' }),
    ).rejects.toBeInstanceOf(DomainError)
  })

  it('create: grava a data em UTC e paidAt só quando pago', async () => {
    const repo = repoMock()
    repo.create.mockImplementation(async (_userId, data) => row({ ...data }))
    const service = new PersonalNoteService(repo)

    const unpaid = await service.create('user-1', {
      description: 'Mercado',
      amountCents: 4590,
      date: '2026-12-10',
      paid: false,
    })
    expect(repo.create).toHaveBeenLastCalledWith(
      'user-1',
      expect.objectContaining({ date: new Date('2026-12-10T00:00:00.000Z'), paidAt: null }),
    )
    expect(unpaid.paid).toBe(false)

    const paid = await service.create('user-1', {
      description: 'Mercado',
      amountCents: 4590,
      date: '2026-12-10',
      paid: true,
    })
    expect(paid.paid).toBe(true)
  })

  it('update: marcar pago mantém o resto e não troca a data de pagamento já gravada', async () => {
    const repo = repoMock()
    const paidAt = new Date('2026-12-01T10:00:00.000Z')
    repo.findById.mockResolvedValue(row({ paidAt }))

    const result = await new PersonalNoteService(repo).update('user-1', 'note-1', { paid: true })

    expect(repo.update).toHaveBeenCalledWith('user-1', 'note-1', {
      description: 'Mercado',
      amountCents: 4590,
      date: new Date('2026-12-10T00:00:00.000Z'),
      paidAt,
    })
    expect(result).toEqual({ id: 'note-1', description: 'Mercado', amountCents: 4590, date: '2026-12-10', paid: true })
  })

  it('update: desmarcar pago limpa paidAt', async () => {
    const repo = repoMock()
    repo.findById.mockResolvedValue(row({ paidAt: new Date() }))
    const result = await new PersonalNoteService(repo).update('user-1', 'note-1', { paid: false })
    expect(repo.update).toHaveBeenCalledWith('user-1', 'note-1', expect.objectContaining({ paidAt: null }))
    expect(result.paid).toBe(false)
  })

  it('isolamento: anotação de outro usuário dá 404 ao editar e apagar', async () => {
    const repo = repoMock()
    repo.findById.mockResolvedValue(null)
    repo.delete.mockResolvedValue({ count: 0 })
    const service = new PersonalNoteService(repo)

    await expect(service.update('user-2', 'note-1', { paid: true })).rejects.toBeInstanceOf(NotFoundError)
    expect(repo.findById).toHaveBeenCalledWith('user-2', 'note-1')
    expect(repo.update).not.toHaveBeenCalled()
    await expect(service.remove('user-2', 'note-1')).rejects.toBeInstanceOf(NotFoundError)
    expect(repo.delete).toHaveBeenCalledWith('user-2', 'note-1')
  })

  it('isolamento: a lista sempre consulta só o usuário da request', async () => {
    const repo = repoMock()
    await new PersonalNoteService(repo).list('user-2', { month: '2026-12' })
    expect(repo.findMany).toHaveBeenCalledWith('user-2', expect.anything())
  })
})
