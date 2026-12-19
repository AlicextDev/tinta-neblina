import { describe, expect, it } from 'vitest'
import { nomeCurto } from './nome'

describe('nomeCurto', () => {
  it('pula o tratamento e fica com o primeiro nome', () => {
    expect(nomeCurto('Sra. Agatha Thrale')).toBe('Agatha')
    expect(nomeCurto('Sr. Lucius Coyle')).toBe('Lucius')
    expect(nomeCurto('Capitão Miles Durrant')).toBe('Miles')
    expect(nomeCurto('Lady Honoria Vale')).toBe('Honoria')
  })

  it('mantém o primeiro nome quando não há tratamento', () => {
    expect(nomeCurto('Odile Fane')).toBe('Odile')
  })
})
