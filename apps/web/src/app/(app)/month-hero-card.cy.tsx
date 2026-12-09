import type { BudgetPace } from '@gastos/shared'
import { MonthHeroCard } from './month-hero-card'
import { currentMonthKey } from '@/lib/utils/format-month'

const pace: BudgetPace = {
  month: currentMonthKey(),
  capCents: 500000,
  spentCents: 250000,
  cardsMineCents: 100000,
  fixedExpensesCents: 150000,
  remainingCents: 250000,
  toPayCents: 0,
  daysInMonth: 31,
  daysElapsed: 15,
  daysRemaining: 16,
  expectedByNowCents: 241935,
  diffCents: -8065,
  status: 'ON_TRACK',
  perDayRemainingCents: 15625,
}

describe('MonthHeroCard', () => {
  it('mostra o Meu, os fixos, o gasto sobre a renda e a sobra', () => {
    cy.mount(<MonthHeroCard pace={pace} />)
    cy.contains('R$ 1.000,00').should('be.visible')
    cy.contains('R$ 1.500,00').should('be.visible')
    cy.contains('de renda').should('contain.text', 'R$\u00a02.500,00').and('contain.text', 'R$\u00a05.000,00')
    cy.get('[data-testid="spent-bar"]').should('have.attr', 'style', 'width: 50%;')
  })

  it('não mostra ritmo nem valor por dia', () => {
    cy.mount(<MonthHeroCard pace={{ ...pace, status: 'OVER_PACE' }} />)
    cy.contains('ritmo').should('not.exist')
    cy.contains('por dia').should('not.exist')
    cy.contains('Sobra').should('be.visible')
  })
})
