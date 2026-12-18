import type { Pergunta, Solucao, TipoLigacao } from './schema'

/**
 * Pontuação de um caso (GDD, seção 5.1). Função pura: roda igual no navegador
 * (modo relaxado) e na função do servidor (modo ranqueado).
 */

export const PONTOS: Record<Pergunta, number> = { quem: 300, como: 200, porque: 200 }
export const PONTOS_DEDUCAO = 50
export const PENALIDADE_LIGACAO_ERRADA = 25
export const BONUS_TEMPO_MAX = 150
export const CUSTO_DICA: Record<1 | 2 | 3, number> = { 1: 5, 2: 10, 3: 20 }
export const PENALIDADE_SEGUNDA_TENTATIVA = 0.25

export interface Resposta {
  /** Opção escolhida. */
  escolha: string
  /** Trecho (`t-…`) do recorte anexado como prova, ou null se nenhum. */
  prova: string | null
}

export interface Ligacao {
  /** Trecho do recorte de origem. */
  de: string
  /** `alibi:<suspeito>`, `motivo:<suspeito>` ou o id de outro recorte. */
  para: string
  tipo: TipoLigacao
}

export interface Entrega {
  respostas: Record<Pergunta, Resposta>
  ligacoes: Ligacao[]
  /** Dicas abertas (1, 2 e 3). */
  dicas: Array<1 | 2 | 3>
  dicasGratis: boolean
  /** Fração do tempo que sobrou, de 0 a 1; null quando o caso não tem relógio. */
  tempoRestante: number | null
  /** 1 ou 2. */
  tentativa: 1 | 2
}

export interface Resultado {
  resolvido: boolean
  /** Na primeira tentativa errada o relatório volta para o jogador. */
  devolvido: boolean
  linhas: Array<{ pergunta: Pergunta; pontos: number; provaCerta: boolean }>
  deducoes: { encontradas: boolean[]; erradas: number; pontos: number }
  bonusTempo: number
  descontoDicas: number
  total: number
  lupas: 0 | 1 | 2 | 3 | 4 | 5
}

const ehTag = (alvo: string) => alvo.startsWith('alibi:') || alvo.startsWith('motivo:')

type Deducao = Solucao['deducoes'][number]

/** A ligação prova a dedução se sai do trecho dela (ou de uma alternativa) para o mesmo alvo, com o mesmo tipo. */
const prova = (d: Deducao, l: Ligacao) =>
  (l.de === d.de || !!d.alternativas?.includes(l.de)) && l.para === d.para && l.tipo === d.tipo

export function avaliarDeducoes(solucao: Solucao, ligacoes: Ligacao[]) {
  const encontradas = solucao.deducoes.map((d) => ligacoes.some((l) => prova(d, l)))
  // Ligações entre dois recortes não valem nem tiram pontos.
  const erradas = ligacoes.filter((l) => ehTag(l.para) && !solucao.deducoes.some((d) => prova(d, l))).length
  const achadas = encontradas.filter(Boolean).length
  const pontos = Math.max(0, achadas * PONTOS_DEDUCAO - erradas * PENALIDADE_LIGACAO_ERRADA)
  return { encontradas, erradas, pontos }
}

export function lupas(total: number): Resultado['lupas'] {
  if (total >= 900) return 5
  if (total >= 750) return 4
  if (total >= 550) return 3
  if (total >= 350) return 2
  return 1
}

export function pontuar(solucao: Solucao, entrega: Entrega): Resultado {
  const perguntas = Object.keys(PONTOS) as Pergunta[]
  const certas = perguntas.every((p) => entrega.respostas[p].escolha === solucao.respostas[p].resposta)
  const deducoes = avaliarDeducoes(solucao, entrega.ligacoes)

  if (!certas) {
    return {
      resolvido: false,
      devolvido: entrega.tentativa === 1,
      linhas: [],
      deducoes,
      bonusTempo: 0,
      descontoDicas: 0,
      total: 0,
      lupas: 0,
    }
  }

  const linhas = perguntas.map((p) => {
    const prova = entrega.respostas[p].prova
    const provaCerta = prova !== null && solucao.respostas[p].provas.includes(prova)
    return { pergunta: p, pontos: provaCerta ? PONTOS[p] : PONTOS[p] / 2, provaCerta }
  })

  const restante = entrega.tempoRestante
  const bonusTempo =
    restante === null ? BONUS_TEMPO_MAX : Math.round(BONUS_TEMPO_MAX * Math.min(1, Math.max(0, restante)))

  const descontoDicas = entrega.dicasGratis
    ? 0
    : [...new Set(entrega.dicas)].reduce((s, n) => s + CUSTO_DICA[n], 0)

  let total = linhas.reduce((s, l) => s + l.pontos, 0) + deducoes.pontos + bonusTempo
  total *= 1 - descontoDicas / 100
  if (entrega.tentativa === 2) total *= 1 - PENALIDADE_SEGUNDA_TENTATIVA
  total = Math.round(total)

  return {
    resolvido: true,
    devolvido: false,
    linhas,
    deducoes,
    bonusTempo,
    descontoDicas,
    total,
    lupas: lupas(total),
  }
}
