import type { Caso, Documento } from '../caso/schema'
import type { NivelDica } from '../caso/dicas'

/**
 * Os 12 escaninhos da escrivaninha, na ordem do GDD 4.8. Em cima: documentos
 * do caso (1 a 3), tinteiro (4) e referências (5 e 6). Embaixo: envelopes de
 * dica (1 a 3), lupa (4), a ferramenta trancada do próximo arquivo (5) e
 * cartas velhas (6).
 */
export type Gaveta =
  | { tipo: 'documento'; docs: Documento[] }
  | { tipo: 'referencia'; ref: Caso['referencias'][number] }
  | { tipo: 'dica'; nivel: NivelDica }
  | { tipo: 'lupa' }
  | { tipo: 'lampada' }
  | { tipo: 'decoracao'; enfeite: 'tinteiro' | 'cartas' | 'vazio' }

export const ESCANINHOS = 12
const ESCANINHOS_DE_DOCUMENTOS = 3
const ESCANINHOS_DE_REFERENCIAS = 2

/** Até três documentos ficam um por escaninho; a partir do quarto, os que sobram dividem o terceiro. */
function distribuir(docs: Documento[]): Documento[][] {
  if (docs.length <= ESCANINHOS_DE_DOCUMENTOS) return docs.map((d) => [d])
  return [[docs[0]], [docs[1]], docs.slice(2)]
}

export function montarGavetas(caso: Caso): Gaveta[] {
  if (caso.referencias.length > ESCANINHOS_DE_REFERENCIAS)
    throw new Error(`${caso.id}: no máximo ${ESCANINHOS_DE_REFERENCIAS} referências por caso`)
  const vazio: Gaveta = { tipo: 'decoracao', enfeite: 'vazio' }
  const docs: Gaveta[] = distribuir(caso.documentos.filter((d) => d.local === 'escaninho')).map((docs) => ({
    tipo: 'documento',
    docs,
  }))
  const refs: Gaveta[] = caso.referencias.map((ref) => ({ tipo: 'referencia', ref }))
  while (docs.length < ESCANINHOS_DE_DOCUMENTOS) docs.push(vazio)
  while (refs.length < ESCANINHOS_DE_REFERENCIAS) refs.push(vazio)
  return [
    ...docs,
    { tipo: 'decoracao', enfeite: 'tinteiro' },
    ...refs,
    { tipo: 'dica', nivel: 1 },
    { tipo: 'dica', nivel: 2 },
    { tipo: 'dica', nivel: 3 },
    { tipo: 'lupa' },
    // A lâmpada de exame fica trancada até o caso que a traz em `ferramentas` (Arquivo 2).
    { tipo: 'lampada' },
    { tipo: 'decoracao', enfeite: 'cartas' },
  ]
}

/** Documentos de um escaninho que ainda não foram para a mesa. */
export const restantes = (g: Extract<Gaveta, { tipo: 'documento' }>, naMesa: (id: string) => boolean) =>
  g.docs.filter((d) => !naMesa(d.id))

export const NOME_REFERENCIA: Record<
  Caso['referencias'][number],
  { nome: string; etiqueta: string; ficha: string }
> = {
  'almanaque-1889': {
    nome: 'Almanaque de 1889',
    etiqueta: 'Almanaque 1889',
    ficha: 'Calendário, pôr do sol, lua e feriados. Clique para consultar.',
  },
  'horario-de-trens': {
    nome: 'Horário de trens',
    etiqueta: 'Horário de trens',
    ficha: 'Partidas e chegadas entre Londres e outras cidades. Clique para consultar.',
  },
  'tabela-de-moedas': {
    nome: 'Tabela de moedas',
    etiqueta: 'Moedas',
    ficha: 'Valor de cada moeda e os anos em que foi cunhada. Clique para consultar.',
  },
  'guia-de-carimbos': {
    nome: 'Guia de carimbos postais',
    etiqueta: 'Carimbos',
    ficha: 'Como ler a cidade, o distrito e a data de um carimbo. Clique para consultar.',
  },
  'anuario-de-enderecos': {
    nome: 'Anuário de endereços',
    etiqueta: 'Anuário 1889',
    ficha: 'Quem mora em cada número das ruas do bairro. Clique para consultar.',
  },
  'mapa-do-bairro': {
    nome: 'Mapa do bairro',
    etiqueta: 'Mapa',
    ficha: 'Ruas, praças e a estação, com o tempo a pé entre elas. Clique para consultar.',
  },
  'fichario-da-delegacia': {
    nome: 'Fichário da delegacia',
    etiqueta: 'Fichário',
    ficha: 'Fichas de quem passou pelos casos anteriores. Clique para consultar.',
  },
  'tabela-de-tintas': {
    nome: 'Tabela de tintas',
    etiqueta: 'Tintas',
    ficha: 'Como cada tinta e cada cola aparecem sob a lâmpada de exame. Clique para consultar.',
  },
}
