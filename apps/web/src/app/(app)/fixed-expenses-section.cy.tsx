import type { FixedExpense } from '@gastos/shared'
import { FixedExpensesSection } from './fixed-expenses-section'

const expenses: FixedExpense[] = [
  {
    id: 'fe-1',
    name: 'Aluguel',
    amountCents: 150000,
    paid: true,
    archivedAt: null,
    createdAt: '2026-12-01T12:00:00.000Z',
  },
  {
    id: 'fe-2',
    name: 'Internet',
    amountCents: 10000,
    paid: false,
    archivedAt: null,
    createdAt: '2026-12-01T12:00:00.000Z',
  },
]

describe('FixedExpensesSection', () => {
  it('conta os pagos e marca/desmarca', () => {
    const onToggle = cy.stub().as('toggle')
    cy.mount(<FixedExpensesSection expenses={expenses} pendingIds={new Set()} error={null} onToggle={onToggle} />)
    cy.contains('1 de 2 pagos').should('be.visible')
    cy.get('[aria-label="Aluguel pago"]').should('have.attr', 'aria-checked', 'true').click()
    cy.get('@toggle').should('have.been.calledWith', 'fe-1', false)
    cy.get('[aria-label="Internet pago"]').click()
    cy.get('@toggle').should('have.been.calledWith', 'fe-2', true)
  })

  it('desabilita o que está salvando e mostra o erro da API', () => {
    cy.mount(
      <FixedExpensesSection
        expenses={expenses}
        pendingIds={new Set(['fe-2'])}
        error="Gasto fixo não encontrado."
        onToggle={() => {}}
      />,
    )
    cy.get('[aria-label="Internet pago"]').should('be.disabled')
    cy.get('[role="alert"]').should('contain.text', 'Gasto fixo não encontrado.')
  })
})
