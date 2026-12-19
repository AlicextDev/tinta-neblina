import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { armazenamentoAdiado } from './armazenamento'
import type { Resultado } from '../caso/pontuacao'
import { avancar } from '../caso/relogio'
import type { Pergunta, TipoLigacao } from '../caso/schema'
import type { NivelDica } from '../caso/dicas'
import { MAX_RECORTES, type Recorte } from '../caderno/recortes'
import { ligar, semRecorte, type Fio } from '../quadro/fios'
import type { Escolha, Escolhas } from '../relatorio/entrega'

/** Posição de um papel na mesa: centro (x, y) no palco de 1280 × 720 e rotação. */
export interface Pose {
  x: number
  y: number
  r: number
}

export type AbaCaderno = 'recortes' | 'suspeitos' | 'notas'

interface Partida {
  pastaAberta: boolean
  /** Papéis que já saíram da pasta ou do escaninho, com a última posição. */
  poses: Record<string, Pose>
  /** Ordem de empilhamento: o último está por cima. */
  pilha: string[]
  /** Lupa pega no escaninho (fica ligada sem segurar Shift). */
  lupa: boolean
  /** Lâmpada de exame acesa (Arquivo 2): a mesa escurece e a tinta invisível aparece. */
  lampada: boolean
  /** Papéis virados, mostrando o verso. */
  versos: string[]
  /** Envelopes de dica abertos, na ordem em que foram abertos. */
  dicas: NivelDica[]
  caderno: { aberto: boolean; aba: AbaCaderno }
  recortes: Recorte[]
  /** Último número de recorte usado; nunca volta, para os ids não se repetirem. */
  seq: number
  notas: string
  fios: Fio[]
  /** Posição de cada recorte no quadro de conexões (canto superior esquerdo). */
  noQuadro: Record<string, [number, number]>
  escolhas: Escolhas
  /** Relatórios entregues: 1 depois de um devolvido, 2 quando o caso fechou. */
  tentativas: 0 | 1 | 2
  resultado: Resultado | null
  /** Tempo de relógio já gasto no caso, em milissegundos (GDD 4.6). */
  gastoMs: number
  /** Telegrama ao inspetor já mandado (um por caso). */
  telegrama: boolean
  /** O modo relaxado foi usado neste caso: fica fora do ranking. */
  relaxado: boolean
  /** Registro de início que o servidor do ranking deu quando a pasta abriu (null sem conexão). */
  inicioRanking: string | null
}

interface EstadoMesa extends Partida {
  casoId: string | null
  iniciarCaso: (casoId: string) => void
  abrirPasta: (naMesa: Record<string, Pose>) => void
  porNaMesa: (id: string, pose: Pose) => void
  mover: (id: string, pose: Pose) => void
  trazerParaFrente: (id: string) => void
  arrumar: (poses: Record<string, Pose>) => void
  alternarLupa: () => void
  alternarLampada: (acesa?: boolean) => void
  /** Vira o papel; com `verso`, põe no lado pedido. */
  virar: (id: string, verso?: boolean) => void
  abrirDica: (n: NivelDica) => void
  abrirCaderno: (aberto: boolean, aba?: AbaCaderno) => void
  guardarRecorte: (recorte: Recorte) => void
  jogarFora: (id: string) => void
  escreverNotas: (notas: string) => void
  ligarFio: (a: string, b: string, tipo: TipoLigacao) => void
  desfazerFio: (i: number) => void
  moverNoQuadro: (id: string, pos: [number, number]) => void
  escolher: (p: Pergunta, e: Escolha) => void
  registrarEntrega: (resultado: Resultado) => void
  passarTempo: (ms: number) => void
  mandarTelegrama: (custoMs: number) => void
  usarModoRelaxado: () => void
  guardarInicioRanking: (id: string) => void
  recomecar: () => void
}

export const partidaNova = (): Partida => ({
  pastaAberta: false,
  poses: {},
  pilha: [],
  lupa: false,
  lampada: false,
  versos: [],
  dicas: [],
  caderno: { aberto: true, aba: 'recortes' },
  recortes: [],
  seq: 0,
  notas: '',
  fios: [],
  noQuadro: {},
  escolhas: {},
  tentativas: 0,
  resultado: null,
  gastoMs: 0,
  telegrama: false,
  relaxado: false,
  inicioRanking: null,
})

export const useMesa = create<EstadoMesa>()(
  persist(
    (set, get) => ({
      casoId: null,
      ...partidaNova(),
      iniciarCaso: (casoId) => {
        if (get().casoId !== casoId) set({ casoId, ...partidaNova() })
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
      alternarLupa: () => set((s) => ({ lupa: !s.lupa })),
      alternarLampada: (acesa) => set((s) => ({ lampada: acesa ?? !s.lampada })),
      virar: (id, verso) =>
        set((s) => {
          const virado = s.versos.includes(id)
          if ((verso ?? !virado) === virado) return s
          return { versos: virado ? s.versos.filter((v) => v !== id) : [...s.versos, id] }
        }),
      abrirDica: (n) => set((s) => (s.dicas.includes(n) ? s : { dicas: [...s.dicas, n] })),
      abrirCaderno: (aberto, aba) => set((s) => ({ caderno: { aberto, aba: aba ?? s.caderno.aba } })),
      guardarRecorte: (recorte) =>
        set((s) => ({
          recortes: [recorte, ...s.recortes].slice(0, MAX_RECORTES),
          seq: Math.max(s.seq, Number(recorte.id.slice(1))),
          caderno: { aberto: true, aba: 'recortes' },
        })),
      jogarFora: (id) =>
        set((s) => {
          const { [id]: _fora, ...noQuadro } = s.noQuadro
          const escolhas: Escolhas = {}
          for (const [p, e] of Object.entries(s.escolhas) as Array<[Pergunta, Escolha]>)
            escolhas[p] = e.recorte === id ? { opcao: e.opcao } : e
          return {
            recortes: s.recortes.filter((r) => r.id !== id),
            fios: semRecorte(s.fios, id),
            noQuadro,
            escolhas,
          }
        }),
      escreverNotas: (notas) => set({ notas: notas.slice(0, 4000) }),
      ligarFio: (a, b, tipo) => set((s) => ({ fios: ligar(s.fios, a, b, tipo) })),
      desfazerFio: (i) => set((s) => ({ fios: s.fios.filter((_, k) => k !== i) })),
      moverNoQuadro: (id, pos) => set((s) => ({ noQuadro: { ...s.noQuadro, [id]: pos } })),
      escolher: (p, e) => set((s) => ({ escolhas: { ...s.escolhas, [p]: { ...s.escolhas[p], ...e } } })),
      registrarEntrega: (resultado) =>
        set((s) =>
          resultado.devolvido ? { tentativas: 1 } : { tentativas: s.tentativas === 0 ? 1 : 2, resultado },
        ),
      passarTempo: (ms) => set((s) => ({ gastoMs: avancar(s.gastoMs, ms) })),
      mandarTelegrama: (custoMs) =>
        set((s) => (s.telegrama ? s : { telegrama: true, gastoMs: s.gastoMs + custoMs })),
      usarModoRelaxado: () => set((s) => (s.relaxado ? s : { relaxado: true })),
      guardarInicioRanking: (id) => set({ inicioRanking: id }),
      recomecar: () => set(partidaNova()),
    }),
    {
      name: 'tinta-neblina:mesa',
      // O relógio muda o estado a cada segundo: a gravação espera um pouco e junta as mudanças.
      storage: createJSONStorage(() => armazenamentoAdiado(localStorage)),
      version: 5,
      // Da versão 1 (só a mesa) aproveita a posição dos papéis e zera o resto.
      migrate: (salvo, versao) => {
        const antigo = (salvo ?? {}) as Partial<EstadoMesa>
        if (versao < 2) {
          return {
            ...partidaNova(),
            casoId: antigo.casoId ?? null,
            pastaAberta: !!antigo.pastaAberta,
            poses: antigo.poses ?? {},
            pilha: antigo.pilha ?? [],
          }
        }
        // Da versão 2 para a 3 entram o relógio, o telegrama e o modo relaxado; na 4, a lâmpada e o verso;
        // na 5, o registro de início do ranking.
        return { ...partidaNova(), ...antigo } as EstadoMesa
      },
    },
  ),
)
