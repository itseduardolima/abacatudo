'use client'

import type { Person } from '@gastos/shared'
import { Trash2 } from 'lucide-react'
import { useEffect } from 'react'
import { Button } from '@/components/ui/Button'
import { InlineAlert } from '@/components/ui/InlineAlert'
import { Input } from '@/components/ui/Input'
import { MoneyInput } from '@/components/ui/MoneyInput'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { BankAvatar } from '@/components/finance/BankAvatar'
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog'
import type { CardOption, ChargeFormValues } from '@/lib/utils/charge-form'

export type ChargeFieldErrors = Partial<
  Record<'accountId' | 'description' | 'amount' | 'installmentTotal' | 'installmentNumber' | 'personIds', string>
>

export function ChargeSheet({
  isEditing,
  form,
  people,
  cards,
  onChange,
  onTogglePerson,
  onCustomAmountChange,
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
  form: ChargeFormValues
  people: Person[]
  cards: CardOption[]
  onChange: (patch: Partial<ChargeFormValues>) => void
  onTogglePerson: (personId: string) => void
  onCustomAmountChange: (personId: string, value: string) => void
  onSave: () => void
  onDelete: () => void
  onConfirmDelete: () => void
  onCancelDelete: () => void
  onClose: () => void
  isSaving: boolean
  isDeleting: boolean
  confirmingDelete: boolean
  fieldErrors: ChargeFieldErrors
  error: string | null
}) {
  useEffect(() => {
    document.body.style.overflow = 'hidden'
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      if (confirmingDelete) onCancelDelete()
      else onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = ''
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [onClose, onCancelDelete, confirmingDelete])

  const selected = people.filter((person) => form.personIds.includes(person.id))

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
          <p className="text-lg font-bold text-ink">{isEditing ? 'Editar anotação' : 'Anotar o que não é meu'}</p>
          {isEditing && (
            <button
              type="button"
              aria-label="Apagar a compra"
              onClick={onDelete}
              className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-surface"
            >
              <Trash2 size={18} strokeWidth={1.8} className="text-danger" />
            </button>
          )}
        </div>
        {error && <InlineAlert>{error}</InlineAlert>}
        <div>
          <p className="mb-2 text-sm font-medium text-text">Cartão</p>
          <div className="flex flex-wrap gap-2">
            {cards.map((card) => {
              const isSelected = form.accountId === card.id
              return (
                <button
                  key={card.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onChange({ accountId: card.id })}
                  className={`flex h-9 items-center gap-2 rounded-pill px-3 text-sm font-semibold ${
                    isSelected ? 'bg-primary text-primary-ink' : 'bg-canvas text-text shadow-hair'
                  }`}
                >
                  <BankAvatar bankLogo={card.bankLogo} fallbackInitial={card.name.charAt(0).toUpperCase()} size={24} />
                  {card.name}
                </button>
              )
            })}
          </div>
          {fieldErrors.accountId && <p className="mt-1.5 text-xs font-medium text-danger">{fieldErrors.accountId}</p>}
        </div>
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

        <div>
          <p className="mb-2 text-sm font-medium text-text">De quem é</p>
          <div className="flex flex-wrap gap-2">
            {people.map((person) => {
              const isSelected = form.personIds.includes(person.id)
              return (
                <button
                  key={person.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onTogglePerson(person.id)}
                  className={`h-9 rounded-pill px-4 text-sm font-semibold ${
                    isSelected ? 'bg-primary text-primary-ink' : 'bg-canvas text-text shadow-hair'
                  }`}
                >
                  {person.name}
                </button>
              )
            })}
          </div>
          {fieldErrors.personIds && <p className="mt-1.5 text-xs font-medium text-danger">{fieldErrors.personIds}</p>}
        </div>

        {selected.length > 1 && (
          <div className="flex flex-col gap-3">
            <SegmentedControl
              label="Divisão"
              options={[
                { value: 'equal', label: 'Partes iguais' },
                { value: 'custom', label: 'Valores' },
              ]}
              value={form.mode}
              onChange={(mode) => onChange({ mode })}
            />
            {form.mode === 'custom' &&
              selected.map((person) => (
                <MoneyInput
                  key={person.id}
                  label={person.name}
                  name={`split-${person.id}`}
                  value={form.customAmounts[person.id] ?? ''}
                  onChange={(event) => onCustomAmountChange(person.id, event.target.value)}
                />
              ))}
          </div>
        )}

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
          title="Apagar a compra?"
          message={`Todas as parcelas de “${form.description}” saem de todos os meses. Não dá para desfazer.`}
          isDeleting={isDeleting}
          onConfirm={onConfirmDelete}
          onCancel={onCancelDelete}
        />
      )}
    </div>
  )
}
