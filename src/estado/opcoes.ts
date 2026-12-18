import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Volumes } from '../som/som'

export type Tratamento = 'examinador' | 'examinadora'

/** Tamanho do documento ampliado para leitura (GDD 7, acessibilidade). */
export type Leitura = 'normal' | 'grande' | 'maior'

/** Quanto o documento ampliado pode crescer e o espaço que ele pode ocupar no palco. */
export const LEITURA: Record<Leitura, { rotulo: string; maximo: number; altura: number; largura: number }> = {
  normal: { rotulo: 'Normal', maximo: 2.2, altura: 560, largura: 900 },
  grande: { rotulo: 'Grande', maximo: 2.7, altura: 640, largura: 940 },
  maior: { rotulo: 'Maior', maximo: 3.2, altura: 700, largura: 960 },
}

interface Opcoes {
  /** Troca a letra cursiva dos documentos por Atkinson Hyperlegible. */
  letraLegivel: boolean
  leitura: Leitura
  /** Modo relaxado: sem relógio, fora do ranking. */
  relaxado: boolean
  /** Som ambiente e efeitos (GDD 8). */
  som: Volumes
  /** Como o jogo trata quem joga (GDD 3): escolhido no menu na primeira visita. */
  tratamento: Tratamento | null
  /** Apelido no ranking (GDD 10); sem ele, as notas não saem do navegador. */
  apelido: string | null
  mudar: (
    o: Partial<Pick<Opcoes, 'letraLegivel' | 'leitura' | 'relaxado' | 'som' | 'tratamento' | 'apelido'>>,
  ) => void
}

export const useOpcoes = create<Opcoes>()(
  persist(
    (set) => ({
      letraLegivel: false,
      leitura: 'normal',
      relaxado: false,
      som: { ligado: true, ambiente: 0.5, efeitos: 0.7 },
      tratamento: null,
      apelido: null,
      mudar: (o) => set(o),
    }),
    {
      name: 'tinta-neblina:opcoes',
      version: 4,
      // A versão 2 trouxe o som, a 3 o tratamento e a 4 o apelido; o resto fica como estava.
      migrate: (salvo) => salvo as Opcoes,
    },
  ),
)

/** Escala do documento ampliado para caber no espaço da opção de leitura. */
export function escalaDeLeitura(tamanho: [number, number], leitura: Leitura): number {
  const l = LEITURA[leitura]
  return Math.min(l.maximo, l.altura / tamanho[1], l.largura / tamanho[0])
}
