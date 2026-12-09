'use client'

import type { Person } from '@gastos/shared'
import { useEffect } from 'react'
import { Button } from '@/components/ui/Button'
import { InlineAlert } from '@/components/ui/InlineAlert'
import { Input } from '@/components/ui/Input'
import { MoneyInput } from '@/components/ui/MoneyInput'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import type { ChargeFormValues } from '@/lib/utils/charge-form'

export type ChargeFieldErrors = Partial<
  Record<'description' | 'amount' | 'installmentTotal' | 'installmentNumber', string>
>

export function ChargeSheet({
  isEditing,
  form,
  people,
  onChange,
  onTogglePerson,
  onCustomAmountChange,
  onSave,
  onDelete,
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
  onChange: (patch: Partial<ChargeFormValues>) => void
  onTogglePerson: (personId: string) => void
  onCustomAmountChange: (personId: string, value: string) => void
  onSave: () => void
  onDelete: () => void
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
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = ''
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [onClose])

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
        <p className="text-lg font-bold text-ink">{isEditing ? 'Editar anotação' : 'Anotar o que não é meu'}</p>
        {error && <InlineAlert>{error}</InlineAlert>}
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
          {isEditing && (
            <button
              type="button"
              onClick={onDelete}
              disabled={isDeleting}
              className="ml-auto text-sm font-medium text-danger disabled:opacity-60"
            >
              {confirmingDelete ? 'Toque de novo para apagar' : 'Apagar a compra (todas as parcelas)'}
            </button>
          )}
        </div>
      </form>
    </div>
  )
}
