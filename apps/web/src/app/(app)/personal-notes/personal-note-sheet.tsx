'use client'

import { Trash2 } from 'lucide-react'
import { CardPicker } from '@/components/finance/CardPicker'
import { Button } from '@/components/ui/Button'
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog'
import { DateField } from '@/components/ui/DateField'
import { InlineAlert } from '@/components/ui/InlineAlert'
import { Input } from '@/components/ui/Input'
import { MoneyInput } from '@/components/ui/MoneyInput'
import type { CardOption } from '@/lib/utils/charge-form'
import type { PersonalNoteFormValues } from '@/lib/utils/personal-note-form'
import { useModalLock } from '@/hooks/use-modal-lock'

export type PersonalNoteFieldErrors = Partial<
  Record<'accountId' | 'description' | 'amount' | 'installmentTotal' | 'installmentNumber' | 'date', string>
>

export function PersonalNoteSheet({
  isEditing,
  savedDescription,
  cards,
  today,
  form,
  onChange,
  onSave,
  onDelete,
  onConfirmDelete,
  onCancelDelete,
  onClose,
  isSaving,
  isDeleting,
  confirmingDelete,
  fieldErrors,
  error,
}: {
  isEditing: boolean
  savedDescription: string
  cards: CardOption[]
  today: string
  form: PersonalNoteFormValues
  onChange: (patch: Partial<PersonalNoteFormValues>) => void
  onSave: () => void
  onDelete: () => void
  onConfirmDelete: () => void
  onCancelDelete: () => void
  onClose: () => void
  isSaving: boolean
  isDeleting: boolean
  confirmingDelete: boolean
  fieldErrors: PersonalNoteFieldErrors
  error: string | null
}) {
  useModalLock(() => (confirmingDelete ? onCancelDelete() : onClose()))

  return (
    <div className="fixed inset-0 z-40">
      <button type="button" aria-label="Fechar" onClick={onClose} className="absolute inset-0 bg-scrim" />
      <form
        className="absolute inset-x-2 bottom-0 flex max-h-[90vh] flex-col gap-4 overflow-y-auto rounded-t-card-lg bg-canvas px-4 pt-2.5 shadow-xl"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 24px)' }}
        onSubmit={(event) => {
          event.preventDefault()
          onSave()
        }}
        noValidate
      >
        <div className="mx-auto h-1 w-10 rounded-pill bg-border" />
        <div className="flex items-center justify-between gap-3">
          <p className="text-lg font-bold text-ink">{isEditing ? 'Editar gasto' : 'Anotar gasto'}</p>
          {isEditing && (
            <button
              type="button"
              aria-label="Apagar o gasto"
              onClick={onDelete}
              className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-surface"
            >
              <Trash2 size={18} strokeWidth={1.8} className="text-danger" />
            </button>
          )}
        </div>
        {error && <InlineAlert>{error}</InlineAlert>}
        <CardPicker
          cards={cards}
          value={form.accountId}
          onChange={(accountId) => onChange({ accountId })}
          error={fieldErrors.accountId}
        />
        <Input
          label="Descrição"
          name="description"
          value={form.description}
          onChange={(event) => onChange({ description: event.target.value })}
          error={fieldErrors.description}
        />
        <div className="grid grid-cols-2 gap-3">
          <MoneyInput
            label="Valor da parcela"
            name="amount"
            value={form.amount}
            onChange={(event) => onChange({ amount: event.target.value })}
            error={fieldErrors.amount}
          />
          <Input
            label="Parcelas"
            name="installmentTotal"
            inputMode="numeric"
            value={form.installmentTotal}
            onChange={(event) => onChange({ installmentTotal: event.target.value.replace(/\D/g, '') })}
            error={fieldErrors.installmentTotal}
          />
        </div>
        {Number(form.installmentTotal) > 1 && (
          <Input
            label={`Esta é a parcela nº (de ${form.installmentTotal})`}
            name="installmentNumber"
            inputMode="numeric"
            value={form.installmentNumber}
            onChange={(event) => onChange({ installmentNumber: event.target.value.replace(/\D/g, '') })}
            error={fieldErrors.installmentNumber}
          />
        )}
        <DateField
          label={Number(form.installmentTotal) > 1 ? 'Data desta parcela' : 'Data'}
          value={form.date}
          today={today}
          onChange={(date) => onChange({ date })}
          error={fieldErrors.date}
        />
        <label className="flex items-center gap-3">
          <input
            type="checkbox"
            checked={form.paid}
            onChange={(event) => onChange({ paid: event.target.checked })}
            className="h-5 w-5 accent-[var(--color-primary)]"
          />
          <span className="font-medium text-ink">
            {Number(form.installmentTotal) > 1 ? 'Já paguei esta parcela' : 'Já paguei'}
          </span>
        </label>
        <div className="flex items-center gap-3">
          <Button type="submit" state={isSaving ? 'loading' : 'idle'}>
            Salvar
          </Button>
          <Button type="button" variant="link" onClick={onClose}>
            Cancelar
          </Button>
        </div>
      </form>
      {confirmingDelete && (
        <ConfirmDeleteDialog
          title="Apagar o gasto?"
          message={`“${savedDescription}” sai das suas anotações. Não dá para desfazer.`}
          isDeleting={isDeleting}
          onConfirm={onConfirmDelete}
          onCancel={onCancelDelete}
        />
      )}
    </div>
  )
}
