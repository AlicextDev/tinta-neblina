/**
 * Guia de carimbos postais (GDD 4.10): como ler a cidade, o distrito e a data
 * que a agência do correio carimba em cada envelope.
 */

export interface Carimbo {
  cidade: string
  data: string
  rodape: string
}

/** Exemplos desenhados no guia. */
export const EXEMPLOS: Carimbo[] = [
  { cidade: 'LONDON W.C.', data: 'MR 4 89', rodape: '6.30 PM' },
  { cidade: 'BATH', data: 'AP 2 89', rodape: 'B' },
  { cidade: 'YORK', data: 'FE 11 89', rodape: '10 AM' },
]

export const DISTRITOS: Array<[string, string]> = [
  ['E.C.', 'Centro-Leste: a City, bancos e escritórios'],
  ['W.C.', 'Centro-Oeste: Holborn e os teatros'],
  ['W.', 'Oeste'],
  ['S.W.', 'Sudoeste: Westminster'],
  ['S.E.', 'Sudeste, do outro lado do rio'],
  ['E.', 'Leste: as docas'],
  ['N.', 'Norte'],
  ['N.W.', 'Noroeste'],
]

export const MESES_CARIMBO: Array<[string, string]> = [
  ['JA', 'janeiro'],
  ['FE', 'fevereiro'],
  ['MR', 'março'],
  ['AP', 'abril'],
  ['MY', 'maio'],
  ['JU', 'junho'],
  ['JY', 'julho'],
  ['AU', 'agosto'],
  ['SP', 'setembro'],
  ['OC', 'outubro'],
  ['NO', 'novembro'],
  ['DE', 'dezembro'],
]

export const REGRAS = [
  'A carta é carimbada na agência onde foi postada, no dia em que foi postada. O carimbo diz de onde ela saiu, não importa o que o remetente escreva no papel.',
  'Em cima, a cidade. As cartas postadas em Londres levam LONDON e o distrito postal; as de outras cidades levam só o nome da cidade.',
  'No meio, a data: o mês em duas letras, o dia e o ano com dois algarismos (AP 2 89 é 2 de abril de 1889).',
  'Embaixo, a hora da coleta (10 AM, 6.30 PM) ou, nas agências pequenas, a letra da coleta do dia (A, B, C).',
]
