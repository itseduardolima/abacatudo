import type { Person } from '@gastos/shared'
import { ChargeSheet } from './charge-sheet'
import { EMPTY_CHARGE_FORM, type ChargeFormValues } from '@/lib/utils/charge-form'

const people: Person[] = [
  { id: 'p-self', name: 'Eu', isSelf: true, archivedAt: null, createdAt: '2026-12-01T12:00:00.000Z' },
  { id: 'p-ana', name: 'Ana', isSelf: false, archivedAt: null, createdAt: '2026-12-01T12:00:00.000Z' },
]

function mountSheet(form: Partial<ChargeFormValues> = {}, extra: Partial<Parameters<typeof ChargeSheet>[0]> = {}) {
  cy.mount(
    <ChargeSheet
      isEditing={false}
      form={{ ...EMPTY_CHARGE_FORM, ...form }}
      people={people}
      onChange={cy.stub().as('change')}
      onTogglePerson={cy.stub().as('toggle')}
      onCustomAmountChange={cy.stub().as('custom')}
      onSave={cy.stub().as('save')}
      onDelete={cy.stub().as('delete')}
      onClose={cy.stub()}
      isSaving={false}
      isDeleting={false}
      confirmingDelete={false}
      fieldErrors={{}}
      error={null}
      {...extra}
    />,
  )
}

describe('ChargeSheet', () => {
  it('escolhe pessoas e salva', () => {
    mountSheet()
    cy.contains('button', 'Ana').click()
    cy.get('@toggle').should('have.been.calledWith', 'p-ana')
    cy.contains('Divisão').should('not.exist')
    cy.contains('button', 'Salvar').click()
    cy.get('@save').should('have.been.calledOnce')
    cy.contains('Apagar').should('not.exist')
  })

  it('com mais de uma pessoa mostra a divisão; em valores, um campo por pessoa', () => {
    mountSheet({ personIds: ['p-self', 'p-ana'], mode: 'custom' })
    cy.get('[role="radiogroup"]').should('be.visible')
    cy.get('input[name="split-p-ana"]').type('1000')
    cy.get('@custom').should('have.been.calledWith', 'p-ana', '0,01')
  })

  it('mostra os erros da API no campo e no alerta', () => {
    mountSheet(
      {},
      {
        fieldErrors: { amount: 'Informe um valor maior que zero.' },
        error: 'Escolha pelo menos uma pessoa além de você.',
      },
    )
    cy.contains('Informe um valor maior que zero.').should('be.visible')
    cy.get('[role="alert"]').should('contain.text', 'Escolha pelo menos uma pessoa além de você.')
  })

  it('editando, apagar pede confirmação', () => {
    mountSheet({}, { isEditing: true, confirmingDelete: true })
    cy.contains('button', 'Toque de novo para apagar').click()
    cy.get('@delete').should('have.been.calledOnce')
  })
})

describe('ChargeSheet parcelas', () => {
  it('à vista esconde a parcela atual; parcelado mostra "de N"', () => {
    mountSheet({ installmentTotal: '1' })
    cy.get('input[name="installmentNumber"]').should('not.exist')
    mountSheet({ installmentTotal: '10', installmentNumber: '3' })
    cy.contains('label', 'Esta é a parcela nº (de 10)').should('be.visible')
    cy.get('input[name="installmentNumber"]').should('have.value', '3')
  })
})
