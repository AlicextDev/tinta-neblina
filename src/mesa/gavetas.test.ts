import { describe, expect, it } from 'vitest'
import { casos } from '../caso/casos'
import { ESCANINHOS, montarGavetas } from './gavetas'

describe.each(casos.map((c) => [c.caso.id, c.caso] as const))('escrivaninha de %s', (_, caso) => {
  it('cabe nos 12 escaninhos, com dicas, referências e lupa', () => {
    const g = montarGavetas(caso)
    expect(g).toHaveLength(ESCANINHOS)
    expect(g.filter((x) => x.tipo === 'dica').map((x) => x.tipo === 'dica' && x.nivel)).toEqual([1, 2, 3])
    expect(g.some((x) => x.tipo === 'lupa')).toBe(true)
    expect(g.filter((x) => x.tipo === 'referencia')).toHaveLength(caso.referencias.length)
    expect(g.filter((x) => x.tipo === 'documento')).toHaveLength(
      caso.documentos.filter((d) => d.local === 'escaninho').length,
    )
  })
})
