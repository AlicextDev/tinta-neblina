/**
 * Anuário de endereços (GDD 4.10): quem mora em cada número e que comércio
 * fica em cada rua do bairro. Ruas e moradores são fictícios. Serve a vários
 * casos do Arquivo 1, por isso traz mais gente do que um caso precisa.
 */

export interface Morador {
  numero: number
  nome: string
  ocupacao: string
}

export interface Rua {
  rua: string
  moradores: Morador[]
}

export const ANUARIO: Rua[] = [
  {
    rua: 'Praça do Relógio',
    moradores: [
      { numero: 1, nome: 'Banco Holloway', ocupacao: 'banco, agência do bairro' },
      { numero: 3, nome: 'Pemberton, Sr. G.', ocupacao: 'tabelião' },
      { numero: 5, nome: 'Correio do bairro', ocupacao: 'agência postal e telégrafo' },
      { numero: 7, nome: 'Associação de Comerciantes', ocupacao: 'sede; secretário, Sr. H. Crewe' },
      { numero: 8, nome: 'Lowry & Filho', ocupacao: 'livreiros' },
    ],
  },
  {
    rua: 'Praça dos Arcos',
    moradores: [
      { numero: 2, nome: 'Quill, Ambrose', ocupacao: 'cavalheiro' },
      { numero: 4, nome: 'Fairweather, Sra. L.', ocupacao: 'viúva' },
      { numero: 7, nome: 'Okafor, Dr. J.', ocupacao: 'médico' },
      {
        numero: 9,
        nome: 'Crewe, Sr. Hollis',
        ocupacao: 'secretário da Associação de Comerciantes; senhorio',
      },
    ],
  },
  {
    rua: 'Praça do Mercado',
    moradores: [
      { numero: 1, nome: 'Mercado coberto', ocupacao: 'feira de sábado e quermesses' },
      { numero: 6, nome: 'Ponto de cabriolés', ocupacao: 'carros de aluguel, dia e noite' },
    ],
  },
  {
    rua: 'Rua da Ferradura',
    moradores: [
      { numero: 5, nome: 'Bell, Sra. M.', ocupacao: 'costureira' },
      { numero: 9, nome: 'Bramble, T.', ocupacao: 'quitandeiro' },
      { numero: 12, nome: 'Confeitaria Ashby', ocupacao: 'confeitaria' },
      { numero: 14, nome: 'Taverna do Ganso Cinzento', ocupacao: 'taverna' },
      { numero: 22, nome: 'Hale, Srta. R.', ocupacao: 'caixeira' },
    ],
  },
  {
    rua: 'Rua do Arsenal',
    moradores: [
      { numero: 3, nome: 'Pell & Filho', ocupacao: 'fechaduras e cofres' },
      { numero: 10, nome: 'Tull, R.', ocupacao: 'ferreiro' },
      { numero: 14, nome: 'Pratt, G.', ocupacao: 'escriturário' },
    ],
  },
  {
    rua: 'Rua dos Chapeleiros',
    moradores: [
      { numero: 6, nome: 'Penn & Cia.', ocupacao: 'luvas e bengalas' },
      { numero: 12, nome: 'Chapelaria Marsh', ocupacao: 'chapéus para cavalheiros' },
      { numero: 15, nome: 'Brigg, Srta. N.', ocupacao: 'caixeira (quarto no sótão)' },
      { numero: 19, nome: 'Calloway, Sra. E.', ocupacao: 'pensão familiar' },
    ],
  },
  {
    rua: 'Rua da Ponte Velha',
    moradores: [
      { numero: 3, nome: 'Pym, Dr. E.', ocupacao: 'médico' },
      { numero: 11, nome: 'Moss, P.', ocupacao: 'relojoeiro' },
      { numero: 21, nome: 'Joalheria Ferrand', ocupacao: 'joalheiros; a família mora no andar de cima' },
      { numero: 24, nome: 'Café Odeon', ocupacao: 'café e salão de leitura' },
    ],
  },
  {
    rua: 'Rua das Tílias',
    moradores: [
      { numero: 2, nome: 'Whitlock, Rev. A.', ocupacao: 'pároco' },
      { numero: 4, nome: 'Voss, Madame C.', ocupacao: 'modista, ateliê e residência' },
      { numero: 6, nome: 'Vane, Sr. C.', ocupacao: 'professor de música' },
      { numero: 9, nome: 'Ingram, Srta. M.', ocupacao: 'governanta' },
    ],
  },
  {
    rua: 'Rua do Poço',
    moradores: [
      { numero: 3, nome: 'Fenwick, B.', ocupacao: 'carregador' },
      { numero: 7, nome: 'Rook, Sra. A.', ocupacao: 'engomadeira; a filha Daisy faz recados' },
      { numero: 9, nome: 'Drury, S.', ocupacao: 'ajudante de joalheiro' },
      { numero: 12, nome: 'Cuthbert, Sra. H.', ocupacao: 'lavadeira' },
    ],
  },
  {
    rua: 'Travessa das Lanternas',
    moradores: [
      { numero: 5, nome: 'Teatro Pequeno', ocupacao: 'variedades' },
      { numero: 7, nome: 'Oficina Tapp', ocupacao: 'imitações e adereços para teatro' },
    ],
  },
  {
    rua: 'Travessa dos Tanoeiros',
    moradores: [
      {
        numero: 3,
        nome: 'Casa de Penhores Wexley',
        ocupacao: 'penhores; o Sr. S. Wexley mora no andar de cima',
      },
      { numero: 8, nome: 'Grimsby, J.', ocupacao: 'tanoeiro' },
      { numero: 11, nome: 'Sallow, V.', ocupacao: 'sem ocupação declarada' },
    ],
  },
]

const semAcento = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

/** Ruas e moradores que contêm o texto (nome, ocupação, rua ou número), sem ligar para acentos. */
export function buscar(texto: string): Rua[] {
  const t = semAcento(texto.trim())
  if (!t) return ANUARIO
  return ANUARIO.map((r) => {
    if (semAcento(r.rua).includes(t)) return r
    const moradores = r.moradores.filter((m) => semAcento(`${m.numero} ${m.nome} ${m.ocupacao}`).includes(t))
    return { ...r, moradores }
  }).filter((r) => r.moradores.length > 0)
}
