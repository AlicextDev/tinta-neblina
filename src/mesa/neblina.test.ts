import { describe, expect, it } from 'vitest'
import { avancarNeblina, cintilacao, luzDaJanela } from './neblina'

describe('cintilacao', () => {
  it('fica entre 0,86 e 1,04 e muda com o tempo', () => {
    const valores = Array.from({ length: 2000 }, (_, i) => cintilacao(i * 0.037))
    expect(Math.min(...valores)).toBeGreaterThanOrEqual(0.86)
    expect(Math.max(...valores)).toBeLessThanOrEqual(1.04)
    expect(new Set(valores.map((v) => v.toFixed(3))).size).toBeGreaterThan(50)
  })

  it('é igual a cada execução', () => {
    expect(cintilacao(12.5)).toBe(cintilacao(12.5))
  })
})

describe('luzDaJanela', () => {
  it('escurece o céu e acende os lampiões conforme o prazo passa', () => {
    const inicio = luzDaJanela(0)
    const fim = luzDaJanela(1)
    const brilho = (c: number) => ((c >> 16) & 0xff) + ((c >> 8) & 0xff) + (c & 0xff)
    expect(brilho(fim.ceu)).toBeLessThan(brilho(inicio.ceu))
    expect(fim.lampioes).toBeGreaterThan(inicio.lampioes)
    expect(fim.neblina).toBeGreaterThan(inicio.neblina)
  })

  it('limita o progresso entre 0 e 1', () => {
    expect(luzDaJanela(-3)).toEqual(luzDaJanela(0))
    expect(luzDaJanela(7)).toEqual(luzDaJanela(1))
  })
})

describe('avancarNeblina', () => {
  it('anda para a direita e volta pela esquerda ao sair da janela', () => {
    expect(avancarNeblina(10, 6, 0.5, 148, 40)).toBe(13)
    expect(avancarNeblina(187, 6, 1, 148, 40)).toBe(-40)
  })
})
