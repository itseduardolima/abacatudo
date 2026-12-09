import { dateKey, monthKey, resolveMonthKey, shiftMonthKey } from './timezone'

describe('monthKey / dateKey', () => {
  it('compra às 23h30 do dia 31 (horário de Manaus) não cai no mês seguinte por fuso', () => {
    // 2026-10-01T03:30:00Z = 2026-09-30T23:30:00 em Manaus (UTC-4).
    const purchaseAt = new Date('2026-10-01T03:30:00.000Z')
    expect(monthKey(purchaseAt)).toBe('2026-09')
    expect(dateKey(purchaseAt)).toBe('2026-09-30')
  })

  it('um instante já depois da virada UTC do mês, mas ainda de madrugada em Manaus', () => {
    expect(monthKey(new Date('2026-10-01T03:59:59.999Z'))).toBe('2026-09')
  })

  it('logo depois da meia-noite em Manaus já vira o mês seguinte', () => {
    // 2026-10-01T04:00:00.000Z = 2026-10-01T00:00:00 em Manaus.
    expect(monthKey(new Date('2026-10-01T04:00:00.000Z'))).toBe('2026-10')
    expect(dateKey(new Date('2026-10-01T04:00:00.000Z'))).toBe('2026-10-01')
  })

  it('meio-dia UTC de um dia comum não muda de mês', () => {
    expect(monthKey(new Date('2026-09-15T12:00:00.000Z'))).toBe('2026-09')
  })
})

describe('shiftMonthKey', () => {
  it('desloca pra trás dentro do mesmo ano', () => {
    expect(shiftMonthKey('2026-09', -1)).toBe('2026-08')
    expect(shiftMonthKey('2026-09', -3)).toBe('2026-06')
  })

  it('vira o ano ao cruzar janeiro', () => {
    expect(shiftMonthKey('2026-01', -1)).toBe('2025-12')
    expect(shiftMonthKey('2026-02', -3)).toBe('2025-11')
  })

  it('desloca pra frente', () => {
    expect(shiftMonthKey('2026-11', 2)).toBe('2027-01')
  })

  it('delta zero devolve o mesmo mês', () => {
    expect(shiftMonthKey('2026-09', 0)).toBe('2026-09')
  })

  it('rejeita uma chave de mês em formato inválido', () => {
    expect(() => shiftMonthKey('2026-9', -1)).toThrow('monthKey inválido')
  })
})

describe('resolveMonthKey', () => {
  it('aceita AAAA-MM e recusa o resto', () => {
    expect(resolveMonthKey('2026-12')).toBe('2026-12')
    expect(() => resolveMonthKey('2026-13')).toThrow('Mês inválido')
    expect(() => resolveMonthKey('dez')).toThrow('Mês inválido')
  })

  it('sem mês usa o mês atual em America/Manaus', () => {
    expect(resolveMonthKey()).toBe(monthKey(new Date()))
  })
})
