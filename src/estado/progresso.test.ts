import { beforeEach, describe, expect, it } from 'vitest'
import type { Resultado } from '../caso/pontuacao'
import { liberados, proximo, useProgresso } from './progresso'

const ordem = ['c1', 'c2', 'c3']
const resultado = (total: number, resolvido = true): Resultado => ({
  resolvido,
  devolvido: false,
  linhas: [],
  deducoes: { encontradas: [], erradas: 0, pontos: 0 },
  bonusTempo: 0,
  descontoDicas: 0,
  total,
  lupas: 3,
})

describe('progresso entre casos', () => {
  beforeEach(() => useProgresso.setState({ resolvidos: {} }))

  it('libera só o primeiro caso no começo', () => {
    expect([...liberados(ordem, {})]).toEqual(['c1'])
  })

  it('resolver um caso libera o seguinte, qualquer que seja a nota', () => {
    useProgresso.getState().registrar('c1', resultado(120))
    expect([...liberados(ordem, useProgresso.getState().resolvidos)]).toEqual(['c1', 'c2'])
  })

  it('caso não resolvido não libera nada', () => {
    useProgresso.getState().registrar('c1', resultado(0, false))
    expect(useProgresso.getState().resolvidos).toEqual({})
  })

  it('guarda o melhor resultado de cada caso', () => {
    const { registrar } = useProgresso.getState()
    registrar('c1', resultado(800))
    registrar('c1', resultado(600))
    expect(useProgresso.getState().resolvidos.c1.total).toBe(800)
  })

  it('acha o caso seguinte', () => {
    expect(proximo(ordem, 'c1')).toBe('c2')
    expect(proximo(ordem, 'c3')).toBeNull()
  })
})
