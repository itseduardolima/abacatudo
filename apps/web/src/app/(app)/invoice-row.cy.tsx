import type { Invoice } from '@gastos/shared'
import { InvoiceRow } from './invoice-row'

const invoice: Invoice = {
  accountId: '00000000-0000-4000-8000-000000000001',
  accountName: 'Cartão Teste',
  bankLogo: null,
  archived: false,
  totalCents: 123456,
  notMineCents: 0,
  mineCents: 123456,
  paidAt: null,
}

describe('InvoiceRow', () => {
  it('mostra o total digitado e abre ao tocar', () => {
    const onOpen = cy.stub().as('open')
    cy.mount(<InvoiceRow invoice={invoice} onOpen={onOpen} />)
    cy.contains('R$ 1.234,56').should('be.visible')
    cy.contains('Paga').should('not.exist')
    cy.contains('Meu').should('not.exist')
    cy.get('button').click()
    cy.get('@open').should('have.been.calledOnce')
  })

  it('sem total pede para digitar; paga mostra o selo', () => {
    cy.mount(
      <InvoiceRow invoice={{ ...invoice, totalCents: 0, paidAt: '2026-12-09T12:00:00.000Z' }} onOpen={() => {}} />,
    )
    cy.contains('Digitar total').should('be.visible')
    cy.contains('Paga').should('be.visible')
  })

  it('com anotação no cartão mostra o meu daquele cartão', () => {
    cy.mount(<InvoiceRow invoice={{ ...invoice, notMineCents: 23456, mineCents: 100000 }} onOpen={() => {}} />)
    cy.contains('Meu').should('contain.text', 'R$\u00a01.000,00')
  })

  it('cartão arquivado mostra o aviso e não abre para editar', () => {
    cy.mount(<InvoiceRow invoice={{ ...invoice, archived: true }} onOpen={() => {}} />)
    cy.contains('Arquivado').should('be.visible')
    cy.get('button').should('be.disabled')
  })
})
