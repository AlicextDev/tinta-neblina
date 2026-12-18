import { describe, expect, it } from 'vitest'
import {
  PASSO_MAXIMO_MS,
  avancar,
  formatarRelogio,
  fracaoRestante,
  prazoMs,
  relogioPorExtenso,
  restanteMs,
} from './relogio'

describe('prazo', () => {
  it('vem do caso, e some no tutorial e no modo relaxado', () => {
    expect(prazoMs({ tempoLimiteMin: 20 }, false)).toBe(1_200_000)
    expect(prazoMs({ tempoLimiteMin: 20 }, true)).toBeNull()
    expect(prazoMs({ tempoLimiteMin: null }, false)).toBeNull()
  })

  it('o que sobra nunca fica negativo, e a fração vai de 1 a 0', () => {
    expect(restanteMs(60_000, 90_000)).toBe(0)
    expect(fracaoRestante(1_200_000, 300_000)).toBe(0.75)
    expect(fracaoRestante(1_200_000, 5_000_000)).toBe(0)
    expect(fracaoRestante(null, 300_000)).toBeNull()
  })
})

describe('avancar', () => {
  it('soma o intervalo, mas ignora saltos grandes e negativos', () => {
    expect(avancar(1000, 1000)).toBe(2000)
    expect(avancar(1000, 3_600_000)).toBe(1000 + PASSO_MAXIMO_MS)
    expect(avancar(1000, -50)).toBe(1000)
  })
})

describe('mostrador', () => {
  it('mostra mm:ss arredondando para cima', () => {
    expect(formatarRelogio(1_200_000)).toBe('20:00')
    expect(formatarRelogio(61_001)).toBe('01:02')
    expect(formatarRelogio(400)).toBe('00:01')
    expect(formatarRelogio(0)).toBe('00:00')
  })

  it('diz o tempo por extenso', () => {
    expect(relogioPorExtenso(754_000)).toBe('12 minutos e 34 segundos')
    expect(relogioPorExtenso(60_000)).toBe('1 minuto')
    expect(relogioPorExtenso(1_000)).toBe('1 segundo')
    expect(relogioPorExtenso(0)).toBe('prazo esgotado')
  })
})
