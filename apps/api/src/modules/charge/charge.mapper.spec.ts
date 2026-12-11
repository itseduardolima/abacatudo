import { earliestFirstMonthFor, filterCharges, firstMonthFor, installmentNumberIn } from './charge.mapper'

describe('installmentNumberIn', () => {
  it('numera a parcela do mês, virando o ano', () => {
    expect(installmentNumberIn('2026-11', 3, '2026-11')).toBe(1)
    expect(installmentNumberIn('2026-11', 3, '2027-01')).toBe(3)
  })

  it('fora do intervalo da compra é null', () => {
    expect(installmentNumberIn('2026-11', 3, '2026-10')).toBeNull()
    expect(installmentNumberIn('2026-11', 3, '2027-02')).toBeNull()
    expect(installmentNumberIn('2026-11', 1, '2026-12')).toBeNull()
  })
})

describe('firstMonthFor / earliestFirstMonthFor', () => {
  it('parcela 3 vista em fevereiro começou em dezembro do ano anterior', () => {
    expect(firstMonthFor('2027-02', 3)).toBe('2026-12')
    expect(firstMonthFor('2027-02', 1)).toBe('2027-02')
  })

  it('a compra mais antiga que ainda pode aparecer no mês', () => {
    expect(earliestFirstMonthFor('2026-12', 48)).toBe('2023-01')
  })
})

describe('filterCharges', () => {
  const ana = { personId: 'p-ana', personName: 'Ana', isSelf: false, paid: false }
  const bia = { personId: 'p-bia', personName: 'Bia', isSelf: false, paid: false }
  const me = { personId: 'p-self', personName: 'Eu', isSelf: true, paid: false }
  const charges = [
    {
      id: 'fone',
      accountId: 'acc-nu',
      accountName: 'Nubank',
      description: 'Fone de ouvido',
      amountCents: 120000,
      splits: [{ ...ana, amountCents: 120000 }],
    },
    {
      id: 'jantar',
      accountId: 'acc-pp',
      accountName: 'PicPay',
      description: 'Jantar',
      amountCents: 9000,
      splits: [
        { ...me, amountCents: 3000 },
        { ...ana, amountCents: 3000 },
        { ...bia, amountCents: 3000 },
      ],
    },
  ]
  const run = (filter: Parameters<typeof filterCharges>[1]) => {
    const result = filterCharges(charges, filter)
    return [result.charges.map((charge) => charge.id), result.totalCents]
  }

  it('sem filtro: tudo, e o total é o Não é meu (sem a fatia do Eu)', () => {
    expect(run({})).toEqual([['fone', 'jantar'], 126000])
  })

  it('cartão: só as anotações dele e o Não é meu delas', () => {
    expect(run({ accountId: 'acc-pp' })).toEqual([['jantar'], 6000])
  })

  it('pessoa: as anotações em que ela está e só as fatias dela', () => {
    expect(run({ personId: 'p-ana' })).toEqual([['fone', 'jantar'], 123000])
    expect(run({ personId: 'p-bia', accountId: 'acc-nu' })).toEqual([[], 0])
  })

  it('busca sem acento, por pessoa e por valor em vários formatos', () => {
    expect(run({ q: 'OUVIDO' })).toEqual([['fone'], 120000])
    expect(run({ q: 'bia' })).toEqual([['jantar'], 6000])
    expect(run({ q: '1.200' })).toEqual([['fone'], 120000])
    expect(run({ q: 'R$ 1200,00' })).toEqual([['fone'], 120000])
    expect(run({ q: '30,00' })).toEqual([['jantar'], 6000])
  })

  it('status: pendentes e recebidos por fatia, com recebido + pendente = total', () => {
    const paid = charges.map((charge) =>
      charge.id === 'jantar'
        ? { ...charge, splits: charge.splits.map((split) => ({ ...split, paid: split.personId === 'p-ana' })) }
        : charge,
    )
    const all = filterCharges(paid, {})
    expect([all.receivedCents, all.pendingCents, all.totalCents]).toEqual([3000, 123000, 126000])
    const received = filterCharges(paid, { status: 'received' })
    expect([received.charges.map((charge) => charge.id), received.totalCents]).toEqual([['jantar'], 3000])
    const pending = filterCharges(paid, { status: 'pending' })
    expect([pending.charges.map((charge) => charge.id), pending.totalCents]).toEqual([['fone', 'jantar'], 123000])
  })
})
