import { create } from 'zustand'

/** Que tela está à frente: o menu inicial ou a mesa. Não fica salvo: cada visita abre no menu. */
export type Tela = 'menu' | 'mesa'

export const useTela = create<{ tela: Tela; ir: (t: Tela) => void }>()((set) => ({
  tela: 'menu',
  ir: (tela) => set({ tela }),
}))
