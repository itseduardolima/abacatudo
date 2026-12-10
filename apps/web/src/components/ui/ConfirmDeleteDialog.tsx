'use client'

import { Button } from '@/components/ui/Button'

export function ConfirmDeleteDialog({
  title,
  message,
  isDeleting,
  onConfirm,
  onCancel,
}: {
  title: string
  message: string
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
          {title}
        </p>
        <p className="text-sm text-text">{message}</p>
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
