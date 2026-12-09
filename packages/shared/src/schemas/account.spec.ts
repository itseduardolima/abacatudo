import { createAccountInputSchema, updateAccountInputSchema } from './account'

describe('createAccountInputSchema', () => {
  it('aceita nome e logo, e o logo é opcional', () => {
    expect(createAccountInputSchema.parse({ name: ' Nubank ', bankLogo: 'nubank' })).toEqual({
      name: 'Nubank',
      bankLogo: 'nubank',
    })
    expect(createAccountInputSchema.parse({ name: 'BB' })).toEqual({ name: 'BB', bankLogo: null })
  })

  it('rejeita nome vazio, logo desconhecido e campo extra', () => {
    expect(createAccountInputSchema.safeParse({ name: '  ' }).success).toBe(false)
    expect(createAccountInputSchema.safeParse({ name: 'X', bankLogo: 'outro' }).success).toBe(false)
    expect(createAccountInputSchema.safeParse({ name: 'X', closingDay: 10 }).success).toBe(false)
  })
})

describe('updateAccountInputSchema', () => {
  it('aceita só o que veio e rejeita nome maior que 80 caracteres', () => {
    expect(updateAccountInputSchema.parse({ bankLogo: null })).toEqual({ bankLogo: null })
    expect(updateAccountInputSchema.safeParse({ name: 'a'.repeat(81) }).success).toBe(false)
  })
})
