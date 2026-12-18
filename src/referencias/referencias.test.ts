import { describe, expect, it } from 'vitest'
import { ANUARIO, buscar } from './anuario'
import { MOEDAS, cunhada, porExtenso } from './moedas'

describe('tabela de moedas', () => {
  it('não tem coroa de 1883: a cunhagem parou de 1848 a 1886', () => {
    expect(cunhada('Coroa', 1883)).toBe(false)
    expect(cunhada('Coroa', 1846)).toBe(false)
    expect(cunhada('Coroa', 1845)).toBe(true)
    expect(cunhada('Coroa', 1887)).toBe(true)
  })

  it('conta xelins e pence do jeito da época', () => {
    expect(porExtenso(20)).toBe('1s 8d')
    expect(porExtenso(240)).toBe('£1')
    expect(porExtenso(4 * 60)).toBe('£1')
    expect(porExtenso(294)).toBe('£1 4s 6d')
  })

  it('lista as moedas do menor para o maior valor', () => {
    const valores = MOEDAS.map((m) => m.pence)
    expect(valores).toEqual([...valores].sort((a, b) => a - b))
  })
})

describe('anuário de endereços', () => {
  it('acha a modista pelo endereço do recibo, sem ligar para acentos', () => {
    const [rua] = buscar('tilias')
    expect(rua.rua).toBe('Rua das Tílias')
    expect(rua.moradores.find((m) => m.numero === 4)?.nome).toBe('Voss, Madame C.')
  })

  it('filtra moradores por nome e mostra tudo sem busca', () => {
    expect(buscar('drury').flatMap((r) => r.moradores.map((m) => m.nome))).toEqual(['Drury, S.'])
    expect(buscar('  ')).toBe(ANUARIO)
  })

  it('não repete número numa rua', () => {
    for (const r of ANUARIO) {
      const numeros = r.moradores.map((m) => m.numero)
      expect(new Set(numeros).size, r.rua).toBe(numeros.length)
    }
  })
})
