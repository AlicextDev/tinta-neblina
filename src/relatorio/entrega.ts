import type { Entrega, Resposta } from '../caso/pontuacao'
import { Pergunta, type Caso } from '../caso/schema'
import type { NivelDica } from '../caso/dicas'
import type { Recorte } from '../caderno/recortes'
import { paraPontuacao, type Fio } from '../quadro/fios'

/** Uma resposta do relatório enquanto o jogador preenche: opção e recorte de prova. */
export interface Escolha {
  opcao?: string
  recorte?: string
}

export type Escolhas = Partial<Record<Pergunta, Escolha>>

export const PERGUNTAS: Record<Pergunta, string> = {
  quem: 'Quem cometeu o crime?',
  como: 'Como foi feito?',
  porque: 'Por quê?',
}

/** O botão “Assinar e entregar” só libera com as três respostas e as três provas. */
export function prontoParaEntregar(escolhas: Escolhas, recortes: Recorte[]): boolean {
  return Pergunta.options.every((p) => {
    const e = escolhas[p]
    return !!e?.opcao && !!e.recorte && recortes.some((r) => r.id === e.recorte)
  })
}

export function montarEntrega(
  caso: Caso,
  estado: { escolhas: Escolhas; recortes: Recorte[]; fios: Fio[]; dicas: NivelDica[] },
  tentativa: 1 | 2,
  /** Fração do prazo que sobrou (0 a 1), ou null sem relógio. */
  tempoRestante: number | null = null,
): Entrega {
  const resposta = (p: Pergunta): Resposta => {
    const e = estado.escolhas[p]
    const recorte = estado.recortes.find((r) => r.id === e?.recorte)
    return { escolha: e?.opcao ?? '', prova: recorte?.trecho ?? null }
  }
  return {
    respostas: { quem: resposta('quem'), como: resposta('como'), porque: resposta('porque') },
    ligacoes: paraPontuacao(estado.fios, estado.recortes),
    dicas: estado.dicas,
    dicasGratis: caso.dicasGratis,
    tempoRestante,
    tentativa,
  }
}

const COMENTARIOS = [
  '',
  'Chegamos lá, mas este relatório não se sustentaria num tribunal.',
  'Chegamos lá, mas este relatório não se sustentaria num tribunal.',
  'Resolvido, mas com ajuda demais ou provas frágeis.',
  'Bom trabalho. Um ou outro detalhe a lapidar.',
  'Impecável. Cada resposta com seu papel.',
]

export function comentarioDoInspetor(lupas: number): string {
  return COMENTARIOS[lupas] || 'Não foi desta vez. Leia a solução e guarde o método para o próximo caso.'
}
