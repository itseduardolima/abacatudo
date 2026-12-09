import { MoneyText } from '@/components/finance/MoneyText'
import { formatMonthName } from '@/lib/utils/format-month'

export function ToPayCard({ cents, month }: { cents: number; month: string }) {
  return (
    <div className="flex h-full flex-col rounded-card-lg bg-inverse px-5 py-6 text-on-inverse">
      <p className="text-xs text-on-inverse-muted">Falta pagar em {formatMonthName(month)}</p>
      <p className="display-number mt-3 text-[2.75rem] text-on-inverse-accent">
        <MoneyText cents={cents} className="!text-on-inverse-accent" />
      </p>
      <p className="mt-1 text-xs text-on-inverse-muted">Sua parte das faturas e os gastos fixos ainda não pagos</p>
    </div>
  )
}
