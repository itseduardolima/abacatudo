'use client'

import { Plus } from 'lucide-react'
import { PersonalNoteFilters } from './personal-note-filters'
import { PersonalNoteRow } from './personal-note-row'
import { PersonalNoteSheet } from './personal-note-sheet'
import { usePersonalNotesPage } from './use-personal-notes-page'
import { MoneyText } from '@/components/finance/MoneyText'
import { Button } from '@/components/ui/Button'
import { InlineAlert } from '@/components/ui/InlineAlert'
import { MonthStepper } from '@/components/ui/MonthStepper'
import { Skeleton } from '@/components/ui/Skeleton'
import { formatMonthName } from '@/lib/utils/format-month'

export default function PersonalNotesPage() {
  const page = usePersonalNotesPage()

  return (
    <main className="mx-auto flex min-h-screen max-w-[420px] flex-col px-4 pb-44 pt-8 md:pb-28">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-bold text-ink">Meus gastos</h1>
        <MonthStepper
          label={formatMonthName(page.month)}
          onPrevious={page.goToPreviousMonth}
          onNext={page.goToNextMonth}
        />
      </div>

      {page.hasNotes && (
        <section className="mt-8">
          <p className="display-number text-[2.75rem]">
            <MoneyText cents={page.totalCents} className="!text-ink" />
          </p>
          <p className="mt-3 text-sm text-text">
            {page.isFiltering && 'No filtro: '}
            <MoneyText cents={page.unpaidCents} /> não pago, <MoneyText cents={page.paidCents} /> pago
          </p>
        </section>
      )}

      {page.loadError && (
        <div className="mt-6">
          <InlineAlert>{page.loadError}</InlineAlert>
        </div>
      )}

      {page.isLoading && (
        <div aria-hidden className="mt-8 flex flex-col gap-3">
          <Skeleton className="h-10 w-40" />
          <Skeleton className="h-11" />
          <Skeleton className="h-10" />
          <Skeleton className="h-10" />
        </div>
      )}

      {!page.isLoading && !page.hasNotes && !page.loadError && (
        <div className="mt-16 flex flex-col items-start gap-1">
          <p className="font-semibold text-ink">Nada anotado em {formatMonthName(page.month)}.</p>
          <p className="text-sm text-text">Toque em Anotar para registrar um gasto.</p>
        </div>
      )}

      {page.hasNotes && (
        <div className="mt-7">
          <PersonalNoteFilters
            filter={page.filter}
            month={page.month}
            today={page.today}
            onChange={page.changeFilter}
          />
        </div>
      )}

      {page.hasNotes && page.notes.length === 0 && !page.isLoading && (
        <p className="mt-8 text-sm text-text">Nenhum gasto com esses filtros.</p>
      )}

      {page.groups.map((group) => (
        <section key={group.date} className="mt-6">
          <h2 className="mb-1 text-xs font-medium text-muted">{group.label}</h2>
          {group.notes.map((note) => (
            <PersonalNoteRow
              key={note.id}
              note={note}
              onOpen={() => page.openNote(note)}
              onTogglePaid={() => page.togglePaid(note)}
            />
          ))}
        </section>
      ))}

      <div className="pointer-events-none fixed inset-x-0 bottom-24 z-20 mx-auto flex max-w-[420px] justify-end px-4 md:bottom-8">
        <Button onClick={page.openNew} className="pointer-events-auto shadow-xl">
          <Plus size={18} strokeWidth={2} />
          Anotar
        </Button>
      </div>

      {page.isSheetOpen && (
        <PersonalNoteSheet
          isEditing={page.isEditing}
          savedDescription={page.savedDescription}
          cards={page.cards}
          today={page.today}
          form={page.form}
          onChange={page.change}
          onSave={page.save}
          onDelete={page.askDelete}
          onConfirmDelete={page.remove}
          onCancelDelete={page.cancelDelete}
          onClose={page.close}
          isSaving={page.isSaving}
          isDeleting={page.isDeleting}
          confirmingDelete={page.confirmingDelete}
          fieldErrors={page.fieldErrors}
          error={page.error}
        />
      )}
    </main>
  )
}
