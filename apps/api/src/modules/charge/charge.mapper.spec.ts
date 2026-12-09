import { earliestFirstMonthFor, firstMonthFor, installmentNumberIn } from './charge.mapper'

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
