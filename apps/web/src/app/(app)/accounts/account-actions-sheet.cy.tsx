import type { Account } from '@gastos/shared'
import { AccountActionsSheet } from './account-actions-sheet'

const account: Account = {
  id: '00000000-0000-4000-8000-000000000001',
  name: 'Cartão Teste',
  bankLogo: null,
  archivedAt: null,
  createdAt: '2026-12-01T12:00:00.000Z',
}

describe('AccountActionsSheet', () => {
  it('só tem nome, logo e arquivar, sem fechamento e vencimento', () => {
    cy.mount(
      <AccountActionsSheet
        account={account}
        onRename={cy.stub().as('rename')}
        onPickLogo={cy.stub().as('logo')}
        onArchive={cy.stub().as('archive')}
        onClose={cy.stub()}
      />,
    )
    cy.contains('Fechamento').should('not.exist')
    cy.contains('as faturas já digitadas continuam nos meses delas').should('be.visible')
    cy.contains('button', 'Editar nome').click()
    cy.get('@rename').should('have.been.calledOnce')
    cy.contains('button', 'Logo do banco').click()
    cy.get('@logo').should('have.been.calledOnce')
    cy.contains('button', 'Arquivar cartão').click()
    cy.get('@archive').should('have.been.calledOnce')
  })
})
