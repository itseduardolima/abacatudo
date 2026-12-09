'use client'

import type { BankLogo } from '@gastos/shared'
import { useState } from 'react'
import { useAccounts } from '@/hooks/queries/use-accounts'
import { useArchiveAccount } from '@/hooks/queries/use-archive-account'
import { useArchivedAccounts } from '@/hooks/queries/use-archived-accounts'
import { useCreateAccount } from '@/hooks/queries/use-create-account'
import { useRestoreAccount } from '@/hooks/queries/use-restore-account'
import { useUpdateAccount } from '@/hooks/queries/use-update-account'
import { ApiClientError } from '@/lib/api-client'

function apiMessage(error: unknown): string {
  if (!(error instanceof ApiClientError)) throw error
  const fieldErrors = error.error.details?.fieldErrors as Record<string, string[] | undefined> | undefined
  return fieldErrors?.name?.[0] ?? error.error.message
}

export function useAccountsPage() {
  const accounts = useAccounts()
  const archivedAccounts = useArchivedAccounts()
  const createAccount = useCreateAccount()
  const updateAccount = useUpdateAccount()
  const archiveAccount = useArchiveAccount()
  const restoreAccount = useRestoreAccount()

  const [isCreating, setIsCreating] = useState(false)
  const [nameSheetId, setNameSheetId] = useState<string | null>(null)
  const [nameDraft, setNameDraft] = useState('')
  const [nameError, setNameError] = useState<string | null>(null)
  const [menuAccountId, setMenuAccountId] = useState<string | null>(null)
  const [pickingLogoForId, setPickingLogoForId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const openNameSheet = (id: string | null, currentName: string) => {
    setIsCreating(id === null)
    setNameSheetId(id)
    setNameDraft(currentName)
    setNameError(null)
  }

  const closeNameSheet = () => {
    setIsCreating(false)
    setNameSheetId(null)
  }

  const saveName = async () => {
    setNameError(null)
    try {
      if (nameSheetId) await updateAccount.mutateAsync({ id: nameSheetId, input: { name: nameDraft } })
      else await createAccount.mutateAsync({ name: nameDraft, bankLogo: null })
      closeNameSheet()
    } catch (error) {
      setNameError(apiMessage(error))
    }
  }

  const run = async (action: () => Promise<unknown>) => {
    setActionError(null)
    try {
      await action()
    } catch (error) {
      setActionError(apiMessage(error))
    }
  }

  const activeAccounts = accounts.data ?? []

  return {
    accounts: activeAccounts,
    archivedAccounts: archivedAccounts.data ?? [],
    isLoading: accounts.isPending,
    actionError,
    isNameSheetOpen: isCreating || nameSheetId !== null,
    isCreating,
    nameDraft,
    setNameDraft,
    nameError,
    isSavingName: createAccount.isPending || updateAccount.isPending,
    openCreate: () => openNameSheet(null, ''),
    closeNameSheet,
    saveName: () => void saveName(),
    menuAccount: activeAccounts.find((account) => account.id === menuAccountId),
    openMenu: (id: string) => setMenuAccountId(id),
    closeMenu: () => setMenuAccountId(null),
    renameFromMenu: (id: string, currentName: string) => {
      setMenuAccountId(null)
      openNameSheet(id, currentName)
    },
    logoAccount: activeAccounts.find((account) => account.id === pickingLogoForId),
    openLogoPicker: (id: string) => {
      setMenuAccountId(null)
      setPickingLogoForId(id)
    },
    closeLogoPicker: () => setPickingLogoForId(null),
    selectBankLogo: (id: string, bankLogo: BankLogo | null) => {
      setPickingLogoForId(null)
      void run(() => updateAccount.mutateAsync({ id, input: { bankLogo } }))
    },
    archive: (id: string) => {
      setMenuAccountId(null)
      void run(() => archiveAccount.mutateAsync(id))
    },
    restore: (id: string) => void run(() => restoreAccount.mutateAsync(id)),
    restoringId: restoreAccount.isPending ? restoreAccount.variables : undefined,
  }
}
