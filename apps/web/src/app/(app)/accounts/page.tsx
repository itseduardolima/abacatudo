'use client'

import { EllipsisVertical, Plus } from 'lucide-react'
import { AccountActionsSheet } from './account-actions-sheet'
import { AccountNameSheet } from './account-name-sheet'
import { BankLogoPicker } from './bank-logo-picker'
import { useAccountsPage } from './use-accounts-page'
import { BankAvatar } from '@/components/finance/BankAvatar'
import { Button } from '@/components/ui/Button'
import { BackIcon, IconButton } from '@/components/ui/IconButton'
import { InlineAlert } from '@/components/ui/InlineAlert'
import { ListSkeleton } from '@/components/ui/Skeleton'

export default function AccountsPage() {
  const page = useAccountsPage()

  return (
    <main className="mx-auto flex min-h-screen max-w-[420px] flex-col gap-6 px-4 pb-28 pt-8 md:pb-10">
      <div className="flex items-center gap-3">
        <IconButton href="/">
          <BackIcon />
        </IconButton>
        <h1 className="display-number text-[2rem] text-ink">Cartões</h1>
      </div>

      {page.actionError && <InlineAlert>{page.actionError}</InlineAlert>}

      {page.isLoading && <ListSkeleton rows={3} avatarClassName="h-11 w-11" />}

      {!page.isLoading && page.accounts.length === 0 && (
        <p className="text-text">Nenhum cartão ainda. Cadastre os cartões que você empresta.</p>
      )}

      {page.accounts.length > 0 && (
        <ul className="flex flex-col">
          {page.accounts.map((account) => (
            <li key={account.id} className="flex items-center gap-3 border-b border-surface py-3.5 last:border-b-0">
              <button
                type="button"
                onClick={() => page.openLogoPicker(account.id)}
                aria-label={`Logo de ${account.name}`}
              >
                <BankAvatar
                  bankLogo={account.bankLogo}
                  fallbackInitial={account.name.charAt(0).toUpperCase()}
                  size={44}
                />
              </button>
              <p className="min-w-0 flex-1 truncate font-semibold text-ink" title={account.name}>
                {account.name}
              </p>
              <Button
                variant="outline"
                size="sm"
                className="w-[34px] !px-0"
                onClick={() => page.openMenu(account.id)}
                aria-label={`Mais ações de ${account.name}`}
              >
                <EllipsisVertical size={18} strokeWidth={1.8} />
              </Button>
            </li>
          ))}
        </ul>
      )}

      <Button variant="outline" onClick={page.openCreate}>
        <Plus size={18} strokeWidth={2} />
        Novo cartão
      </Button>

      {page.archivedAccounts.length > 0 && (
        <section>
          <h2 className="text-base font-bold text-ink">Arquivados</h2>
          <p className="text-sm text-muted">Não aparecem na Início nem nas escolhas. Restaure para voltar.</p>
          <ul className="mt-1 flex flex-col">
            {page.archivedAccounts.map((account) => (
              <li key={account.id} className="flex items-center gap-3 border-b border-surface py-3.5 last:border-b-0">
                <p className="min-w-0 flex-1 truncate font-semibold text-muted" title={account.name}>
                  {account.name}
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  state={page.restoringId === account.id ? 'loading' : 'idle'}
                  onClick={() => page.restore(account.id)}
                >
                  Restaurar
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {page.menuAccount && (
        <AccountActionsSheet
          account={page.menuAccount}
          onRename={() => page.menuAccount && page.renameFromMenu(page.menuAccount.id, page.menuAccount.name)}
          onPickLogo={() => page.menuAccount && page.openLogoPicker(page.menuAccount.id)}
          onArchive={() => page.menuAccount && page.archive(page.menuAccount.id)}
          onClose={page.closeMenu}
        />
      )}

      {page.isNameSheetOpen && (
        <AccountNameSheet
          title={page.isCreating ? 'Novo cartão' : 'Nome do cartão'}
          name={page.nameDraft}
          onChange={page.setNameDraft}
          onSave={page.saveName}
          onClose={page.closeNameSheet}
          isSaving={page.isSavingName}
          error={page.nameError}
        />
      )}

      {page.logoAccount && (
        <BankLogoPicker
          accountName={page.logoAccount.name}
          current={page.logoAccount.bankLogo}
          onSelect={(logo) => page.logoAccount && page.selectBankLogo(page.logoAccount.id, logo)}
          onClose={page.closeLogoPicker}
        />
      )}
    </main>
  )
}
