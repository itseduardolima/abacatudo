import { PeopleSection } from './people-section'

describe('PeopleSection', () => {
  it('lista o total de cada pessoa e o título leva para Não é meu', () => {
    cy.mount(
      <PeopleSection
        people={[{ personId: '00000000-0000-4000-8000-000000000001', personName: 'Ana', amountCents: 26990 }]}
      />,
    )
    cy.contains('Ana').should('be.visible')
    cy.contains('a', 'Não é meu').should('have.attr', 'href', '/charges')
  })

  it('sem ninguém no mês mostra o estado vazio', () => {
    cy.mount(<PeopleSection people={[]} />)
    cy.contains('Ninguém usou seu cartão neste mês.').should('be.visible')
  })
})
