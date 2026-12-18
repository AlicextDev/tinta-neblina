import { describe, expect, it } from 'vitest'
import { dataPorExtenso } from './datas'

describe('dataPorExtenso', () => {
  it('escreve o dia da semana certo do calendário de 1889', () => {
    expect(dataPorExtenso('1889-04-27')).toBe('sábado, 27 de abril de 1889')
    expect(dataPorExtenso('1889-05-07')).toBe('terça, 7 de maio de 1889')
  })
})
