import type { BudgetPace } from '@gastos/shared'
import { MoneyText } from '@/components/finance/MoneyText'
import { currentMonthKey, formatLastDayOfMonth, formatMonthName } from '@/lib/utils/format-month'

function paceLabel(pace: BudgetPace): string {
  if (pace.remainingCents < 0) return 'Estourou'
  return pace.status === 'OVER_PACE' ? 'Atenção: acima do ritmo' : 'OK: no ritmo'
}

export function MonthHeroCard({ pace }: { pace: BudgetPace }) {
  const isCurrent = pace.month === currentMonthKey()
  const spentPercent = pace.capCents > 0 ? Math.min((pace.spentCents / pace.capCents) * 100, 100) : 0

  return (
    <div className="rounded-card-lg bg-inverse px-5 py-6 text-on-inverse">
      <p className="text-xs text-on-inverse-muted">Meu em {formatMonthName(pace.month)}</p>
      <p className="display-number mt-3 text-[2.75rem] text-on-inverse-accent">
        <MoneyText cents={pace.cardsMineCents} className="!text-on-inverse-accent" />
      </p>
      <p className="mt-1 text-xs text-on-inverse-muted">
        + <MoneyText cents={pace.fixedExpensesCents} className="!text-on-inverse" /> de gastos fixos
      </p>

      <div className="mt-6 h-3.5 rounded-pill bg-on-inverse-hairline">
        <div
          data-testid="spent-bar"
          className="h-full rounded-pill bg-on-inverse-accent"
          style={{ width: `${spentPercent}%` }}
        />
      </div>
      <p className="mt-2.5 text-xs text-on-inverse-muted">
        <MoneyText cents={pace.spentCents} className="!text-on-inverse" /> de{' '}
        <MoneyText cents={pace.capCents} className="!text-on-inverse" /> de renda
      </p>

      <div className="my-4 h-px bg-on-inverse-hairline" />
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-sm text-on-inverse-muted">Sobra</p>
          <p className="text-xl font-bold">
            <MoneyText cents={pace.remainingCents} className="!text-on-inverse" />
          </p>
        </div>
        {isCurrent && (
          <div className="text-right">
            <p className="text-sm font-semibold text-on-inverse">{paceLabel(pace)}</p>
            {pace.remainingCents > 0 && (
              <p className="text-xs text-on-inverse-muted">
                <MoneyText cents={pace.perDayRemainingCents} className="!text-on-inverse" /> por dia até{' '}
                {formatLastDayOfMonth(pace.month)}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
