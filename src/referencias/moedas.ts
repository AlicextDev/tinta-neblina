/**
 * Tabela de moedas (GDD 4.10): o dinheiro britânico de 1889, com o valor de
 * cada moeda e os anos em que ela foi cunhada no reinado de Vitória. Uma moeda
 * com a data de um ano sem cunhagem só pode ser falsa (caso 2).
 */

export interface Moeda {
  nome: string
  valor: string
  /** Valor em pence (1 xelim = 12 pence; 1 libra = 240 pence). */
  pence: number
  metal: 'bronze' | 'prata' | 'ouro'
  /** Anos de cunhagem para circulação, em intervalos fechados. */
  cunhagem: Array<[number, number]>
  anos: string
}

export const MOEDAS: Moeda[] = [
  { nome: 'Farthing', valor: '¼d', pence: 0.25, metal: 'bronze', cunhagem: [[1838, 1889]], anos: 'todo ano' },
  {
    nome: 'Meio penny',
    valor: '½d',
    pence: 0.5,
    metal: 'bronze',
    cunhagem: [[1838, 1889]],
    anos: 'todo ano',
  },
  { nome: 'Penny', valor: '1d', pence: 1, metal: 'bronze', cunhagem: [[1841, 1889]], anos: 'desde 1841' },
  { nome: 'Três pence', valor: '3d', pence: 3, metal: 'prata', cunhagem: [[1838, 1889]], anos: 'todo ano' },
  { nome: 'Seis pence', valor: '6d', pence: 6, metal: 'prata', cunhagem: [[1838, 1889]], anos: 'todo ano' },
  { nome: 'Xelim', valor: '1s', pence: 12, metal: 'prata', cunhagem: [[1838, 1889]], anos: 'todo ano' },
  { nome: 'Florim', valor: '2s', pence: 24, metal: 'prata', cunhagem: [[1849, 1889]], anos: 'desde 1849' },
  {
    nome: 'Meia coroa',
    valor: '2s 6d',
    pence: 30,
    metal: 'prata',
    cunhagem: [
      [1839, 1850],
      [1874, 1889],
    ],
    anos: '1839 a 1850; de novo desde 1874',
  },
  {
    nome: 'Florim duplo',
    valor: '4s',
    pence: 48,
    metal: 'prata',
    cunhagem: [[1887, 1889]],
    anos: 'desde 1887 (Jubileu)',
  },
  {
    nome: 'Coroa',
    valor: '5s',
    pence: 60,
    metal: 'prata',
    cunhagem: [
      [1844, 1845],
      [1847, 1847],
      [1887, 1889],
    ],
    anos: '1844, 1845 e 1847; nenhuma de 1848 a 1886; de novo desde 1887 (Jubileu)',
  },
  {
    nome: 'Meio soberano',
    valor: '10s',
    pence: 120,
    metal: 'ouro',
    cunhagem: [[1838, 1889]],
    anos: 'todo ano',
  },
  { nome: 'Soberano', valor: '£1', pence: 240, metal: 'ouro', cunhagem: [[1838, 1889]], anos: 'todo ano' },
]

/** A moeda foi cunhada naquele ano? */
export function cunhada(nome: string, ano: number): boolean {
  const moeda = MOEDAS.find((m) => m.nome === nome)
  if (!moeda) throw new Error(`moeda desconhecida: ${nome}`)
  return moeda.cunhagem.some(([de, ate]) => ano >= de && ano <= ate)
}

/** Escreve um valor em pence do jeito da época: £1 4s 6d. */
export function porExtenso(pence: number): string {
  const libras = Math.floor(pence / 240)
  const xelins = Math.floor((pence % 240) / 12)
  const resto = pence % 12
  const partes = [libras && `£${libras}`, xelins && `${xelins}s`, resto && `${resto}d`].filter(Boolean)
  return partes.length ? partes.join(' ') : '0d'
}

/** Quanto as coisas custam em Londres, para dar noção de valor. */
export const PRECOS: Array<[string, string]> = [
  ['Um jornal', '1d'],
  ['Um pão grande', '2½d'],
  ['Uma refeição na taverna', '1s'],
  ['Um quarto alugado, por semana', '5s'],
  ['Salário de uma caixeira, por semana', '12s a 15s'],
  ['Uma cartola nova de boa casa', '£1'],
  ['Uma dívida de £30', 'quase um ano de salário de uma caixeira'],
]

export const NOTAS_MOEDAS = [
  '12 pence (d) fazem 1 xelim (s); 20 xelins fazem 1 libra (£). O guinéu, 21 xelins, só existe nas contas.',
  'Moeda falsa: chumbo ou estanho prateado. A de chumbo pesa mais que a de prata e cai no balcão com som surdo. Desconfie também de uma data em que aquela moeda não foi cunhada.',
]
