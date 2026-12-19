import { create } from 'zustand'
import type { Entrega } from '../caso/pontuacao'
import { useOpcoes } from '../estado/opcoes'
import type { LinhaRanking } from './servidor'

/**
 * O lado do navegador do ranking. Cada navegador é um jogador: um
 * identificador sorteado na primeira visita, sem conta nem senha.
 */

const CHAVE_JOGADOR = 'tinta-neblina:jogador'

export function jogadorId(): string {
  let id = localStorage.getItem(CHAVE_JOGADOR)
  if (!id) {
    id = crypto.randomUUID()
    localStorage.setItem(CHAVE_JOGADOR, id)
  }
  return id
}

/**
 * Pede ao servidor o registro de início de uma partida ranqueada. Sem conexão
 * devolve null: o jogo segue, só a nota não entra no ranking.
 */
export async function pedirInicio(casoId: string): Promise<string | null> {
  try {
    const resposta = await fetch('/api/inicio', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jogador: jogadorId(), caso: casoId }),
    })
    if (!resposta.ok) return null
    const corpo = (await resposta.json().catch(() => ({}))) as { inicio?: unknown }
    return typeof corpo.inicio === 'string' ? corpo.inicio : null
  } catch {
    return null
  }
}

/** O que aconteceu com a nota do último relatório resolvido. */
export type SituacaoEnvio =
  | { estado: 'enviando' }
  | { estado: 'gravada'; pontos: number }
  | { estado: 'sem-apelido' }
  | { estado: 'fora'; motivo: 'relaxado' | 'sem-relogio' }
  | { estado: 'falhou'; mensagem: string }

export const useEnvio = create<{ casoId: string | null; situacao: SituacaoEnvio | null }>()(() => ({
  casoId: null,
  situacao: null,
}))

const marcar = (casoId: string, situacao: SituacaoEnvio) => useEnvio.setState({ casoId, situacao })

/**
 * Manda o relatório resolvido para o servidor, que recalcula a nota. Fica de
 * fora o caso sem relógio, o caso em que o modo relaxado foi usado e quem
 * ainda não escolheu apelido.
 */
export async function enviarNota(
  casoId: string,
  entrega: Entrega,
  relaxado: boolean,
  inicio: string | null = null,
) {
  if (relaxado) return marcar(casoId, { estado: 'fora', motivo: 'relaxado' })
  if (entrega.tempoRestante === null) return marcar(casoId, { estado: 'fora', motivo: 'sem-relogio' })
  const apelido = useOpcoes.getState().apelido
  if (!apelido) return marcar(casoId, { estado: 'sem-apelido' })
  marcar(casoId, { estado: 'enviando' })
  try {
    const resposta = await fetch('/api/ranking', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jogador: jogadorId(), apelido, caso: casoId, entrega, inicio }),
    })
    const corpo = (await resposta.json().catch(() => ({}))) as { pontos?: number; erro?: string }
    if (!resposta.ok || corpo.pontos === undefined)
      return marcar(casoId, { estado: 'falhou', mensagem: corpo.erro ?? 'O ranking está fora do ar.' })
    marcar(casoId, { estado: 'gravada', pontos: corpo.pontos })
  } catch {
    marcar(casoId, { estado: 'falhou', mensagem: 'O ranking está fora do ar.' })
  }
}

/** Apaga no servidor as notas e o apelido deste navegador. */
export async function apagarMeusDados(): Promise<boolean> {
  const id = localStorage.getItem(CHAVE_JOGADOR)
  if (!id) return true
  try {
    const resposta = await fetch('/api/ranking', {
      method: 'DELETE',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jogador: id }),
    })
    return resposta.ok
  } catch {
    return false
  }
}

export async function buscarRanking(caso: string | null): Promise<LinhaRanking[]> {
  const params = new URLSearchParams({ jogador: jogadorId() })
  if (caso) params.set('caso', caso)
  const resposta = await fetch(`/api/ranking?${params}`)
  if (!resposta.ok) throw new Error('fora do ar')
  const corpo = (await resposta.json()) as { linhas: LinhaRanking[] }
  return corpo.linhas
}
