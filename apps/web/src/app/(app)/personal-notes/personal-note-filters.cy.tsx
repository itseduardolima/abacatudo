import { PersonalNoteFilters } from './personal-note-filters'
import { EMPTY_PERSONAL_NOTE_FILTER } from '@/lib/utils/personal-note-filter'

describe('PersonalNoteFilters', () => {
  it('busca e troca o status pelas abas', () => {
    cy.mount(
      <PersonalNoteFilters
        filter={EMPTY_PERSONAL_NOTE_FILTER}
        month="2026-12"
        today="2026-12-10"
        onChange={cy.stub().as('change')}
      />,
    )
    cy.get('[aria-label=Buscar]').type('m')
    cy.get('@change').should('have.been.calledWith', { query: 'm' })
    cy.get('[role=radio][aria-checked=true]').should('have.text', 'Todos')
    cy.contains('[role=radio]', 'Não pagos').click()
    cy.get('@change').should('have.been.calledWith', { status: 'unpaid' })
  })

  it('o calendário mostra só os dias do mês e o primeiro toque marca um dia', () => {
    cy.mount(
      <PersonalNoteFilters
        filter={EMPTY_PERSONAL_NOTE_FILTER}
        month="2026-12"
        today="2026-12-10"
        onChange={cy.stub().as('change')}
      />,
    )
    cy.get('[aria-label="Escolha o período"]').should('not.exist')
    cy.contains('button', 'Período').click()
    cy.get('[aria-label="Escolha o período"] button').should('have.length', 31)
    cy.get('[aria-label="5 de dezembro"]').click()
    cy.get('@change').should('have.been.calledWith', { from: '2026-12-05', to: '2026-12-05' })
  })

  it('o segundo toque fecha o intervalo, mesmo antes do primeiro dia', () => {
    cy.mount(
      <PersonalNoteFilters
        filter={{ ...EMPTY_PERSONAL_NOTE_FILTER, from: '2026-12-20', to: '2026-12-20' }}
        month="2026-12"
        today="2026-12-10"
        onChange={cy.stub().as('change')}
      />,
    )
    cy.contains('button', '20 dez').click()
    cy.get('[aria-label="5 de dezembro"]').click()
    cy.get('@change').should('have.been.calledWith', { from: '2026-12-05', to: '2026-12-20' })
  })

  it('mostra o intervalo marcado e limpa o período', () => {
    cy.mount(
      <PersonalNoteFilters
        filter={{ ...EMPTY_PERSONAL_NOTE_FILTER, status: 'paid', from: '2026-12-05', to: '2026-12-08' }}
        month="2026-12"
        today="2026-12-10"
        onChange={cy.stub().as('change')}
      />,
    )
    cy.get('[role=radio][aria-checked=true]').should('have.text', 'Pagos')
    cy.contains('button', '5–8 dez').click()
    cy.get('[aria-label="Escolha o período"] [aria-pressed=true]').should('have.length', 4)
    cy.get('[aria-label="Limpar período"]').click()
    cy.get('@change').should('have.been.calledWith', { from: '', to: '' })
  })
})
