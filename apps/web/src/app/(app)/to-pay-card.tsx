import { MoneyText } from '@/components/finance/MoneyText'

export function ToPayCard({ cents }: { cents: number }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-card bg-canvas px-5 py-4 shadow-hair">
      <div>
        <p className="font-semibold text-ink">Falta pagar</p>
        <p className="text-xs text-muted">Faturas e gastos fixos ainda não pagos</p>
      </div>
      <MoneyText cents={cents} className="text-xl" />
    </div>
  )
}
