/**
 * Física de mola dos papéis. Cada corpo persegue um alvo (posição, rotação e
 * escala); o laço só roda enquanto algum corpo está em movimento e pinta com
 * transform, sem passar pelo React, para manter 60 quadros por segundo.
 */

export interface Corpo {
  el: HTMLElement
  w: number
  h: number
  x: number
  y: number
  r: number
  s: number
  vx: number
  vy: number
  vr: number
  vs: number
  tx: number
  ty: number
  tr: number
  ts: number
  /** Enquanto arrastado, a posição segue o ponteiro e só a rotação tem mola. */
  preso: boolean
}

const RIGIDEZ = 260
const AMORTECIMENTO = 26
const PARADO = 0.02

export function criarCorpo(el: HTMLElement, w: number, h: number, x: number, y: number, r: number): Corpo {
  return { el, w, h, x, y, r, s: 1, vx: 0, vy: 0, vr: 0, vs: 0, tx: x, ty: y, tr: r, ts: 1, preso: false }
}

export function pintar(c: Corpo) {
  c.el.style.transform = `translate3d(${(c.x - c.w / 2).toFixed(2)}px,${(c.y - c.h / 2).toFixed(2)}px,0) rotate(${c.r.toFixed(3)}deg) scale(${c.s.toFixed(4)})`
}

function passo(c: Corpo, dt: number) {
  const mola = (pos: number, vel: number, alvo: number): [number, number] => {
    const a = RIGIDEZ * (alvo - pos) - AMORTECIMENTO * vel
    const v = vel + a * dt
    return [pos + v * dt, v]
  }
  if (!c.preso) {
    ;[c.x, c.vx] = mola(c.x, c.vx, c.tx)
    ;[c.y, c.vy] = mola(c.y, c.vy, c.ty)
  }
  ;[c.r, c.vr] = mola(c.r, c.vr, c.tr)
  ;[c.s, c.vs] = mola(c.s, c.vs, c.ts)
  const quieto =
    Math.abs(c.tx - c.x) + Math.abs(c.ty - c.y) + Math.abs(c.tr - c.r) + Math.abs(c.ts - c.s) * 100 <
      PARADO && Math.abs(c.vx) + Math.abs(c.vy) + Math.abs(c.vr) + Math.abs(c.vs) * 100 < PARADO
  if (quieto && !c.preso) {
    c.x = c.tx
    c.y = c.ty
    c.r = c.tr
    c.s = c.ts
    c.vx = c.vy = c.vr = c.vs = 0
  }
  pintar(c)
  return !quieto || c.preso
}

export function criarLaco() {
  const ativos = new Set<Corpo>()
  let quadro = 0
  let antes = 0
  const reduzido = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

  const rodar = (agora: number) => {
    const dt = Math.min(0.032, (agora - antes) / 1000 || 0.016)
    antes = agora
    for (const c of ativos) {
      if (reduzido && !c.preso) {
        c.x = c.tx
        c.y = c.ty
        c.r = c.tr
        c.s = c.ts
        pintar(c)
        ativos.delete(c)
      } else if (!passo(c, dt)) ativos.delete(c)
    }
    quadro = ativos.size ? requestAnimationFrame(rodar) : 0
  }

  return {
    acordar(c: Corpo) {
      ativos.add(c)
      if (!quadro) {
        antes = performance.now()
        quadro = requestAnimationFrame(rodar)
      }
    },
    parar() {
      cancelAnimationFrame(quadro)
      quadro = 0
      ativos.clear()
    },
  }
}
