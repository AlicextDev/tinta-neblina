import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Resultado } from '../caso/pontuacao'

/**
 * Progresso entre casos (GDD 5.2): resolver um caso destrava o próximo, e a
 * nota não bloqueia o avanço. Fica salvo no navegador, à parte da mesa.
 */

export interface Conclusao {
  total: number
  lupas: Resultado['lupas']
}

interface EstadoProgresso {
  /** Melhor resultado de cada caso resolvido. */
  resolvidos: Record<string, Conclusao>
  registrar: (casoId: string, r: Resultado) => void
}

export const useProgresso = create<EstadoProgresso>()(
  persist(
    (set) => ({
      resolvidos: {},
      registrar: (casoId, r) =>
        set((s) => {
          if (!r.resolvido) return s
          const antes = s.resolvidos[casoId]
          if (antes && antes.total >= r.total) return s
          return { resolvidos: { ...s.resolvidos, [casoId]: { total: r.total, lupas: r.lupas } } }
        }),
    }),
    { name: 'tinta-neblina:progresso', version: 1 },
  ),
)

/** Ids dos casos que podem ser jogados: o primeiro e cada um que vem depois de um resolvido. */
export function liberados(ordem: string[], resolvidos: Record<string, Conclusao>): Set<string> {
  const ok = new Set<string>()
  ordem.forEach((id, i) => {
    if (i === 0 || resolvidos[ordem[i - 1]] || resolvidos[id]) ok.add(id)
  })
  return ok
}

/** O caso seguinte na ordem, se houver. */
export function proximo(ordem: string[], id: string): string | null {
  const i = ordem.indexOf(id)
  return i >= 0 && i < ordem.length - 1 ? ordem[i + 1] : null
}
