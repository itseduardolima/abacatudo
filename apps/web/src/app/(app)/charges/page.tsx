'use client'

import { ChevronRight, Plus } from 'lucide-react'
import Link from 'next/link'
import { ChargeRow } from './charge-row'
import { ChargeFilters } from './charge-filters'
import { ChargeSheet } from './charge-sheet'
import { StatementsSheet } from './statements-sheet'
import { useChargesPage } from './use-charges-page'
import { MoneyText } from '@/components/finance/MoneyText'
import { Button } from '@/components/ui/Button'
import { InlineAlert } from '@/components/ui/InlineAlert'
import { MonthStepper } from '@/components/ui/MonthStepper'
import { Skeleton } from '@/components/ui/Skeleton'
import { formatMonthName } from '@/lib/utils/format-month'

export default function ChargesPage() {
  const page = useChargesPage()
  const { statementsSheet } = page

  return (
    <main className="mx-auto flex min-h-screen max-w-[420px] flex-col gap-5 px-4 pb-44 pt-8 md:pb-28">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-bold text-ink">Não é meu</h1>
        <MonthStepper
          label={formatMonthName(page.month)}
          onPrevious={page.goToPreviousMonth}
          onNext={page.goToNextMonth}
        />
      </div>

      {page.hasCharges && (
        <section className="mt-8">
          <p className="display-number text-[2.75rem]">
            <MoneyText cents={page.totalCents} className="!text-ink" />
          </p>
          <p className="mt-2 text-sm text-text">
            {page.isFiltering ? 'No filtro' : `Total de ${formatMonthName(page.month)}`}
          </p>
          <p className="mt-1 text-sm text-text">
            <MoneyText cents={page.receivedCents} /> recebido, <MoneyText cents={page.pendingCents} /> pendente
          </p>
        </section>
      )}

      <div className="flex items-center justify-between gap-3">
        {page.hasCharges ? (
          <Button size="sm" variant="outline" onClick={statementsSheet.open}>
            Enviar contas
          </Button>
        ) : (
          <span />
        )}
        <Link href="/personal-notes" className="inline-flex items-center gap-0.5 text-sm font-semibold text-text">
          Meus gastos
          <ChevronRight size={16} strokeWidth={2} />
        </Link>
      </div>

      {page.isLoading && (
        <div aria-hidden className="flex flex-col gap-3">
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
        </div>
      )}

      {!page.isLoading && !page.hasCharges && (
        <p className="text-sm text-muted">Ninguém usou seu cartão em {formatMonthName(page.month)}.</p>
      )}

      {page.hasCharges && (
        <ChargeFilters
          filter={page.filter}
          cards={page.filterCards}
          people={page.filterPeople}
          isFiltering={page.isFiltering}
          onQueryChange={page.setQuery}
          onCardChange={page.setCardFilter}
          onPersonChange={page.setPersonFilter}
          onStatusChange={page.setStatusFilter}
          onClear={page.clearFilter}
        />
      )}

      {page.listError && <InlineAlert>{page.listError}</InlineAlert>}

      {page.hasCharges && page.charges.length === 0 && (
        <p className="text-sm text-muted">Nenhuma anotação com esses filtros.</p>
      )}

      {page.charges.length > 0 && (
        <section>
          {page.charges.map((charge) => (
            <ChargeRow
              key={charge.id}
              charge={charge}
              onOpen={() => page.openCharge(charge)}
              onTogglePaid={(personId) => page.togglePaid(charge, personId)}
            />
          ))}
        </section>
      )}

      <div className="pointer-events-none fixed inset-x-0 bottom-24 z-20 mx-auto flex max-w-[420px] justify-end px-4 md:bottom-8">
        <Button onClick={page.openNew} className="pointer-events-auto shadow-xl">
          <Plus size={18} strokeWidth={2} />
          Anotar
        </Button>
      </div>

      {page.isSheetOpen && (
        <ChargeSheet
          isEditing={page.isEditing}
          savedDescription={page.savedDescription}
          form={page.form}
          people={page.people}
          cards={page.cards}
          onChange={page.change}
          onTogglePerson={page.togglePerson}
          onCustomAmountChange={page.changeCustomAmount}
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

      {statementsSheet.isOpen && (
        <StatementsSheet
          statements={statementsSheet.statements}
          isLoading={statementsSheet.isLoading}
          isError={statementsSheet.isError}
          copiedPersonId={statementsSheet.copiedPersonId}
          isTooLongForLink={statementsSheet.isTooLongForLink}
          onSend={statementsSheet.send}
          onCopy={statementsSheet.copy}
          onClose={statementsSheet.close}
        />
      )}
    </main>
  )
}
