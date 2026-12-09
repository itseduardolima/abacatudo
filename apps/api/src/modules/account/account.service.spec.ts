import type { Account as AccountRow } from '@prisma/client'
import { NotFoundError } from '../../common/errors/domain.error'
import { AccountService } from './account.service'
import type { AccountRepository } from './account.repository'

function repoMock() {
  return {
    create: jest.fn(),
    findMany: jest.fn(),
    findById: jest.fn(),
    update: jest.fn(),
    archive: jest.fn(),
    restore: jest.fn(),
  } as unknown as jest.Mocked<AccountRepository>
}

function row(overrides: Partial<AccountRow> = {}): AccountRow {
  return {
    id: 'acc-1',
    userId: 'user-1',
    name: 'Nubank',
    bankLogo: 'nubank',
    archivedAt: null,
    createdAt: new Date('2026-12-01T00:00:00.000Z'),
    updatedAt: new Date('2026-12-01T00:00:00.000Z'),
    ...overrides,
  }
}

describe('AccountService', () => {
  it('create: grava com o userId explícito e devolve o DTO sem userId', async () => {
    const repo = repoMock()
    repo.create.mockResolvedValue(row())

    const result = await new AccountService(repo).create('user-1', { name: 'Nubank', bankLogo: 'nubank' })

    expect(repo.create).toHaveBeenCalledWith('user-1', { name: 'Nubank', bankLogo: 'nubank' })
    expect(result).toEqual({
      id: 'acc-1',
      name: 'Nubank',
      bankLogo: 'nubank',
      archivedAt: null,
      createdAt: '2026-12-01T00:00:00.000Z',
    })
    expect(result).not.toHaveProperty('userId')
  })

  it('isolamento: o cartão de outro usuário é 404 em ler, editar, arquivar e restaurar', async () => {
    const repo = repoMock()
    repo.findById.mockResolvedValue(null)
    repo.update.mockResolvedValue({ count: 0 })
    repo.archive.mockResolvedValue({ count: 0 })
    repo.restore.mockResolvedValue({ count: 0 })
    const service = new AccountService(repo)

    await expect(service.getById('user-2', 'acc-1')).rejects.toBeInstanceOf(NotFoundError)
    await expect(service.update('user-2', 'acc-1', { name: 'X' })).rejects.toBeInstanceOf(NotFoundError)
    await expect(service.archive('user-2', 'acc-1')).rejects.toBeInstanceOf(NotFoundError)
    await expect(service.restore('user-2', 'acc-1')).rejects.toBeInstanceOf(NotFoundError)
    expect(repo.findById).toHaveBeenCalledWith('user-2', 'acc-1')
    expect(repo.update).toHaveBeenCalledWith('user-2', 'acc-1', { name: 'X' })
  })

  it('update: grava só o que veio e devolve o cartão atualizado', async () => {
    const repo = repoMock()
    repo.update.mockResolvedValue({ count: 1 })
    repo.findById.mockResolvedValue(row({ bankLogo: null }))

    const result = await new AccountService(repo).update('user-1', 'acc-1', { bankLogo: null })

    expect(repo.update).toHaveBeenCalledWith('user-1', 'acc-1', { bankLogo: null })
    expect(result.bankLogo).toBeNull()
  })

  it('list: repassa o userId e o filtro de arquivados', async () => {
    const repo = repoMock()
    repo.findMany.mockResolvedValue([row()])

    await new AccountService(repo).list('user-1', false)

    expect(repo.findMany).toHaveBeenCalledWith('user-1', false)
  })
})
