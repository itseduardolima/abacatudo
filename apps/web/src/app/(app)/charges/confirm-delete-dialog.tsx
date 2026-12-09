'use client'

import { Button } from '@/components/ui/Button'

export function ConfirmDeleteDialog({
  description,
  isDeleting,
  onConfirm,
  onCancel,
}: {
  description: string
  isDeleting: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-6">
      <button type="button" aria-label="Cancelar" onClick={onCancel} className="absolute inset-0 bg-scrim" />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-delete-title"
        className="relative flex w-full max-w-[360px] flex-col gap-4 rounded-card-lg bg-canvas p-5 shadow-xl"
      >
        <p id="confirm-delete-title" className="text-lg font-bold text-ink">
          Apagar a compra?
        </p>
        <p className="text-sm text-text">
          Todas as parcelas de “{description}” saem de todos os meses. Não dá para desfazer.
        </p>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="inline-flex min-h-control items-center justify-center rounded-pill bg-danger px-6 font-medium text-on-inverse disabled:opacity-60"
          >
            {isDeleting ? 'Apagando…' : 'Apagar'}
          </button>
          <Button type="button" variant="link" onClick={onCancel}>
            Cancelar
          </Button>
        </div>
      </div>
    </div>
  )
}
