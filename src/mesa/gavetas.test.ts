import { describe, expect, it } from 'vitest'
import { casoPorId, casos } from '../caso/casos'
import { ESCANINHOS, montarGavetas, restantes } from './gavetas'

describe.each(casos.map((c) => [c.caso.id, c.caso] as const))('escrivaninha de %s', (_, caso) => {
  it('segue a ordem do GDD 4.8 nos 12 escaninhos', () => {
    const g = montarGavetas(caso)
    expect(g).toHaveLength(ESCANINHOS)
    expect(g[3]).toEqual({ tipo: 'decoracao', enfeite: 'tinteiro' })
    expect(g.slice(6, 9)).toEqual([
      { tipo: 'dica', nivel: 1 },
      { tipo: 'dica', nivel: 2 },
      { tipo: 'dica', nivel: 3 },
    ])
    expect(g.slice(9)).toEqual([
      { tipo: 'lupa' },
      { tipo: 'lampada' },
      { tipo: 'decoracao', enfeite: 'cartas' },
    ])
    const guardados = g.flatMap((x) => (x.tipo === 'documento' ? x.docs : []))
    expect(guardados).toEqual(caso.documentos.filter((d) => d.local === 'escaninho'))
  })
})

describe('caso 1', () => {
  it('guarda os documentos 6 e 7 juntos no terceiro escaninho', () => {
    const g = montarGavetas(casoPorId('a1-c1-confeitaria-ashby')!.caso)
    const terceiro = g[2]
    if (terceiro.tipo !== 'documento') throw new Error('esperava documentos')
    expect(terceiro.docs.map((d) => d.id)).toEqual(['doc-cobranca', 'doc-apolice'])
    expect(restantes(terceiro, (id) => id === 'doc-cobranca').map((d) => d.id)).toEqual(['doc-apolice'])
    expect(g.slice(4, 6)).toEqual([
      { tipo: 'referencia', ref: 'almanaque-1889' },
      { tipo: 'referencia', ref: 'horario-de-trens' },
    ])
  })
})
