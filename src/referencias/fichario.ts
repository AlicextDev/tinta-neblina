/**
 * Fichário da delegacia (GDD 3 e 4.10): fichas de quem passou pelos casos e
 * reaparece depois. Cada caso resolvido acrescenta uma ficha; a ficha de
 * H. Crane junta as aparições do selo do grou e guarda o fio da temporada.
 */

export interface Ficha {
  /** Caso que abriu a ficha. */
  caso: number
  nome: string
  situacao: string
  notas: string[]
}

export const FICHAS: Ficha[] = [
  {
    caso: 1,
    nome: 'Ashby, Julian',
    situacao: 'Condenado pelo cofre da Confeitaria Ashby (março de 1889)',
    notas: [
      'Devia £30 a “H. Crane, empréstimos”.',
      'Cópia arquivada: carta de cobrança assinada “H. Crane”.',
    ],
  },
  {
    caso: 2,
    nome: 'Sallow, Victor',
    situacao: 'Réu das coroas de chumbo da Chapelaria Marsh; solto sob fiança',
    notas: [
      'Mora na Travessa dos Tanoeiros, 11.',
      'Penhorou a cartola na Casa de Penhores Wexley; cautela com o lacre do grou.',
    ],
  },
  {
    caso: 3,
    nome: 'Voss, Cordelia',
    situacao: 'Ré do anel de vidro da Joalheria Ferrand; solta sob fiança',
    notas: ['Ateliê na Rua das Tílias, 4, em falência.', 'A cópia do anel foi “paga por conta de H.C.”.'],
  },
  {
    caso: 4,
    nome: 'Pratt, Gideon',
    situacao: 'Réu do bilhete rasurado da rifa da Associação de Comerciantes',
    notas: [
      'O prêmio da rifa foi “doado por H. Crane, benfeitor”.',
      'A quermesse era patrocinada por Lady Honoria Vale.',
    ],
  },
  {
    caso: 5,
    nome: 'Crewe, Hollis',
    situacao: 'Preso pelo livro de cautelas da Casa de Penhores Wexley (maio de 1889)',
    notas: [
      'Secretário da Associação de Comerciantes; assinava os empréstimos como “H. Crane”.',
      'Depois da prisão chegou um cartão com o lacre do grou: “Uma mão a menos. O grou tem outras.”',
    ],
  },
]

/** Aparições de H. Crane e do selo do grou, caso a caso. */
const CRANE: Record<number, string> = {
  1: 'Caso 1: agiota da carta de cobrança a J. Ashby.',
  2: 'Caso 2: o lacre do grou na cautela da Wexley e no bilhete “H.C.”.',
  3: 'Caso 3: pagou a cópia de vidro na Oficina Tapp.',
  4: 'Caso 4: benfeitor que doou o relógio da rifa; “H.C.” no livro de caixa.',
  5: 'Caso 5: “H. Crane” era Hollis Crewe, preso; um cartão com o grou chega depois da prisão.',
}

/** Fichas que o examinador já tem quando abre o caso deste número (a numeração segue entre os arquivos). */
export function fichasAte(numero: number): { fichas: Ficha[]; crane: string[]; depoisDeCrewe: boolean } {
  const anteriores = (n: number) => n < numero
  return {
    fichas: FICHAS.filter((f) => anteriores(f.caso)),
    crane: Object.entries(CRANE)
      .filter(([n]) => anteriores(Number(n)))
      .map(([, t]) => t),
    // Do caso 6 em diante o grou continua cobrando, com Crewe já preso.
    depoisDeCrewe: numero > 5,
  }
}
