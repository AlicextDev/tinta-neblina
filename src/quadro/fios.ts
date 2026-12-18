import type { Ligacao } from '../caso/pontuacao'
import type { TipoLigacao } from '../caso/schema'
import type { Recorte } from '../caderno/recortes'

/**
 * Fios do quadro de conexões (GDD 4.4). Uma ponta é um recorte (`r…`) ou uma
 * etiqueta de suspeito (`alibi:<id>` ou `motivo:<id>`). Os fios não são
 * conferidos durante o jogo: todos têm a mesma cara até a acusação.
 */
export interface Fio {
  a: string
  b: string
  tipo: TipoLigacao
}

export const TIPOS: Record<TipoLigacao, { rotulo: string; cor: string; linha: string; tracejado?: string }> =
  {
    confirma: { rotulo: 'confirma ✓', cor: '#2f3d52', linha: '#efe2bc' },
    contradiz: { rotulo: 'contradiz ✕', cor: '#b3161a', linha: '#b3161a' },
    explica: { rotulo: 'explica →', cor: '#3e5570', linha: '#6f8aa6', tracejado: '10 6' },
  }

export const ehEtiqueta = (ponta: string) => ponta.startsWith('alibi:') || ponta.startsWith('motivo:')

const mesmoPar = (f: Fio, a: string, b: string) => (f.a === a && f.b === b) || (f.a === b && f.b === a)

/** Liga duas pontas. Se já há um fio entre elas, troca o tipo. Duas etiquetas não se ligam. */
export function ligar(fios: Fio[], a: string, b: string, tipo: TipoLigacao): Fio[] {
  if (a === b || (ehEtiqueta(a) && ehEtiqueta(b))) return fios
  const i = fios.findIndex((f) => mesmoPar(f, a, b))
  if (i >= 0) return fios.map((f, k) => (k === i ? { ...f, tipo } : f))
  return [...fios, { a, b, tipo }]
}

/** Tira os fios presos a um recorte jogado fora. */
export function semRecorte(fios: Fio[], id: string): Fio[] {
  return fios.filter((f) => f.a !== id && f.b !== id)
}

/**
 * Converte os fios para a pontuação: o lado do recorte vira o trecho que ele
 * carrega. Um recorte sem trecho marcado ligado a uma etiqueta conta como
 * ligação errada; fios entre dois recortes não valem nem tiram pontos.
 */
export function paraPontuacao(fios: Fio[], recortes: Recorte[]): Ligacao[] {
  const trecho = (id: string) => recortes.find((r) => r.id === id)?.trecho ?? ''
  return fios.map((f) => {
    if (ehEtiqueta(f.a)) return { de: trecho(f.b), para: f.a, tipo: f.tipo }
    return { de: trecho(f.a), para: f.b, tipo: f.tipo }
  })
}
