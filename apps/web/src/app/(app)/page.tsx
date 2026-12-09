'use client'

import Link from 'next/link'
import { FixedExpensesSection } from './fixed-expenses-section'
import { HeroCarousel } from './hero-carousel'
import { HeroSkeleton, InvoicesSkeleton } from './home-skeleton'
import { InvoiceRow } from './invoice-row'
import { InvoiceSheet } from './invoice-sheet'
import { MonthHeroCard } from './month-hero-card'
import { ToPayCard } from './to-pay-card'
import { useHomePage } from './use-home-page'
import { Logo } from '@/components/ui/Logo'
import { MonthStepper } from '@/components/ui/MonthStepper'
import { formatMonthName } from '@/lib/utils/format-month'

export default function HomePage() {
  const home = useHomePage()
  const { summary, pace } = home
  const hasNoCard = summary?.invoices.length === 0

  return (
    <main className="mx-auto flex min-h-screen max-w-[420px] flex-col gap-6 px-4 pb-28 pt-8 md:pb-10">
      <Logo height={32} />

      {home.isLoading && (
        <>
          <HeroSkeleton />
          <InvoicesSkeleton />
        </>
      )}

      {!home.isLoading && hasNoCard && (
        <section className="rounded-card bg-canvas px-5 py-6 shadow-hair">
          <p className="text-lg font-bold text-ink">Nenhum cartão ainda</p>
          <p className="mt-1 text-sm text-muted">Cadastre seus cartões para digitar o total de cada fatura.</p>
          <Link
            href="/accounts"
            className="mt-4 inline-flex min-h-control items-center rounded-pill bg-primary px-6 font-medium text-primary-ink"
          >
            Adicionar cartão
          </Link>
        </section>
      )}

      {!home.isLoading && summary && pace && !hasNoCard && (
        <>
          <HeroCarousel
            cards={[
              { key: 'mine', content: <MonthHeroCard pace={pace} /> },
              { key: 'to-pay', content: <ToPayCard cents={pace.toPayCents} month={pace.month} /> },
            ]}
          />
          <MonthStepper
            fullWidth
            label={formatMonthName(home.month)}
            onPrevious={home.goToPreviousMonth}
            onNext={home.goToNextMonth}
          />
          {summary.mineCents < 0 && (
            <p className="text-sm text-muted">
              O &quot;Meu&quot; ficou negativo: digite o total das faturas de {formatMonthName(home.month)}.
            </p>
          )}

          <section>
            <h2 className="text-lg font-bold text-ink">Faturas</h2>
            <div className="mt-1">
              {summary.invoices.map((invoice) => (
                <InvoiceRow key={invoice.accountId} invoice={invoice} onOpen={() => home.openInvoice(invoice)} />
              ))}
            </div>
          </section>

          {home.fixedExpenses.length > 0 && (
            <FixedExpensesSection
              expenses={home.fixedExpenses}
              pendingIds={home.pendingIds}
              error={home.paidError}
              onToggle={(id, paid) => void home.togglePaid(id, paid)}
            />
          )}
        </>
      )}

      {home.editing && (
        <InvoiceSheet
          invoice={home.editing}
          month={home.month}
          total={home.total}
          paid={home.paid}
          onTotalChange={home.setTotal}
          onPaidChange={home.setPaid}
          onSave={() => void home.saveInvoice()}
          onClose={home.closeInvoice}
          isSaving={home.isSavingInvoice}
          error={home.invoiceError}
        />
      )}
    </main>
  )
}
