import type { Invoice } from '@gastos/shared'
import {
  buildStatements,
  computeMonth,
  formatBrl,
  notMineByAccount,
  paymentSuggestions,
  type MonthCharge,
} from './invoice.mapper'

function invoice(totalCents: number, paidCents = 0): Invoice {
  return {
    accountId: 'a',
    accountName: 'Nubank',
    bankLogo: null,
    archived: false,
    totalCents,
    notMineCents: 0,
    mineCents: totalCents,
    paidCents,
    remainingCents: Math.max(totalCents - paidCents, 0),
    paid: totalCents > 0 && paidCents >= totalCents,
  }
}

const ana = { personId: 'p-ana', personName: 'Ana', isSelf: false, paid: false }
const bia = { personId: 'p-bia', personName: 'Bia', isSelf: false, paid: false }
const me = { personId: 'p-self', personName: 'Eu', isSelf: true, paid: false }

const charges: MonthCharge[] = [
  {
    accountId: 'acc-nu',
    description: 'Mercado',
    installmentNumber: 1,
    installmentTotal: 1,
    splits: [{ ...ana, amountCents: 5000 }],
  },
  {
    accountId: 'acc-bb',
    description: 'Jantar',
    installmentNumber: 1,
    installmentTotal: 1,
    splits: [
      { ...me, amountCents: 3334 },
      { ...ana, amountCents: 3333 },
      { ...bia, amountCents: 3333 },
    ],
  },
  {
    accountId: 'acc-nu',
    description: 'Tênis',
    installmentNumber: 10,
    installmentTotal: 10,
    splits: [{ ...bia, amountCents: 12000 }],
  },
]

describe('paymentSuggestions', () => {
  it('sugere 50, 100 e 200 reais e o que falta da fatura', () => {
    expect(paymentSuggestions(invoice(200000, 50000))).toEqual([5000, 10000, 20000, 150000])
  })

  it('não sugere valor acima do que falta, não repete e não sugere nada com a fatura paga', () => {
    expect(paymentSuggestions(invoice(200000, 185000))).toEqual([5000, 10000, 15000])
    expect(paymentSuggestions(invoice(200000, 190000))).toEqual([5000, 10000])
    expect(paymentSuggestions(invoice(200000, 200000))).toEqual([])
  })
})

describe('computeMonth', () => {
  it('Fatura = Meu + Não é meu, centavo a centavo, e a fatia do Eu fica no Meu', () => {
    const result = computeMonth([invoice(200000), invoice(50001)], charges)

    expect(result.totalCents).toBe(250001)
    expect(result.notMineCents).toBe(5000 + 3333 + 3333 + 12000)
    expect(result.mineCents + result.notMineCents).toBe(result.totalCents)
    expect(result.people).toEqual([
      { personId: 'p-ana', personName: 'Ana', amountCents: 8333 },
      { personId: 'p-bia', personName: 'Bia', amountCents: 15333 },
    ])
  })

  it('falta pagar não soma as faturas já pagas', () => {
    expect(computeMonth([invoice(1000, 1000), invoice(700)], []).unpaidCents).toBe(700)
  })

  it('falta pagar conta só o Meu das faturas não pagas, nunca negativo', () => {
    const unpaid = (overrides: Partial<ReturnType<typeof invoice>>) => ({ ...invoice(10000), ...overrides })
    expect(
      computeMonth(
        [
          unpaid({ notMineCents: 3000, mineCents: 7000 }),
          unpaid({ totalCents: 0, notMineCents: 2000, mineCents: -2000 }),
          unpaid({ notMineCents: 1000, mineCents: 9000, paidCents: 10000, remainingCents: 0 }),
        ],
        [],
      ).unpaidCents,
    ).toBe(7000)
  })

  it('adiantamento: falta pagar é o menor entre o Meu e o que falta da fatura', () => {
    const card = (paidCents: number) => ({ ...invoice(200000, paidCents), notMineCents: 50000, mineCents: 150000 })
    expect(computeMonth([card(0)], []).unpaidCents).toBe(150000)
    expect(computeMonth([card(100000)], []).unpaidCents).toBe(100000)
    expect(computeMonth([card(190000)], []).unpaidCents).toBe(10000)
    expect(computeMonth([card(200000)], []).unpaidCents).toBe(0)
  })

  it('sem total digitado o Meu fica negativo, sem esconder', () => {
    expect(computeMonth([], charges).mineCents).toBe(-23666)
  })
})

describe('buildStatements', () => {
  it('uma mensagem por pessoa não-self, com parcela e última', () => {
    const [anaStatement, biaStatement] = buildStatements(charges, '2026-12')

    expect(anaStatement!.text).toBe(
      ['Sua conta de dezembro', 'Mercado: R$ 50,00\nJantar: R$ 33,33', 'Total: R$ 83,33'].join('\n\n'),
    )
    expect(biaStatement!.text).toContain('Tênis: R$ 120,00 (10/10 - última)')
    expect(biaStatement!.totalCents).toBe(15333)
  })

  it('só o pendente entra: fatia paga sai da mensagem e do total', () => {
    const paidMercado = charges.map((charge) =>
      charge.description === 'Mercado'
        ? { ...charge, splits: charge.splits.map((split) => ({ ...split, paid: true })) }
        : charge,
    )
    const anaStatement = buildStatements(paidMercado, '2026-12').find((item) => item.personName === 'Ana')
    expect(anaStatement!.text).not.toContain('Mercado')
    expect(anaStatement!.totalCents).toBe(3333)
  })

  it('ninguém além do Eu: nenhuma mensagem', () => {
    expect(
      buildStatements(
        [
          {
            accountId: 'acc-nu',
            description: 'X',
            installmentNumber: 1,
            installmentTotal: 1,
            splits: [{ ...me, amountCents: 1 }],
          },
        ],
        '2026-12',
      ),
    ).toEqual([])
  })
})

describe('notMineByAccount', () => {
  it('soma só as fatias de terceiros por cartão e fecha com o Não é meu do mês', () => {
    const byAccount = notMineByAccount(charges)

    expect([...byAccount.entries()]).toEqual([
      ['acc-nu', 17000],
      ['acc-bb', 6666],
    ])
    const total = [...byAccount.values()].reduce((sum, cents) => sum + cents, 0)
    expect(total).toBe(computeMonth([], charges).notMineCents)
  })
})

describe('formatBrl', () => {
  it('milhar, centavos e negativo', () => {
    expect(formatBrl(123456789)).toBe('R$ 1.234.567,89')
    expect(formatBrl(5)).toBe('R$ 0,05')
    expect(formatBrl(-100)).toBe('-R$ 1,00')
  })
})
