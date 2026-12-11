import type { Charge } from '@gastos/shared'
import { ChargeRow } from './charge-row'

const base: Charge = {
  id: '00000000-0000-4000-8000-000000000001',
  accountId: '00000000-0000-4000-8000-000000000002',
  accountName: 'Nubank',
  bankLogo: null,
  description: 'Jantar',
  amountCents: 9000,
  installmentNumber: 3,
  installmentTotal: 10,
  splits: [
    { personId: 'p-me', personName: 'Eu', isSelf: true, amountCents: 3000, paid: false },
    { personId: 'p-ana', personName: 'Ana', isSelf: false, amountCents: 3000, paid: true },
    { personId: 'p-bia', personName: 'Bia', isSelf: false, amountCents: 3000, paid: false },
  ],
}

describe('ChargeRow', () => {
  it('compra dividida: um chip por pessoa, e tocar marca ou desmarca aquela pessoa', () => {
    cy.mount(<ChargeRow charge={base} onOpen={cy.stub().as('open')} onTogglePaid={cy.stub().as('toggle')} />)
    cy.get('[aria-label^="Desmarcar Ana"]').should('have.attr', 'aria-pressed', 'true')
    cy.get('[aria-label^="Marcar Bia"]').should('have.attr', 'aria-pressed', 'false').click()
    cy.get('@toggle').should('have.been.calledWith', 'p-bia')
    cy.get('[aria-label^="Marcar Eu"]').should('not.exist')
    cy.contains('Jantar').click()
    cy.get('@open').should('have.been.calledOnce')
  })

  it('compra de uma pessoa: um círculo; paga fica cinza', () => {
    const single: Charge = {
      ...base,
      splits: [{ personId: 'p-ana', personName: 'Ana', isSelf: false, amountCents: 9000, paid: true }],
    }
    cy.mount(<ChargeRow charge={single} onOpen={cy.stub()} onTogglePaid={cy.stub().as('toggle')} />)
    cy.contains('Nubank · 3/10 · Ana').should('be.visible')
    cy.contains('span', 'Jantar').should('have.class', 'text-muted')
    cy.get('[aria-label^="Desmarcar Ana"]').click()
    cy.get('@toggle').should('have.been.calledWith', 'p-ana')
  })
})
