import { create } from 'zustand'
import { persist } from 'zustand/middleware'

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
  mudar: (o: Partial<Pick<Opcoes, 'letraLegivel' | 'leitura' | 'relaxado'>>) => void
}

export const useOpcoes = create<Opcoes>()(
  persist(
    (set) => ({
      letraLegivel: false,
      leitura: 'normal',
      relaxado: false,
      mudar: (o) => set(o),
    }),
    { name: 'tinta-neblina:opcoes', version: 1 },
  ),
)

/** Escala do documento ampliado para caber no espaço da opção de leitura. */
export function escalaDeLeitura(tamanho: [number, number], leitura: Leitura): number {
  const l = LEITURA[leitura]
  return Math.min(l.maximo, l.altura / tamanho[1], l.largura / tamanho[0])
}
