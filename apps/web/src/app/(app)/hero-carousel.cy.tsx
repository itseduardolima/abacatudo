import { HeroCarousel } from './hero-carousel'
import { ToPayCard } from './to-pay-card'

describe('HeroCarousel', () => {
  it('mostra os dois cards lado a lado, com um ponto por card', () => {
    cy.viewport(390, 700)
    cy.mount(
      <div style={{ width: 358 }}>
        <HeroCarousel
          cards={[
            { key: 'mine', content: <div className="h-40 bg-inverse">Meu</div> },
            { key: 'to-pay', content: <ToPayCard cents={588845} month="2026-12" /> },
          ]}
        />
      </div>,
    )
    cy.contains('Meu').should('be.visible')
    cy.contains('Falta pagar em dezembro').parent().should('contain.text', 'R$\u00a05.888,45')
    cy.get('span.rounded-full').should('have.length', 2)
  })

  it('com um card só não vira carrossel', () => {
    cy.mount(<HeroCarousel cards={[{ key: 'mine', content: <div>Meu</div> }]} />)
    cy.get('span.rounded-full').should('not.exist')
  })
})
