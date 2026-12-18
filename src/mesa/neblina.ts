/**
 * Contas da atmosfera da mesa (GDD 8): a chama do lampião, a neblina na
 * janela e a luz lá fora, que muda conforme o tempo do caso passa. Funções
 * puras; o desenho fica em Atmosfera.tsx, com PixiJS.
 */

/** Retângulo do vidro da janela, no palco de 1280 × 720. */
export const JANELA = { x: 26, y: 26, largura: 148, altura: 154 }

/** Centro da luz do lampião sobre a mesa. */
export const LAMPIAO = { x: 640, y: 470 }

/**
 * Intensidade da chama no instante `t` (segundos), entre 0,86 e 1,04.
 * Três senos de períodos que não se repetem juntos dão um tremor irregular,
 * sem sorteio, para o desenho ser igual em toda execução.
 */
export function cintilacao(t: number): number {
  const tremor =
    Math.sin(t * 2.1) * 0.035 + Math.sin(t * 5.3 + 1.7) * 0.025 + Math.sin(t * 11.9 + 0.4) * 0.015
  return 0.95 + tremor
}

const misturar = (a: number, b: number, k: number) => a + (b - a) * k

function misturarCor(a: number, b: number, k: number): number {
  const canal = (c: number, s: number) => (c >> s) & 0xff
  const r = Math.round(misturar(canal(a, 16), canal(b, 16), k))
  const g = Math.round(misturar(canal(a, 8), canal(b, 8), k))
  const bl = Math.round(misturar(canal(a, 0), canal(b, 0), k))
  return (r << 16) | (g << 8) | bl
}

/** Cor do céu e força dos lampiões da rua para a fração do prazo já gasta (0 a 1). */
export function luzDaJanela(progresso: number) {
  const k = Math.min(1, Math.max(0, progresso))
  return {
    ceu: misturarCor(0x3a4a52, 0x10171c, k),
    neblina: misturar(0.5, 0.75, k),
    lampioes: misturar(0.35, 0.9, k),
  }
}

/** Anda um fiapo de neblina `dt` segundos para a direita e o devolve pela esquerda ao sair. */
export function avancarNeblina(
  x: number,
  velocidade: number,
  dt: number,
  largura: number,
  raio: number,
): number {
  const novo = x + velocidade * dt
  return novo - raio > largura ? -raio : novo
}
