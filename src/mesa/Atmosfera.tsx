import { useEffect, useRef, useState } from 'react'
import { avancarNeblina, cintilacao, JANELA, LAMPIAO, luzDaJanela } from './neblina'

const LARGURA = 1280
const ALTURA = 720

/** Textura pintada num canvas 2D: gradientes macios ficam mais leves assim do que em geometria. */
function pintar(largura: number, altura: number, desenho: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas')
  c.width = largura
  c.height = altura
  desenho(c.getContext('2d')!)
  return c
}

function radial(tamanho: number, paradas: Array<[number, string]>) {
  return pintar(tamanho, tamanho, (g) => {
    const r = tamanho / 2
    const grad = g.createRadialGradient(r, r, 0, r, r, r)
    for (const [p, cor] of paradas) grad.addColorStop(p, cor)
    g.fillStyle = grad
    g.fillRect(0, 0, tamanho, tamanho)
  })
}

function temWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') ?? c.getContext('webgl'))
  } catch {
    return false
  }
}

/**
 * Neblina na janela e luz do lampião sobre a mesa (GDD 8), desenhadas com
 * PixiJS numa camada que não recebe cliques. Sem WebGL, a mesa fica com a luz
 * fixa do CSS. `progresso` é a fração do prazo já gasta: a rua escurece e os
 * lampiões de fora acendem.
 */
export function Atmosfera({ progresso }: { progresso: number }) {
  const host = useRef<HTMLDivElement>(null)
  const progressoAtual = useRef(progresso)
  const [pronta, setPronta] = useState(false)

  useEffect(() => {
    progressoAtual.current = progresso
  }, [progresso])

  useEffect(() => {
    const alvo = host.current
    if (!alvo || !temWebGL()) return
    let cancelado = false
    let destruir = () => {}

    void (async () => {
      // pixi.js/unsafe-eval troca o código gerado com eval por funções prontas:
      // assim a política de segurança do site (public/_headers) não precisa liberar eval.
      const [{ Application, Container, Graphics, Sprite, Texture }] = await Promise.all([
        import('pixi.js'),
        import('pixi.js/unsafe-eval'),
      ])
      const app = new Application()
      try {
        await app.init({
          width: LARGURA,
          height: ALTURA,
          backgroundAlpha: 0,
          antialias: false,
          // Luz e neblina são macias: meia resolução basta e pesa um quarto.
          resolution: 0.5,
          autoDensity: true,
          preference: 'webgl',
        })
      } catch {
        return
      }
      if (cancelado) {
        app.destroy(true, { children: true, texture: true })
        return
      }
      app.canvas.setAttribute('aria-hidden', 'true')
      alvo.appendChild(app.canvas)

      // Cantos no escuro: papéis levados para a borda escurecem (GDD 8, Luz).
      const vinheta = new Sprite(
        Texture.from(
          pintar(320, 180, (g) => {
            const grad = g.createRadialGradient(160, 118, 30, 160, 118, 200)
            grad.addColorStop(0, 'rgba(8,4,2,0)')
            grad.addColorStop(0.45, 'rgba(8,4,2,0.06)')
            grad.addColorStop(1, 'rgba(8,4,2,0.62)')
            g.fillStyle = grad
            g.fillRect(0, 0, 320, 180)
          }),
        ),
      )
      vinheta.width = LARGURA
      vinheta.height = ALTURA

      // A chama do lampião: um halo quente que treme.
      const halo = new Sprite(
        Texture.from(
          radial(256, [
            [0, 'rgba(255,200,120,0.55)'],
            [0.4, 'rgba(255,170,90,0.22)'],
            [1, 'rgba(255,150,70,0)'],
          ]),
        ),
      )
      halo.anchor.set(0.5)
      halo.position.set(LAMPIAO.x, LAMPIAO.y)
      halo.width = 1000
      halo.height = 560
      halo.blendMode = 'add'

      // A rua na janela: céu, dois lampiões ao longe e fiapos de neblina.
      const rua = new Container()
      const mascara = new Graphics().rect(JANELA.x, JANELA.y, JANELA.largura, JANELA.altura).fill(0xffffff)
      rua.mask = mascara
      const ceu = new Graphics()
      const brilhoDeRua = Texture.from(
        radial(64, [
          [0, 'rgba(255,214,140,1)'],
          [0.25, 'rgba(255,190,110,0.6)'],
          [1, 'rgba(255,170,90,0)'],
        ]),
      )
      const lampioes = [
        [JANELA.x + 38, JANELA.y + 96, 54],
        [JANELA.x + 118, JANELA.y + 88, 34],
      ].map(([x, y, tam]) => {
        const s = new Sprite(brilhoDeRua)
        s.anchor.set(0.5)
        s.position.set(x, y)
        s.width = s.height = tam
        s.blendMode = 'add'
        return s
      })
      const fiapo = Texture.from(
        radial(128, [
          [0, 'rgba(210,220,222,0.9)'],
          [0.5, 'rgba(200,210,214,0.35)'],
          [1, 'rgba(190,200,205,0)'],
        ]),
      )
      const neblina = Array.from({ length: 7 }, (_, i) => {
        const s = new Sprite(fiapo)
        s.anchor.set(0.5)
        const raio = 50 + (i % 3) * 18
        s.width = raio * 2.6
        s.height = raio * 1.3
        s.position.set(
          JANELA.x + ((i * 53) % JANELA.largura),
          JANELA.y + 40 + ((i * 37) % (JANELA.altura - 40)),
        )
        return { s, raio, velocidade: 4 + (i % 4) * 2.5, fase: i * 1.3 }
      })
      rua.addChild(ceu, ...lampioes, ...neblina.map((n) => n.s))
      app.stage.addChild(mascara, rua, vinheta, halo)

      let ultimoProgresso = -1
      const pintarCeu = () => {
        const luz = luzDaJanela(progressoAtual.current)
        ceu.clear().rect(JANELA.x, JANELA.y, JANELA.largura, JANELA.altura).fill(luz.ceu)
        for (const l of lampioes) l.alpha = luz.lampioes
        ultimoProgresso = progressoAtual.current
        return luz
      }
      let luz = pintarCeu()

      let t = 0
      const quadro = (dt: number) => {
        t += dt
        if (progressoAtual.current !== ultimoProgresso) luz = pintarCeu()
        halo.alpha = cintilacao(t)
        for (const n of neblina) {
          const x = avancarNeblina(n.s.x - JANELA.x, n.velocidade, dt, JANELA.largura, n.raio) + JANELA.x
          n.s.x = x
          n.s.alpha = luz.neblina * (0.55 + 0.45 * Math.sin(t * 0.3 + n.fase) ** 2)
        }
      }
      quadro(0)

      const calmo = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      if (calmo) {
        // Sem movimento: um quadro só, redesenhado quando o prazo avança.
        app.ticker.stop()
        app.render()
        const relogio = window.setInterval(() => {
          if (progressoAtual.current === ultimoProgresso) return
          luz = pintarCeu()
          app.render()
        }, 1000)
        destruir = () => window.clearInterval(relogio)
      } else {
        app.ticker.maxFPS = 20
        app.ticker.add((tk) => quadro(tk.deltaMS / 1000))
      }

      setPronta(true)
      const antes = destruir
      destruir = () => {
        antes()
        app.destroy(true, { children: true, texture: true })
      }
    })()

    return () => {
      cancelado = true
      destruir()
    }
  }, [])

  return <div ref={host} className="atmosfera" data-testid="atmosfera" data-pronta={pronta || undefined} />
}
