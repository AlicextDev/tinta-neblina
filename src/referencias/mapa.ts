/**
 * Mapa do bairro (GDD 4.10): os lugares dos casos do Arquivo 1 e o tempo a pé
 * entre eles. O tempo sai da distância no mapa (10 unidades = 1 minuto a pé),
 * arredondado de 5 em 5 minutos, como o guia de bolso de um cocheiro faria.
 */

export interface Lugar {
  id: string
  nome: string
  x: number
  y: number
}

export const LUGARES: Lugar[] = [
  { id: 'relogio', nome: 'Praça do Relógio', x: 300, y: 110 },
  { id: 'arcos', nome: 'Praça dos Arcos', x: 420, y: 90 },
  { id: 'mercado', nome: 'Praça do Mercado', x: 330, y: 220 },
  { id: 'victoria', nome: 'Estação Victoria', x: 560, y: 320 },
  { id: 'ferradura', nome: 'Rua da Ferradura', x: 220, y: 230 },
  { id: 'arsenal', nome: 'Rua do Arsenal', x: 120, y: 270 },
  { id: 'chapeleiros', nome: 'Rua dos Chapeleiros', x: 420, y: 170 },
  { id: 'ponte', nome: 'Rua da Ponte Velha', x: 470, y: 240 },
  { id: 'tilias', nome: 'Rua das Tílias', x: 530, y: 120 },
  { id: 'poco', nome: 'Rua do Poço', x: 90, y: 120 },
  { id: 'lanternas', nome: 'Travessa das Lanternas', x: 220, y: 50 },
  { id: 'tanoeiros', nome: 'Travessa dos Tanoeiros', x: 180, y: 150 },
]

/** Ruas desenhadas no mapa, de lugar a lugar. */
export const RUAS: [string, string][] = [
  ['relogio', 'arcos'],
  ['relogio', 'mercado'],
  ['relogio', 'lanternas'],
  ['relogio', 'tanoeiros'],
  ['arcos', 'tilias'],
  ['arcos', 'chapeleiros'],
  ['mercado', 'chapeleiros'],
  ['mercado', 'ferradura'],
  ['mercado', 'ponte'],
  ['ponte', 'victoria'],
  ['ferradura', 'arsenal'],
  ['tanoeiros', 'poco'],
  ['tanoeiros', 'ferradura'],
  ['tilias', 'chapeleiros'],
]

export function lugar(id: string): Lugar {
  const l = LUGARES.find((l) => l.id === id)
  if (!l) throw new Error(`Lugar desconhecido: ${id}`)
  return l
}

/** Minutos a pé de um lugar a outro, de 5 em 5. */
export function minutosAPe(de: string, para: string): number {
  if (de === para) return 0
  const a = lugar(de)
  const b = lugar(para)
  const minutos = Math.hypot(a.x - b.x, a.y - b.y) / 10
  return Math.max(5, Math.round(minutos / 5) * 5)
}
