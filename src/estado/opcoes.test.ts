import { describe, expect, it } from 'vitest'
import { escalaDeLeitura } from './opcoes'

describe('escalaDeLeitura', () => {
  it('cresce de normal para maior, sem passar do limite', () => {
    const bilhete: [number, number] = [290, 250]
    expect(escalaDeLeitura(bilhete, 'normal')).toBe(2.2)
    expect(escalaDeLeitura(bilhete, 'grande')).toBeCloseTo(2.56, 2)
    expect(escalaDeLeitura(bilhete, 'maior')).toBe(2.8)
  })

  it('um documento alto continua cabendo no palco', () => {
    const livro: [number, number] = [420, 330]
    for (const l of ['normal', 'grande', 'maior'] as const) {
      expect(330 * escalaDeLeitura(livro, l)).toBeLessThanOrEqual(700)
    }
  })
})
