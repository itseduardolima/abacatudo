import type { FixedExpense as FixedExpenseRow } from '@prisma/client'
import { NotFoundError } from '../../common/errors/domain.error'
import { FixedExpenseService } from './fixed-expense.service'
import type { FixedExpenseRepository } from './fixed-expense.repository'

function repoMock() {
  return {
    create: jest.fn(),
    findMany: jest.fn(),
    update: jest.fn(),
    findById: jest.fn(),
    archive: jest.fn(),
    findPaidIds: jest.fn().mockResolvedValue(new Set()),
    markPaid: jest.fn(),
    unmarkPaid: jest.fn(),
  } as unknown as jest.Mocked<FixedExpenseRepository>
}

function row(overrides: Partial<FixedExpenseRow> = {}): FixedExpenseRow {
  return {
    id: 'fe-1',
    userId: 'user-1',
    name: 'Aluguel',
    amountCents: 150000,
    archivedAt: null,
    createdAt: new Date('2026-12-01T00:00:00.000Z'),
    updatedAt: new Date('2026-12-01T00:00:00.000Z'),
    ...overrides,
  }
}

describe('FixedExpenseService', () => {
  it('list: marca como pago só o que tem pagamento no mês pedido', async () => {
    const repo = repoMock()
    repo.findMany.mockResolvedValue([row(), row({ id: 'fe-2', name: 'Internet', amountCents: 10000 })])
    repo.findPaidIds.mockResolvedValue(new Set(['fe-2']))

    const result = await new FixedExpenseService(repo).list('user-1', false, '2026-11')

    expect(repo.findPaidIds).toHaveBeenCalledWith('user-1', '2026-11')
    expect(result.map((item) => [item.id, item.paid])).toEqual([
      ['fe-1', false],
      ['fe-2', true],
    ])
  })

  it('getFigures: total dos ativos e quanto ainda não foi pago no mês', async () => {
    const repo = repoMock()
    repo.findMany.mockResolvedValue([row(), row({ id: 'fe-2', amountCents: 10001 })])
    repo.findPaidIds.mockResolvedValue(new Set(['fe-1']))

    const figures = await new FixedExpenseService(repo).getFigures('user-1', '2026-12')

    expect(figures).toEqual({ totalCents: 160001, unpaidCents: 10001 })
  })

  it('markPaid: grava no mês pedido; gasto arquivado ou de outro usuário é 404', async () => {
    const repo = repoMock()
    repo.findById.mockResolvedValueOnce(row())
    const service = new FixedExpenseService(repo)

    await service.markPaid('user-1', 'fe-1', '2026-12')
    expect(repo.markPaid).toHaveBeenCalledWith('user-1', 'fe-1', '2026-12')

    repo.findById.mockResolvedValueOnce(row({ archivedAt: new Date() }))
    await expect(service.markPaid('user-1', 'fe-1', '2026-12')).rejects.toBeInstanceOf(NotFoundError)

    repo.findById.mockResolvedValueOnce(null)
    await expect(service.markPaid('user-2', 'fe-1', '2026-12')).rejects.toBeInstanceOf(NotFoundError)
    expect(repo.findById).toHaveBeenLastCalledWith('user-2', 'fe-1')
  })

  it('markPaid: mês inválido é recusado antes de tocar no banco', async () => {
    const repo = repoMock()

    await expect(new FixedExpenseService(repo).markPaid('user-1', 'fe-1', '2026-13')).rejects.toThrow('Mês inválido')
    expect(repo.findById).not.toHaveBeenCalled()
  })

  it('isolamento: editar ou arquivar gasto de outro usuário é 404', async () => {
    const repo = repoMock()
    repo.update.mockResolvedValue({ count: 0 })
    repo.archive.mockResolvedValue({ count: 0 })
    const service = new FixedExpenseService(repo)

    await expect(service.update('user-2', 'fe-1', { name: 'X', amountCents: 1 })).rejects.toBeInstanceOf(NotFoundError)
    await expect(service.archive('user-2', 'fe-1')).rejects.toBeInstanceOf(NotFoundError)
    expect(repo.update).toHaveBeenCalledWith('user-2', 'fe-1', { name: 'X', amountCents: 1 })
  })
})
