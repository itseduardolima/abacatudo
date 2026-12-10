import type { Person } from '@gastos/shared'
import { ChargeSheet } from './charge-sheet'
import { EMPTY_CHARGE_FORM, type CardOption, type ChargeFormValues } from '@/lib/utils/charge-form'

const people: Person[] = [
  { id: 'p-self', name: 'Eu', isSelf: true, archivedAt: null, createdAt: '2026-12-01T12:00:00.000Z' },
  { id: 'p-ana', name: 'Ana', isSelf: false, archivedAt: null, createdAt: '2026-12-01T12:00:00.000Z' },
]

const cards: CardOption[] = [
  { id: 'acc-nu', name: 'Nubank', bankLogo: 'nubank' },
  { id: 'acc-bb', name: 'BB', bankLogo: null },
]

function mountSheet(form: Partial<ChargeFormValues> = {}, extra: Partial<Parameters<typeof ChargeSheet>[0]> = {}) {
  cy.mount(
    <ChargeSheet
      isEditing={false}
      savedDescription="Jantar"
      form={{ ...EMPTY_CHARGE_FORM, ...form }}
      people={people}
      cards={cards}
      onChange={cy.stub().as('change')}
      onTogglePerson={cy.stub().as('toggle')}
      onCustomAmountChange={cy.stub().as('custom')}
      onSave={cy.stub().as('save')}
      onDelete={cy.stub().as('delete')}
      onConfirmDelete={cy.stub().as('confirmDelete')}
      onCancelDelete={cy.stub().as('cancelDelete')}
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
  it('escolhe o cartão e mostra o erro da API dele', () => {
    mountSheet({ accountId: 'acc-bb' }, { fieldErrors: { accountId: 'Escolha o cartão.' } })
    cy.contains('button', 'BB').should('have.attr', 'aria-pressed', 'true')
    cy.contains('button', 'Nubank').should('have.attr', 'aria-pressed', 'false').click()
    cy.get('@change').should('have.been.calledWith', { accountId: 'acc-nu' })
    cy.contains('Escolha o cartão.').should('be.visible')
  })

  it('escolhe pessoas e salva', () => {
    mountSheet()
    cy.contains('button', 'Ana').click()
    cy.get('@toggle').should('have.been.calledWith', 'p-ana')
    cy.contains('Divisão').should('not.exist')
    cy.contains('button', 'Salvar').click()
    cy.get('@save').should('have.been.calledOnce')
    cy.get('[aria-label="Apagar a compra"]').should('not.exist')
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
        fieldErrors: { amount: 'Informe um valor maior que zero.', personIds: 'Escolha de quem é a compra.' },
        error: 'Não foi possível salvar.',
      },
    )
    cy.contains('Informe um valor maior que zero.').should('be.visible')
    cy.contains('Escolha de quem é a compra.').scrollIntoView().should('be.visible')
    cy.get('[role="alert"]').should('contain.text', 'Não foi possível salvar.')
  })

  it('editando, a lixeira no topo pede confirmação', () => {
    mountSheet({ description: 'Fone' }, { isEditing: true })
    cy.get('[role="alertdialog"]').should('not.exist')
    cy.get('[aria-label="Apagar a compra"]').click()
    cy.get('@delete').should('have.been.calledOnce')
  })

  it('o modal confirma ou cancela', () => {
    mountSheet({ description: 'Fone' }, { isEditing: true, confirmingDelete: true, savedDescription: 'Fone' })
    cy.get('[role="alertdialog"]').should('contain.text', 'Fone')
    cy.get('[role="alertdialog"]').contains('button', 'Apagar').click()
    cy.get('@confirmDelete').should('have.been.calledOnce')
    cy.get('[role="alertdialog"]').contains('button', 'Cancelar').click()
    cy.get('@cancelDelete').should('have.been.calledOnce')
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
