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

  it('no mês atual mostra o ritmo com texto, não só cor', () => {
    cy.mount(<MonthHeroCard pace={pace} />)
    cy.contains('OK: no ritmo').should('be.visible')
    cy.contains('por dia até').should('contain.text', 'R$\u00a0156,25')
  })

  it('acima do ritmo e estourado', () => {
    cy.mount(<MonthHeroCard pace={{ ...pace, status: 'OVER_PACE' }} />)
    cy.contains('Atenção: acima do ritmo').should('be.visible')
    cy.mount(<MonthHeroCard pace={{ ...pace, status: 'OVER_PACE', remainingCents: -1000 }} />)
    cy.contains('Estourou').should('be.visible')
    cy.contains('por dia até').should('not.exist')
  })

  it('fora do mês atual não mostra ritmo', () => {
    cy.mount(<MonthHeroCard pace={{ ...pace, month: '2020-01' }} />)
    cy.contains('ritmo').should('not.exist')
    cy.contains('Sobra').should('be.visible')
  })
})
