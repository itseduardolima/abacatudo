import type { FixedExpense } from '@gastos/shared'
import { FixedExpenseActionsSheet } from './fixed-expense-actions-sheet'

const expense: FixedExpense = {
  id: 'fe-1',
  name: 'Aluguel',
  amountCents: 150000,
  paid: false,
  archivedAt: null,
  createdAt: '2026-12-01T12:00:00.000Z',
}

describe('FixedExpenseActionsSheet', () => {
  it('edita e remove sem falar de quinzena', () => {
    cy.mount(
      <FixedExpenseActionsSheet
        expense={expense}
        onEdit={cy.stub().as('edit')}
        onRemove={cy.stub().as('remove')}
        onClose={cy.stub()}
      />,
    )
    cy.contains('quinzena').should('not.exist')
    cy.contains('Aluguel').should('be.visible')
    cy.get('button')
      .contains(/editar/i)
      .click()
    cy.get('@edit').should('have.been.calledOnce')
    cy.get('button')
      .contains(/remover/i)
      .click()
    cy.get('@remove').should('have.been.calledOnce')
  })
})
