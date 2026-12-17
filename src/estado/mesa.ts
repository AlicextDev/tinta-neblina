import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/** Posição de um papel na mesa: centro (x, y) no palco de 1280 × 720 e rotação. */
export interface Pose {
  x: number
  y: number
  r: number
}

interface EstadoMesa {
  casoId: string | null
  pastaAberta: boolean
  /** Papéis que já saíram da pasta ou do escaninho, com a última posição. */
  poses: Record<string, Pose>
  /** Ordem de empilhamento: o último está por cima. */
  pilha: string[]
  iniciarCaso: (casoId: string) => void
  abrirPasta: (naMesa: Record<string, Pose>) => void
  porNaMesa: (id: string, pose: Pose) => void
  mover: (id: string, pose: Pose) => void
  trazerParaFrente: (id: string) => void
  arrumar: (poses: Record<string, Pose>) => void
  recomecar: () => void
}

const vazio = { pastaAberta: false, poses: {}, pilha: [] }

export const useMesa = create<EstadoMesa>()(
  persist(
    (set, get) => ({
      casoId: null,
      ...vazio,
      iniciarCaso: (casoId) => {
        if (get().casoId !== casoId) set({ casoId, ...vazio })
      },
      abrirPasta: (naMesa) =>
        set((s) => ({
          pastaAberta: true,
          poses: { ...naMesa, ...s.poses },
          pilha: [...s.pilha, ...Object.keys(naMesa).filter((id) => !s.pilha.includes(id))],
        })),
      porNaMesa: (id, pose) =>
        set((s) => ({ poses: { ...s.poses, [id]: pose }, pilha: [...s.pilha.filter((p) => p !== id), id] })),
      mover: (id, pose) => set((s) => ({ poses: { ...s.poses, [id]: pose } })),
      trazerParaFrente: (id) =>
        set((s) => (s.pilha.at(-1) === id ? s : { pilha: [...s.pilha.filter((p) => p !== id), id] })),
      arrumar: (poses) => set((s) => ({ poses: { ...s.poses, ...poses } })),
      recomecar: () => set({ ...vazio }),
    }),
    { name: 'tinta-neblina:mesa', version: 1 },
  ),
)
