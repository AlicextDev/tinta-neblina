import { describe, expect, it } from 'vitest'
import { ganho, som, tiquesPorSegundo } from './som'

describe('som', () => {
  it('o relógio acelera no último minuto e fica quieto antes dele', () => {
    expect(tiquesPorSegundo(90_000)).toBe(0)
    expect(tiquesPorSegundo(60_000)).toBe(1)
    expect(tiquesPorSegundo(30_000)).toBe(2)
    expect(tiquesPorSegundo(1_000)).toBe(3)
    expect(tiquesPorSegundo(0)).toBe(0)
  })

  it('mudo zera as duas camadas, e o volume fica entre 0 e 1', () => {
    expect(ganho({ ligado: false, ambiente: 0.8, efeitos: 0.8 }, 'efeitos')).toBe(0)
    expect(ganho({ ligado: true, ambiente: 1.5, efeitos: 0.3 }, 'ambiente')).toBe(1)
    expect(ganho({ ligado: true, ambiente: 0.5, efeitos: 0.3 }, 'efeitos')).toBe(0.3)
  })

  it('sem Web Audio (como nos testes), tocar não faz nada nem quebra', () => {
    som.ligar()
    expect(som.pronto).toBe(false)
    expect(() => som.tocar('carimbo')).not.toThrow()
  })
})
