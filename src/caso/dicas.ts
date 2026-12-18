import type { Caso } from './schema'
import { CUSTO_DICA } from './pontuacao'

/** Os três envelopes de dica (GDD 4.7). O custo sai do total do relatório. */
export type NivelDica = 1 | 2 | 3

export const ENVELOPES: Record<NivelDica, { nome: string; descricao: string }> = {
  1: { nome: 'Olhar', descricao: 'Mostra qual documento merece mais atenção.' },
  2: { nome: 'Foco', descricao: 'Destaca o trecho do documento onde está a pista.' },
  3: { nome: 'Pergunta', descricao: 'O inspetor faz uma pergunta que guia o raciocínio.' },
}

export const NIVEIS: NivelDica[] = [1, 2, 3]

/** Desconto no relatório, em pontos percentuais. No tutorial as dicas são grátis. */
export function descontoDicas(usadas: NivelDica[], gratis: boolean): number {
  if (gratis) return 0
  return [...new Set(usadas)].reduce((s, n) => s + CUSTO_DICA[n], 0)
}

export function rotuloCusto(n: NivelDica, gratis: boolean): string {
  return gratis ? 'grátis' : `−${CUSTO_DICA[n]}%`
}

/** O que cada dica aberta faz na mesa: documentos que brilham e trechos marcados. */
export function efeitosDasDicas(caso: Caso, usadas: NivelDica[]) {
  const trechoParaDoc = new Map(caso.documentos.flatMap((d) => d.trechos.map((t) => [t.id, d.id] as const)))
  const brilham = new Set<string>()
  const marcados = new Set<string>()
  let pergunta: string | null = null
  for (const n of usadas) {
    const dica = caso.dicas[n - 1]
    if (dica.nivel === 'olhar') brilham.add(dica.alvo)
    if (dica.nivel === 'foco') {
      marcados.add(dica.alvo)
      const doc = trechoParaDoc.get(dica.alvo)
      if (doc) brilham.add(doc)
    }
    if (dica.nivel === 'pergunta') pergunta = dica.texto
  }
  return { brilham, marcados, pergunta }
}
