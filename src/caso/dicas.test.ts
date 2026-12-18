import { describe, expect, it } from 'vitest'
import { casoPorId } from './casos'
import { descontoDicas, efeitosDasDicas, rotuloCusto } from './dicas'

const caso = casoPorId('a1-c1-confeitaria-ashby')!.caso

describe('envelopes de dica', () => {
  it('custam 5%, 10% e 20%, sem cobrar duas vezes o mesmo envelope', () => {
    expect(descontoDicas([1], false)).toBe(5)
    expect(descontoDicas([1, 2, 3], false)).toBe(35)
    expect(descontoDicas([2, 2], false)).toBe(10)
    expect(rotuloCusto(3, false)).toBe('−20%')
  })

  it('são grátis no tutorial', () => {
    expect(caso.dicasGratis).toBe(true)
    expect(descontoDicas([1, 2, 3], true)).toBe(0)
    expect(rotuloCusto(1, true)).toBe('grátis')
  })

  it('Olhar faz o documento brilhar, Foco marca o trecho, Pergunta traz o cartão', () => {
    expect(efeitosDasDicas(caso, [])).toEqual({ brilham: new Set(), marcados: new Set(), pergunta: null })
    const olhar = efeitosDasDicas(caso, [1])
    expect([...olhar.brilham]).toEqual(['doc-ingresso'])
    const foco = efeitosDasDicas(caso, [2])
    expect([...foco.marcados]).toEqual(['t-data-peca'])
    expect([...foco.brilham]).toEqual(['doc-ingresso'])
    expect(efeitosDasDicas(caso, [3]).pergunta).toBe('Em que dia foi mesmo a peça?')
  })
})
