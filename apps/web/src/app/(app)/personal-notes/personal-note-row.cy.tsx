import { PersonalNoteRow } from './personal-note-row'
import type { PersonalNote } from '@gastos/shared'

const note: PersonalNote = {
  id: 'n-1',
  accountId: 'card-nu',
  accountName: 'Nubank',
  bankLogo: 'nubank',
  description: 'Mercado',
  amountCents: 45990,
  installmentNumber: 1,
  installmentTotal: 1,
  date: '2026-12-05',
  paid: false,
}

describe('PersonalNoteRow', () => {
  it('marca como pago pelo círculo e abre a edição pela linha', () => {
    cy.mount(<PersonalNoteRow note={note} onOpen={cy.stub().as('open')} onTogglePaid={cy.stub().as('toggle')} />)
    cy.get('[aria-label="Marcar Mercado como pago"]').should('have.attr', 'aria-pressed', 'false').click()
    cy.get('@toggle').should('have.been.calledOnce')
    cy.contains('Mercado').click()
    cy.get('@open').should('have.been.calledOnce')
  })

  it('pago aparece marcado', () => {
    cy.mount(<PersonalNoteRow note={{ ...note, paid: true }} onOpen={cy.stub()} onTogglePaid={cy.stub()} />)
    cy.get('[aria-label="Desmarcar Mercado como pago"]').should('have.attr', 'aria-pressed', 'true')
    cy.get('span.tabular-nums').should('have.css', 'color', 'rgb(106, 108, 106)')
  })

  it('mostra o cartão e a parcela quando é parcelado', () => {
    cy.mount(
      <PersonalNoteRow
        note={{ ...note, installmentNumber: 3, installmentTotal: 10 }}
        onOpen={cy.stub()}
        onTogglePaid={cy.stub()}
      />,
    )
    cy.contains('Nubank · 3/10').should('be.visible')
  })
})
