import type { Caso } from './schema'

/**
 * Relógio de bolso do caso (GDD 4.6). O tempo conta só com a pasta aberta,
 * a página visível e o caso ainda sem resultado. Funções puras.
 */

/** O telegrama ao inspetor custa tempo no relógio, não pontos (GDD 4.10). */
export const CUSTO_TELEGRAMA_MS = 3 * 60_000

/** Um intervalo maior que este (computador dormindo, aba congelada) conta só até aqui. */
export const PASSO_MAXIMO_MS = 5_000

/** Prazo do caso em milissegundos, ou null quando não há relógio (tutorial ou modo relaxado). */
export function prazoMs(caso: Pick<Caso, 'tempoLimiteMin'>, relaxado: boolean): number | null {
  if (relaxado || caso.tempoLimiteMin === null) return null
  return caso.tempoLimiteMin * 60_000
}

export function restanteMs(prazo: number, gasto: number): number {
  return Math.max(0, prazo - gasto)
}

/** Fração do prazo que sobrou, de 0 a 1, para o bônus de tempo; null sem relógio. */
export function fracaoRestante(prazo: number | null, gasto: number): number | null {
  if (prazo === null) return null
  return restanteMs(prazo, gasto) / prazo
}

/** Soma um intervalo ao tempo gasto, ignorando saltos grandes. */
export function avancar(gasto: number, delta: number): number {
  return gasto + Math.min(PASSO_MAXIMO_MS, Math.max(0, delta))
}

/** "mm:ss", arredondando para cima: o relógio só mostra 00:00 quando o prazo acabou. */
export function formatarRelogio(ms: number): string {
  const s = Math.ceil(Math.max(0, ms) / 1000)
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

/** O mesmo tempo por extenso, para o leitor de tela. */
export function relogioPorExtenso(ms: number): string {
  const s = Math.ceil(Math.max(0, ms) / 1000)
  const m = Math.floor(s / 60)
  const r = s % 60
  if (s === 0) return 'prazo esgotado'
  const min = m === 1 ? '1 minuto' : `${m} minutos`
  const seg = r === 1 ? '1 segundo' : `${r} segundos`
  if (m === 0) return seg
  return r === 0 ? min : `${min} e ${seg}`
}
