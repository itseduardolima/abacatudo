'use client'

import { BankAvatar } from '@/components/finance/BankAvatar'
import { MoneyText } from '@/components/finance/MoneyText'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { ConfirmDeleteDialog } from '@/components/ui/ConfirmDeleteDialog'
import { DateField } from '@/components/ui/DateField'
import { BackIcon, IconButton } from '@/components/ui/IconButton'
import { InlineAlert } from '@/components/ui/InlineAlert'
import { MoneyInput } from '@/components/ui/MoneyInput'
import { Skeleton } from '@/components/ui/Skeleton'
import { formatLongDate, formatMonthName } from '@/lib/utils/format-month'
import { formatMoney, maskMoneyInput } from '@/lib/utils/format-money'
import { PaymentList } from './payment-list'
import { useInvoicePaymentsPage } from './use-invoice-payments-page'

export function InvoicePaymentsView({ accountId, month }: { accountId: string; month: string }) {
  const page = useInvoicePaymentsPage(accountId, month)
  const { invoice } = page
  const paidWidth =
    invoice && invoice.totalCents > 0 ? Math.min((invoice.paidCents / invoice.totalCents) * 100, 100) : 0

  return (
    <main className="mx-auto flex min-h-screen max-w-[420px] flex-col px-4 pb-28 pt-8 md:pb-10">
      <div className="flex items-center gap-3">
        <IconButton href="/" aria-label="Voltar para o início">
          <BackIcon />
        </IconButton>
        <h1 className="display-number text-[2rem] text-ink">Pagamentos</h1>
      </div>

      {page.loadError && (
        <div className="mt-6">
          <InlineAlert>{page.loadError}</InlineAlert>
        </div>
      )}

      {page.isLoading && (
        <div aria-hidden className="mt-8 flex flex-col gap-3">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-12 w-40" />
          <Skeleton className="h-11" />
        </div>
      )}

      {invoice && (
        <>
          <div className="mt-6 flex items-center gap-2.5">
            <BankAvatar
              bankLogo={invoice.bankLogo}
              fallbackInitial={invoice.accountName.charAt(0).toUpperCase()}
              size={28}
            />
            <p className="text-sm text-text">
              <span className="font-semibold text-ink">{invoice.accountName}</span>, fatura de {formatMonthName(month)}
            </p>
          </div>

          <section aria-label="Resumo" className="mt-5">
            <p className="display-number text-[2.75rem]">
              <MoneyText cents={invoice.paidCents} className="!text-ink" />
            </p>
            <p className="mt-1 text-sm text-text">
              pago de <MoneyText cents={invoice.totalCents} />
            </p>
            {page.fromChargesCents > 0 && (
              <p className="mt-1 text-sm text-muted">
                <MoneyText cents={page.fromChargesCents} className="!font-medium !text-muted" /> vieram do Não é meu
              </p>
            )}
            {invoice.totalCents > 0 && (
              <>
                <div className="mt-4 h-1.5 overflow-hidden rounded-pill bg-surface">
                  <div className="h-full rounded-pill bg-primary" style={{ width: `${paidWidth}%` }} />
                </div>
                <div className="mt-3">
                  {invoice.paid ? (
                    <Badge>Fatura paga</Badge>
                  ) : (
                    <p className="text-sm text-text">
                      Falta <MoneyText cents={invoice.remainingCents} />
                    </p>
                  )}
                </div>
              </>
            )}
          </section>

          {invoice.totalCents === 0 && !invoice.archived && (
            <p className="mt-6 text-sm text-muted">Digite o valor da fatura na Início para lançar pagamentos.</p>
          )}

          {invoice.remainingCents > 0 && !invoice.archived && !page.isFormOpen && (
            <Button type="button" onClick={page.openForm} className="mt-8 w-full">
              Novo pagamento
            </Button>
          )}

          {invoice.remainingCents > 0 && !invoice.archived && page.isFormOpen && (
            <form
              aria-label="Novo pagamento"
              className="mt-8 flex flex-col gap-3"
              onSubmit={(event) => {
                event.preventDefault()
                page.add()
              }}
              noValidate
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-ink">Novo pagamento</p>
                <button type="button" onClick={page.closeForm} className="text-sm font-medium text-text">
                  Cancelar
                </button>
              </div>
              <div>
                <MoneyInput
                  label="Valor"
                  name="paymentAmount"
                  value={page.amount}
                  onChange={(event) => page.setAmount(event.target.value)}
                  error={page.amountError ?? undefined}
                />
                {page.suggestions.length > 0 && (
                  <div className="mt-2 flex gap-2">
                    {page.suggestions.map((cents) => (
                      <button
                        key={cents}
                        type="button"
                        aria-label={`Usar ${formatMoney(cents)}`}
                        onClick={() => page.fill(cents)}
                        className="flex-1 whitespace-nowrap rounded-pill border border-surface px-2 py-2 text-sm font-medium tabular-nums text-ink"
                      >
                        {maskMoneyInput(String(cents))}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <DateField
                label="Data"
                value={page.date}
                today={page.today}
                onChange={page.setDate}
                error={page.dateError ?? undefined}
              />
              <Button type="submit" state={page.isAdding ? 'loading' : 'idle'} className="w-full">
                Lançar pagamento
              </Button>
            </form>
          )}

          <section aria-label="Pagamentos" className="mt-8 border-t border-surface pt-6">
            <p className="text-sm font-semibold text-ink">Lançados</p>
            {page.error && (
              <div className="mt-3">
                <InlineAlert>{page.error}</InlineAlert>
              </div>
            )}
            <PaymentList payments={page.payments} onDelete={page.askDelete} />
          </section>
        </>
      )}

      {page.confirming && (
        <ConfirmDeleteDialog
          title="Apagar o pagamento?"
          message={`O pagamento de ${formatMoney(page.confirming.amountCents)} em ${formatLongDate(page.confirming.date)} sai da fatura. Não dá para desfazer.`}
          isDeleting={page.isDeleting}
          onConfirm={page.confirmDelete}
          onCancel={page.cancelDelete}
        />
      )}
    </main>
  )
}
