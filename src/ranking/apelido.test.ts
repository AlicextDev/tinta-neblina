import { describe, expect, it } from 'vitest'
import { achatar, conferirApelido } from './apelido'

describe('apelido do ranking', () => {
  it('aceita nomes comuns, com acento, número e espaço', () => {
    for (const a of ['Lady Ada', 'Conceição', 'ex4minadora', 'J. Watts', 'tinta_99', 'Computador', 'Enviado'])
      expect(conferirApelido(a)).toEqual({ ok: true, apelido: a })
  })

  it('tira espaços sobrando antes de conferir', () => {
    expect(conferirApelido('  Lady    Ada ')).toEqual({ ok: true, apelido: 'Lady Ada' })
  })

  it('recusa curto, longo ou com símbolos', () => {
    expect(conferirApelido('Al').ok).toBe(false)
    expect(conferirApelido('a'.repeat(17)).ok).toBe(false)
    expect(conferirApelido('<script>').ok).toBe(false)
    expect(conferirApelido('-hifen').ok).toBe(false)
  })

  it('recusa palavrão, mesmo disfarçado com número, acento ou maiúscula', () => {
    for (const a of ['Porra', 'merd4', 'P.U.T.A', 'fuck3r', 'Fodão', 'Sh1tty'])
      expect(conferirApelido(a).ok, a).toBe(false)
  })

  it('achata para a forma comparável', () => {
    expect(achatar('Ç4ç@ d0 B3m!')).toBe('cacadobem')
  })
})
