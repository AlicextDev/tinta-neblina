/** Recortes do caderno (GDD 4.3): frases tiradas de um documento ampliado. */

export interface Recorte {
  /** `r1`, `r2`… na ordem em que foram recortados. */
  id: string
  texto: string
  doc: string
  /** Trecho marcado (`t-…`) que a seleção alcançou; null quando nenhum. */
  trecho: string | null
}

export const MAX_RECORTE = 140
export const MAX_RECORTES = 80

export type Recortado =
  | { tipo: 'novo'; recorte: Recorte }
  | { tipo: 'repetido'; id: string }
  | { tipo: 'longo' }
  | { tipo: 'curto' }

export const normalizar = (texto: string) => texto.replace(/\s+/g, ' ').trim()

/**
 * Decide o que fazer com uma seleção. Um recorte que repete outro do mesmo
 * documento (o mesmo texto, ou o mesmo trecho com pouca sobra) não entra.
 */
export function recortar(
  recortes: Recorte[],
  seq: number,
  selecao: { texto: string; doc: string; trecho: string | null },
): Recortado {
  const texto = normalizar(selecao.texto)
  if (texto.length < 2) return { tipo: 'curto' }
  if (texto.length > MAX_RECORTE) return { tipo: 'longo' }
  const repetido = recortes.find(
    (r) =>
      r.doc === selecao.doc &&
      (r.texto === texto ||
        (selecao.trecho !== null &&
          r.trecho === selecao.trecho &&
          texto.includes(r.texto) &&
          texto.length <= r.texto.length + 12)),
  )
  if (repetido) return { tipo: 'repetido', id: repetido.id }
  return { tipo: 'novo', recorte: { id: `r${seq + 1}`, texto, doc: selecao.doc, trecho: selecao.trecho } }
}

/** Primeiro trecho marcado (`data-t`) que a seleção toca dentro de um documento. */
export function trechoNaSelecao(range: Range, raiz: Element): string | null {
  for (const el of raiz.querySelectorAll<HTMLElement>('[data-t]')) {
    if (range.intersectsNode(el)) return el.dataset.t ?? null
  }
  return null
}
