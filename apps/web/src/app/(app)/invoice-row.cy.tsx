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
  paidCents: 0,
  remainingCents: 123456,
  paid: false,
}

describe('InvoiceRow', () => {
  it('mostra o que falta, igual ao app do banco, e abre ao tocar', () => {
    const onOpen = cy.stub().as('open')
    cy.mount(<InvoiceRow invoice={{ ...invoice, paidCents: 23456, remainingCents: 100000 }} onOpen={onOpen} />)
    cy.contains('R$ 1.000,00').should('be.visible')
    cy.contains('R$ 1.234,56').should('not.exist')
    cy.contains('Paga').should('not.exist')
    cy.contains('Meu').should('not.exist')
    cy.get('button').click()
    cy.get('@open').should('have.been.calledOnce')
  })

  it('sem valor pede para digitar', () => {
    cy.mount(<InvoiceRow invoice={{ ...invoice, totalCents: 0, remainingCents: 0 }} onOpen={() => {}} />)
    cy.contains('Digitar valor').should('be.visible')
  })

  it('adiantamento não aparece na linha; quitada mostra o selo', () => {
    cy.mount(<InvoiceRow invoice={{ ...invoice, paidCents: 50000, remainingCents: 73456 }} onOpen={() => {}} />)
    cy.contains('Pago').should('not.exist')
    cy.contains('Paga').should('not.exist')
    cy.mount(
      <InvoiceRow invoice={{ ...invoice, paidCents: 123456, remainingCents: 0, paid: true }} onOpen={() => {}} />,
    )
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
