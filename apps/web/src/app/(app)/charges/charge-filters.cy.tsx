import { ChargeFilters } from './charge-filters'
import { EMPTY_CHARGE_FILTER } from '@/lib/utils/charge-filter'

describe('ChargeFilters', () => {
  it('busca, escolhe cartão e pessoa e limpa', () => {
    cy.mount(
      <ChargeFilters
        filter={{ ...EMPTY_CHARGE_FILTER, accountId: 'acc-pp' }}
        cards={[
          { id: 'acc-nu', name: 'Nubank' },
          { id: 'acc-pp', name: 'PicPay' },
        ]}
        people={[
          { id: 'p-ana', name: 'Ana' },
          { id: 'p-bia', name: 'Bia' },
        ]}
        isFiltering
        onQueryChange={cy.stub().as('query')}
        onCardChange={cy.stub().as('card')}
        onPersonChange={cy.stub().as('person')}
        onStatusChange={cy.stub().as('status')}
        onClear={cy.stub().as('clear')}
      />,
    )
    cy.get('input[aria-label="Buscar"]').type('f')
    cy.get('@query').should('have.been.calledWith', 'f')
    cy.contains('PicPay').should('be.visible')
    cy.contains('Pessoas').should('be.visible')
    cy.get('select[aria-label="Filtrar por cartão"]').select('Nubank', { force: true })
    cy.get('@card').should('have.been.calledWith', 'acc-nu')
    cy.get('select[aria-label="Filtrar por cartão"]').select('Cartões', { force: true })
    cy.get('@card').should('have.been.calledWith', null)
    cy.get('select[aria-label="Filtrar por pessoa"]').select('Bia', { force: true })
    cy.get('@person').should('have.been.calledWith', 'p-bia')
    cy.get('select[aria-label="Filtrar por status"]').select('Recebidos', { force: true })
    cy.get('@status').should('have.been.calledWith', 'received')
    cy.get('[aria-label="Limpar filtros"]').click()
    cy.get('@clear').should('have.been.calledOnce')
  })
})
