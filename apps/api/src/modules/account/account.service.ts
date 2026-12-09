import { Injectable } from '@nestjs/common'
import type { Account as AccountRow } from '@prisma/client'
import type { Account, CreateAccountInput, UpdateAccountInput } from '@gastos/shared'
import { NotFoundError } from '../../common/errors/domain.error'
import { AccountRepository } from './account.repository'

const NOT_FOUND = () => new NotFoundError('ACCOUNT_NOT_FOUND', 'Cartão não encontrado.')

@Injectable()
export class AccountService {
  constructor(private readonly repo: AccountRepository) {}

  async create(userId: string, input: CreateAccountInput): Promise<Account> {
    return toDto(await this.repo.create(userId, { name: input.name, bankLogo: input.bankLogo }))
  }

  async list(userId: string, includeArchived: boolean): Promise<Account[]> {
    return (await this.repo.findMany(userId, includeArchived)).map(toDto)
  }

  async getById(userId: string, id: string): Promise<Account> {
    const row = await this.repo.findById(userId, id)
    if (!row) throw NOT_FOUND()
    return toDto(row)
  }

  async update(userId: string, id: string, input: UpdateAccountInput): Promise<Account> {
    const result = await this.repo.update(userId, id, input)
    if (result.count === 0) throw NOT_FOUND()
    return this.getById(userId, id)
  }

  async restore(userId: string, id: string): Promise<void> {
    const result = await this.repo.restore(userId, id)
    if (result.count === 0) throw new NotFoundError('ACCOUNT_NOT_FOUND', 'Cartão removido não encontrado.')
  }

  async archive(userId: string, id: string): Promise<void> {
    const result = await this.repo.archive(userId, id)
    if (result.count === 0) throw NOT_FOUND()
  }
}

function toDto(row: AccountRow): Account {
  return {
    id: row.id,
    name: row.name,
    bankLogo: row.bankLogo as Account['bankLogo'],
    archivedAt: row.archivedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  }
}
