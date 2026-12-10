import { PersonalNoteSheet } from './personal-note-sheet'
import type { PersonalNoteFormValues } from '@/lib/utils/personal-note-form'

const form: PersonalNoteFormValues = { description: 'Mercado', amount: '45,90', date: '2026-12-10', paid: false }

function mountSheet(extra: Partial<Parameters<typeof PersonalNoteSheet>[0]> = {}) {
  cy.mount(
    <PersonalNoteSheet
      isEditing={false}
      savedDescription="Mercado"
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
    cy.get('input[name=date]').should('have.value', '2026-12-10')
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
      },
    })
    cy.contains('Informe uma descrição.').should('be.visible')
    cy.contains('Informe um valor maior que zero.').should('be.visible')
    cy.contains('Data inválida.').should('be.visible')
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
