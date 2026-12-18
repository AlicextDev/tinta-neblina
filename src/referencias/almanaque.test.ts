import { describe, expect, it } from 'vitest'
import {
  diaDaSemana,
  feriados,
  formatarHora,
  luasCheias,
  pascoa,
  porDoSol,
  resumoDoMes,
  semanasDoMes,
} from './almanaque'

describe('almanaque de 1889', () => {
  it('acerta os dias da semana do caso 1', () => {
    expect(diaDaSemana(1889, 1, 1)).toBe(2) // terça
    expect(diaDaSemana(1889, 3, 8)).toBe(5) // sexta do furto
    expect(diaDaSemana(1889, 3, 9)).toBe(6) // sábado da peça
    expect(diaDaSemana(1889, 3, 11)).toBe(1) // segunda do prazo da dívida
  })

  it('monta março de 1889 começando numa sexta', () => {
    const semanas = semanasDoMes(1889, 3)
    expect(semanas[0]).toEqual([null, null, null, null, null, 1, 2])
    expect(semanas.flat().filter(Boolean)).toHaveLength(31)
    expect(semanas.every((s) => s.length === 7)).toBe(true)
  })

  it('calcula a Páscoa e os feriados bancários de 1889', () => {
    expect(pascoa(1889)).toEqual([4, 21])
    expect(pascoa(2024)).toEqual([3, 31])
    const f = feriados(1889).map((x) => `${x.dia}/${x.mes} ${x.nome}`)
    expect(f).toContain('19/4 Sexta-Feira Santa')
    expect(f).toContain('22/4 Segunda-feira de Páscoa')
    expect(f).toContain('10/6 Segunda-feira de Pentecostes')
    expect(f).toContain('5/8 Feriado bancário de agosto')
  })

  it('dá o pôr do sol em Londres com erro de poucos minutos', () => {
    expect(Math.abs(porDoSol(1889, 3, 1) - (17 * 60 + 41))).toBeLessThanOrEqual(4)
    expect(Math.abs(porDoSol(1889, 6, 21) - (20 * 60 + 21))).toBeLessThanOrEqual(4)
    expect(Math.abs(porDoSol(1889, 12, 15) - (15 * 60 + 51))).toBeLessThanOrEqual(4)
    expect(formatarHora(1061)).toBe('17h41')
  })

  it('encontra uma lua cheia por mês, às vezes duas', () => {
    for (let m = 1; m <= 12; m++) expect(luasCheias(1889, m).length).toBeGreaterThanOrEqual(m === 2 ? 0 : 1)
    expect(resumoDoMes(1889, 3).lua).toMatch(/^Lua cheia no dia \d+\.$/)
  })
})
