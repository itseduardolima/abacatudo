import { PersonalNoteSheet } from './personal-note-sheet'
import type { CardOption } from '@/lib/utils/charge-form'
import type { PersonalNoteFormValues } from '@/lib/utils/personal-note-form'

const cards: CardOption[] = [
  { id: 'card-nu', name: 'Nubank', bankLogo: 'nubank' },
  { id: 'card-bb', name: 'BB', bankLogo: null },
]

const form: PersonalNoteFormValues = {
  accountId: 'card-nu',
  description: 'Mercado',
  amount: '45,90',
  installmentTotal: '1',
  installmentNumber: '1',
  date: '2026-12-10',
  paid: false,
}

function mountSheet(extra: Partial<Parameters<typeof PersonalNoteSheet>[0]> = {}) {
  cy.mount(
    <PersonalNoteSheet
      isEditing={false}
      savedDescription="Mercado"
      cards={cards}
      today="2026-12-10"
      form={form}
      onChange={cy.stub().as('change')}
      onSave={cy.stub().as('save')}
      onDelete={cy.stub().as('delete')}
      onConfirmDelete={cy.stub().as('confirmDelete')}
      onCancelDelete={cy.stub().as('cancelDelete')}
      onClose={cy.stub().as('close')}
      isSaving={false}
      isDeleting={false}
      confirmingDelete={false}
      fieldErrors={{}}
      error={null}
      {...extra}
    />,
  )
}

describe('PersonalNoteSheet', () => {
  it('mostra descrição, valor e data, marca pago e salva', () => {
    mountSheet()
    cy.get('input[name=description]').should('have.value', 'Mercado')
    cy.get('input[name=amount]').should('have.value', '45,90')
    cy.contains('button', 'qui, 10 de dezembro de 2026').should('be.visible')
    cy.get('input[name=installmentNumber]').should('not.exist')
    cy.contains('label', 'Já paguei').find('input').click()
    cy.get('@change').should('have.been.calledWith', { paid: true })
    cy.contains('button', 'Salvar').click()
    cy.get('@save').should('have.been.calledOnce')
    cy.get('[aria-label="Apagar o gasto"]').should('not.exist')
  })

  it('mostra os erros da API em cada campo', () => {
    mountSheet({
      fieldErrors: {
        description: 'Informe uma descrição.',
        amount: 'Informe um valor maior que zero.',
        date: 'Data inválida.',
        accountId: 'Escolha o cartão.',
      },
    })
    cy.contains('Informe uma descrição.').scrollIntoView().should('be.visible')
    cy.contains('Informe um valor maior que zero.').scrollIntoView().should('be.visible')
    cy.contains('Data inválida.').scrollIntoView().should('be.visible')
    cy.contains('Escolha o cartão.').scrollIntoView().should('be.visible')
  })

  it('escolhe o cartão', () => {
    mountSheet()
    cy.contains('button', 'Nubank').should('have.attr', 'aria-pressed', 'true')
    cy.contains('button', 'BB').click()
    cy.get('@change').should('have.been.calledWith', { accountId: 'card-bb' })
  })

  it('parcelado mostra qual parcela, a data desta parcela e o pago desta parcela', () => {
    mountSheet({ form: { ...form, installmentTotal: '10', installmentNumber: '3' } })
    cy.get('input[name=installmentNumber]').should('have.value', '3')
    cy.contains('Esta é a parcela nº (de 10)').should('be.visible')
    cy.contains('Data desta parcela').should('be.visible')
    cy.contains('Já paguei esta parcela').scrollIntoView().should('be.visible')
  })

  it('o calendário de data troca de mês e escolhe o dia', () => {
    mountSheet()
    cy.contains('button', 'qui, 10 de dezembro de 2026').click()
    cy.contains('Dezembro de 2026').should('be.visible')
    cy.get('[aria-label="Próximo mês"]').click()
    cy.contains('Janeiro de 2027').should('be.visible')
    cy.get('[aria-label="5 de janeiro de 2027"]').click()
    cy.get('@change').should('have.been.calledWith', { date: '2027-01-05' })
    cy.get('[aria-label="Escolha a data"]').should('not.exist')
  })

  it('na edição, a lixeira pede confirmação', () => {
    mountSheet({ isEditing: true })
    cy.get('[aria-label="Apagar o gasto"]').click()
    cy.get('@delete').should('have.been.calledOnce')
  })

  it('o modal de apagar usa a descrição salva, mesmo com o campo vazio', () => {
    mountSheet({ isEditing: true, confirmingDelete: true, form: { ...form, description: '' } })
    cy.get('[role=alertdialog]').should('contain.text', '“Mercado”')
  })

  it('Esc fecha o formulário', () => {
    mountSheet()
    cy.get('input[name=description]').type('{esc}')
    cy.get('@close').should('have.been.calledOnce')
  })

  it('Esc com o modal aberto fecha só o modal', () => {
    mountSheet({ isEditing: true, confirmingDelete: true })
    cy.get('input[name=description]').focus().type('{esc}', { force: true })
    cy.get('@cancelDelete').should('have.been.calledOnce')
    cy.get('@close').should('not.have.been.called')
  })

  it('confirma ou cancela o apagar', () => {
    mountSheet({ isEditing: true, confirmingDelete: true })
    cy.get('[role=alertdialog]').should('contain.text', 'Apagar o gasto?').and('contain.text', 'Mercado')
    cy.get('[role=alertdialog]').contains('button', 'Cancelar').click()
    cy.get('@cancelDelete').should('have.been.calledOnce')
    cy.get('[role=alertdialog]').contains('button', 'Apagar').click()
    cy.get('@confirmDelete').should('have.been.calledOnce')
  })
})
