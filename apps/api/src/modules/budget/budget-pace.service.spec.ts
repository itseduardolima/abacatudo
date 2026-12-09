import type { BudgetMonthService } from './budget-month.service'
import { BudgetPaceService } from './budget-pace.service'
import type { FixedExpenseService } from '../fixed-expense/fixed-expense.service'
import type { InvoiceService } from '../invoice/invoice.service'

function setup({
  incomeCents = 500000,
  mineCents = 100000,
  unpaidInvoicesCents = 0,
  fixedCents = 0,
  unpaidFixedCents = 0,
} = {}) {
  const budgetMonth = {
    getOrCreate: jest.fn().mockResolvedValue({ month: '2026-12', incomeCents }),
  } as unknown as jest.Mocked<BudgetMonthService>
  const invoices = {
    getTotals: jest.fn().mockResolvedValue({
      totalCents: mineCents + 30000,
      notMineCents: 30000,
      mineCents,
      unpaidCents: unpaidInvoicesCents,
      people: [],
    }),
  } as unknown as jest.Mocked<InvoiceService>
  const fixedExpenses = {
    getFigures: jest.fn().mockResolvedValue({ totalCents: fixedCents, unpaidCents: unpaidFixedCents }),
  } as unknown as jest.Mocked<FixedExpenseService>
  return { budgetMonth, invoices, fixedExpenses, service: new BudgetPaceService(budgetMonth, invoices, fixedExpenses) }
}

describe('BudgetPaceService', () => {
  beforeEach(() => jest.useFakeTimers().setSystemTime(new Date('2026-12-15T12:00:00.000Z')))
  afterEach(() => jest.useRealTimers())

  it('teto = renda; gasto = meu + gastos fixos; sobra = teto − gasto', async () => {
    const { service } = setup({ incomeCents: 500000, mineCents: 100000, fixedCents: 150000 })

    const pace = await service.getPace('user-1', '2026-12')

    expect(pace).toMatchObject({
      capCents: 500000,
      cardsMineCents: 100000,
      fixedExpensesCents: 150000,
      spentCents: 250000,
      remainingCents: 250000,
    })
  })

  it('falta pagar = faturas não pagas + fixos não pagos; não muda gasto nem sobra', async () => {
    const { service } = setup({ fixedCents: 150000, unpaidInvoicesCents: 130000, unpaidFixedCents: 10000 })

    const pace = await service.getPace('user-1', '2026-12')

    expect(pace.toPayCents).toBe(140000)
    expect(pace.spentCents).toBe(250000)
  })

  it('Meu negativo (fatura não digitada) conta como zero no gasto; cardsMineCents mostra o real', async () => {
    const { service } = setup({ incomeCents: 500000, mineCents: -30000, fixedCents: 150000 })

    const pace = await service.getPace('user-1', '2026-12')

    expect(pace).toMatchObject({ cardsMineCents: -30000, spentCents: 150000, remainingCents: 350000 })
  })

  it('consulta orçamento, faturas e fixos do mesmo mês e do mesmo usuário', async () => {
    const { budgetMonth, invoices, fixedExpenses, service } = setup()

    await service.getPace('user-2', '2026-11')

    expect(budgetMonth.getOrCreate).toHaveBeenCalledWith('user-2', '2026-11')
    expect(invoices.getTotals).toHaveBeenCalledWith('user-2', '2026-11')
    expect(fixedExpenses.getFigures).toHaveBeenCalledWith('user-2', '2026-11')
  })

  it('sem mês usa o atual; mês inválido é recusado antes de consultar', async () => {
    const { invoices, service } = setup()

    await service.getPace('user-1')
    expect(invoices.getTotals).toHaveBeenCalledWith('user-1', '2026-12')

    await expect(service.getPace('user-1', '2026-13')).rejects.toThrow('Mês inválido')
    expect(invoices.getTotals).toHaveBeenCalledTimes(1)
  })
})
