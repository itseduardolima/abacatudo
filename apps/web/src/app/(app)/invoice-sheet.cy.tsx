import type { Invoice } from '@gastos/shared'
import { InvoiceSheet } from './invoice-sheet'

const invoice: Invoice = {
  accountId: '00000000-0000-4000-8000-000000000001',
  accountName: 'Nubank',
  bankLogo: null,
  archived: false,
  totalCents: 200000,
  notMineCents: 0,
  mineCents: 200000,
  paidCents: 120000,
  remainingCents: 80000,
  paid: false,
}

function mountSheet(props: { invoice?: Invoice; bankValueError?: string | null } = {}) {
  cy.mount(
    <InvoiceSheet
      invoice={props.invoice ?? invoice}
      month="2026-12"
      bankValue="800,00"
      onBankValueChange={cy.stub().as('bankValue')}
      bankValueError={props.bankValueError ?? null}
      onSave={cy.stub().as('save')}
      onClose={cy.stub().as('close')}
      isSaving={false}
      error={null}
    />,
  )
}

describe('InvoiceSheet', () => {
  it('pede o valor do app do banco e mostra o pago e o total das compras', () => {
    mountSheet()
    cy.contains('label', 'Valor no app do banco').should('be.visible')
    cy.get('input[name=invoiceBankValue]').should('have.value', '800,00')
    cy.contains('Lance em Pagamentos').should('be.visible')
    cy.contains('p', 'Pago').parent().should('contain.text', 'R$\u00a01.200,00')
    cy.contains('p', 'Total das compras').parent().should('contain.text', 'R$\u00a02.000,00')
    cy.contains('a', 'Pagamentos').should(
      'have.attr',
      'href',
      '/invoice-payments?account=00000000-0000-4000-8000-000000000001&month=2026-12',
    )
  })

  it('fatura quitada mostra o selo no lugar do total das compras', () => {
    mountSheet({ invoice: { ...invoice, paidCents: 200000, remainingCents: 0, paid: true } })
    cy.contains('Fatura paga').should('be.visible')
    cy.contains('p', 'Total das compras').should('not.exist')
  })

  it('salva o valor e mostra o erro da API embaixo do campo', () => {
    mountSheet({ bankValueError: 'O valor não pode ser negativo.' })
    cy.contains('O valor não pode ser negativo.').should('be.visible')
    cy.contains('button', 'Salvar').click()
    cy.get('@save').should('have.been.calledOnce')
  })

  it('fecha pelo botão do cabeçalho', () => {
    mountSheet()
    cy.get('header button[aria-label=Fechar]').click()
    cy.get('@close').should('have.been.calledOnce')
  })
})
