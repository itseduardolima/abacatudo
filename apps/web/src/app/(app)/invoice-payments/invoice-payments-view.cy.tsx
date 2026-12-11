import type { Invoice, InvoicePaymentsResponse } from '@gastos/shared'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { InvoicePaymentsView } from './invoice-payments-view'

const accountId = '00000000-0000-4000-8000-000000000001'

const invoice: Invoice = {
  accountId,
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

const withPayments: InvoicePaymentsResponse = {
  invoice,
  suggestedCents: [5000, 10000, 20000, 80000],
  fromChargesCents: 0,
  payments: [
    { id: '00000000-0000-4000-8000-0000000000a1', date: '2026-12-09', amountCents: 50000, charge: null },
    { id: '00000000-0000-4000-8000-0000000000a2', date: '2026-12-05', amountCents: 70000, charge: null },
  ],
}

function mountView() {
  cy.mount(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <InvoicePaymentsView accountId={accountId} month="2026-12" />
    </QueryClientProvider>,
  )
}

describe('InvoicePaymentsView', () => {
  beforeEach(() => {
    cy.intercept('GET', `/api/invoices/${accountId}/payments?month=2026-12`, withPayments).as('list')
  })

  it('lista os pagamentos e mostra quanto falta', () => {
    mountView()
    cy.wait('@list')
    cy.contains('Nubank').should('be.visible')
    cy.get('[aria-label=Resumo]').should('contain.text', 'R$ 1.200,00').and('contain.text', 'Falta R$ 800,00')
    cy.get('[aria-label=Pagamentos] li').should('have.length', 2)
    cy.get('[aria-label=Pagamentos] li').first().find('[aria-label*="9 de dezembro"]').should('contain.text', 'dez')
  })

  it('lança um pagamento com valor e data', () => {
    cy.intercept('POST', `/api/invoices/${accountId}/payments?month=2026-12`, {
      invoice: { ...invoice, paidCents: 150000, remainingCents: 50000 },
      suggestedCents: [5000, 10000, 20000, 50000],
      fromChargesCents: 0,
      payments: [
        { id: '00000000-0000-4000-8000-0000000000a3', date: '2026-12-10', amountCents: 30000, charge: null },
        ...withPayments.payments,
      ],
    }).as('add')
    mountView()
    cy.contains('button', 'Novo pagamento').click()
    cy.get('input[name=paymentAmount]').type('30000')
    cy.contains('button', 'Lançar pagamento').click()
    cy.wait('@add').its('request.body').should('deep.include', { amountCents: 30000 })
    cy.get('[aria-label=Pagamentos] li').should('have.length', 3)
    cy.get('form[aria-label="Novo pagamento"]').should('not.exist')
    cy.contains('button', 'Novo pagamento').should('be.visible')
  })

  it('o formulário só aparece ao tocar em "Novo pagamento" e "Cancelar" fecha', () => {
    mountView()
    cy.wait('@list')
    cy.get('form[aria-label="Novo pagamento"]').should('not.exist')
    cy.contains('button', 'Novo pagamento').click()
    cy.get('input[name=paymentAmount]').type('30000')
    cy.contains('button', 'Cancelar').click()
    cy.get('form[aria-label="Novo pagamento"]').should('not.exist')
    cy.contains('button', 'Novo pagamento').click()
    cy.get('input[name=paymentAmount]').should('have.value', '')
  })

  it('as sugestões vêm da API, preenchem o valor e o pagamento só sai ao lançar', () => {
    cy.intercept('POST', `/api/invoices/${accountId}/payments?month=2026-12`, {
      invoice: { ...invoice, paidCents: 200000, remainingCents: 0, paid: true },
      suggestedCents: [],
      fromChargesCents: 0,
      payments: withPayments.payments,
    }).as('rest')
    mountView()
    cy.contains('button', 'Novo pagamento').click()
    cy.get('[aria-label^="Usar "]').should('have.length', 4).first().should('contain.text', '50,00')
    cy.get('[aria-label^="Usar "]').last().click()
    cy.get('input[name=paymentAmount]').should('have.value', '800,00')
    cy.contains('button', 'Lançar pagamento').click()
    cy.wait('@rest').its('request.body.amountCents').should('eq', 80000)
    cy.contains('Fatura paga').should('be.visible')
    cy.contains('button', 'Novo pagamento').should('not.exist')
  })

  it('erro da API do pagamento aparece embaixo do valor', () => {
    cy.intercept('POST', `/api/invoices/${accountId}/payments?month=2026-12`, {
      statusCode: 422,
      body: {
        statusCode: 422,
        code: 'PAYMENT_ABOVE_REMAINING',
        message: 'O pagamento passa do que falta da fatura (R$ 800,00).',
        details: { field: 'amountCents' },
      },
    })
    mountView()
    cy.contains('button', 'Novo pagamento').click()
    cy.get('input[name=paymentAmount]').type('90000')
    cy.contains('button', 'Lançar pagamento').click()
    cy.get('input[aria-invalid=true]').should('exist')
    cy.contains('O pagamento passa do que falta da fatura (R$ 800,00).').should('be.visible')
  })

  it('apagar pede confirmação', () => {
    cy.intercept('DELETE', '/api/invoices/payments/*', {
      invoice,
      suggestedCents: [],
      fromChargesCents: 0,
      payments: [withPayments.payments[1]!],
    }).as('delete')
    mountView()
    cy.get('[aria-label^="Apagar pagamento de"]').first().click()
    cy.contains('Apagar o pagamento?').should('be.visible')
    cy.contains('[role=alertdialog] button', 'Apagar').click()
    cy.wait('@delete')
    cy.get('[aria-label=Pagamentos] li').should('have.length', 1)
  })

  it('pagamento do Não é meu mostra de quem veio, sem lixeira, e o resumo diz quanto veio de lá', () => {
    cy.intercept('GET', `/api/invoices/${accountId}/payments?month=2026-12`, {
      ...withPayments,
      fromChargesCents: 3000,
      payments: [
        {
          id: '00000000-0000-4000-8000-0000000000a4',
          date: '2026-12-11',
          amountCents: 3000,
          charge: { personName: 'Ana', description: 'Jantar', installmentNumber: 3, installmentTotal: 10 },
        },
        ...withPayments.payments,
      ],
    }).as('fromCharge')
    mountView()
    cy.wait('@fromCharge')
    cy.get('[aria-label=Resumo]').should('contain.text', 'vieram do Não é meu')
    cy.get('[aria-label=Pagamentos] li')
      .first()
      .should('contain.text', 'Ana · Jantar 3/10')
      .and('contain.text', 'A')
      .find('[aria-label^="Apagar pagamento de"]')
      .should('not.exist')
    cy.get('[aria-label^="Apagar pagamento de"]').should('have.length', 2)
  })
})
