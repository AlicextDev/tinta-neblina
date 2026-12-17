import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CasoCarregado } from '../caso/casos'
import type { Documento } from '../caso/schema'
import { useMesa, type Pose } from '../estado/mesa'
import { criarCorpo, criarLaco, pintar, type Corpo } from './mola'
import './mesa.css'
import './documentos.css'

export const LARGURA = 1280
export const ALTURA = 720
/** Linha onde a escrivaninha termina e começa o tampo da mesa. */
const TAMPO = 262
const CENTRO_PASTA: [number, number] = [640, 470]

const ESCRIVANINHA = { x: 200, y: 16, w: 880, h: 240, colunas: 6 }

function centroEscaninho(i: number): [number, number] {
  const { x, y, w, h, colunas } = ESCRIVANINHA
  const col = i % colunas
  const linha = Math.floor(i / colunas)
  const cw = w / colunas
  const ch = (h - 22) / 2
  return [x + cw * (col + 0.5), y + 22 + ch * (linha + 0.5)]
}

function limitar(d: Documento, x: number, y: number): [number, number] {
  const [w, h] = d.tamanho
  return [
    Math.min(LARGURA - w * 0.3, Math.max(w * 0.3, x)),
    Math.min(ALTURA - h * 0.25, Math.max(TAMPO + h * 0.15, y)),
  ]
}

function poseInicial(d: Documento): Pose {
  return { x: d.posicao[0], y: d.posicao[1], r: d.posicao[2] }
}

/** Espalha os papéis da mesa numa grade, sem sobrepor. */
function poseArrumada(docs: Documento[]): Record<string, Pose> {
  const ordem = [...docs]
  const n = ordem.length
  const colunas = Math.min(n, 4)
  const linhas = Math.ceil(n / colunas)
  const poses: Record<string, Pose> = {}
  ordem.forEach((d, i) => {
    const col = i % colunas
    const linha = Math.floor(i / colunas)
    const x = 170 + ((LARGURA - 340) / colunas) * (col + 0.5)
    const y = TAMPO + 60 + ((ALTURA - TAMPO - 100) / linhas) * (linha + 0.5)
    poses[d.id] = { x, y, r: i % 2 ? 1.5 : -1.5 }
  })
  return poses
}

export function Mesa({ dados }: { dados: CasoCarregado }) {
  const { caso, html } = dados
  const mesa = useMesa()
  const { iniciarCaso } = mesa
  const palco = useRef<HTMLDivElement>(null)
  const escala = useRef({ k: 1, x: 0, y: 0 })
  const corpos = useRef(new Map<string, Corpo>())
  const origens = useRef(new Map<string, [number, number]>())
  const elementos = useRef(new Map<string, HTMLDivElement>())
  const laco = useRef(criarLaco())
  const [ampliado, setAmpliado] = useState<string | null>(null)

  useEffect(() => iniciarCaso(caso.id), [caso.id, iniciarCaso])
  useEffect(() => () => laco.current.parar(), [])

  // Palco fixo de 1280 × 720, escalado para caber na janela.
  useLayoutEffect(() => {
    const ajustar = () => {
      const k = Math.min(innerWidth / LARGURA, innerHeight / ALTURA)
      const x = (innerWidth - LARGURA * k) / 2
      const y = (innerHeight - ALTURA * k) / 2
      escala.current = { k, x, y }
      if (palco.current) palco.current.style.transform = `translate(${x}px,${y}px) scale(${k})`
    }
    ajustar()
    addEventListener('resize', ajustar)
    return () => removeEventListener('resize', ajustar)
  }, [])

  const doc = useCallback((id: string) => caso.documentos.find((d) => d.id === id)!, [caso])
  const naMesa = caso.documentos.filter((d) => mesa.poses[d.id])

  // Cria o corpo de cada papel que acabou de chegar à mesa e o faz voar da origem.
  useLayoutEffect(() => {
    for (const d of naMesa) {
      const el = elementos.current.get(d.id)
      if (!el || corpos.current.get(d.id)?.el === el) continue
      const pose = mesa.poses[d.id]
      const origem = origens.current.get(d.id)
      const c = origem
        ? criarCorpo(el, d.tamanho[0], d.tamanho[1], origem[0], origem[1], 0)
        : criarCorpo(el, d.tamanho[0], d.tamanho[1], pose.x, pose.y, pose.r)
      if (origem) c.s = 0.4
      c.tx = pose.x
      c.ty = pose.y
      c.tr = pose.r
      corpos.current.set(d.id, c)
      origens.current.delete(d.id)
      pintar(c)
      laco.current.acordar(c)
    }
  })

  const paraPalco = (e: { clientX: number; clientY: number }): [number, number] => {
    const { k, x, y } = escala.current
    return [(e.clientX - x) / k, (e.clientY - y) / k]
  }

  const abrirPasta = () => {
    const poses: Record<string, Pose> = {}
    for (const d of caso.documentos.filter((d) => d.local === 'mesa')) {
      poses[d.id] = poseInicial(d)
      origens.current.set(d.id, CENTRO_PASTA)
    }
    mesa.abrirPasta(poses)
  }

  const escaninhos = caso.documentos.filter((d) => d.local === 'escaninho')
  const tirarDoEscaninho = (d: Documento, i: number) => {
    if (!mesa.pastaAberta || mesa.poses[d.id]) return
    origens.current.set(d.id, centroEscaninho(i))
    mesa.porNaMesa(d.id, poseInicial(d))
  }

  const ampliar = (id: string) => {
    const c = corpos.current.get(id)
    if (!c) return
    const d = doc(id)
    mesa.trazerParaFrente(id)
    c.tx = LARGURA / 2
    c.ty = 380
    c.tr = 0
    c.ts = Math.min(2.2, 560 / d.tamanho[1], 900 / d.tamanho[0])
    laco.current.acordar(c)
    setAmpliado(id)
  }

  const fecharAmpliado = useCallback(() => {
    if (!ampliado) return
    const c = corpos.current.get(ampliado)
    const pose = useMesa.getState().poses[ampliado]
    if (c && pose) {
      c.tx = pose.x
      c.ty = pose.y
      c.tr = pose.r
      c.ts = 1
      laco.current.acordar(c)
    }
    setAmpliado(null)
  }, [ampliado])

  const arrumar = useCallback(() => {
    if (!useMesa.getState().pastaAberta) return
    fecharAmpliado()
    const docs = caso.documentos.filter((d) => useMesa.getState().poses[d.id])
    const poses = poseArrumada(docs)
    for (const [id, p] of Object.entries(poses)) {
      const c = corpos.current.get(id)
      if (!c) continue
      c.tx = p.x
      c.ty = p.y
      c.tr = p.r
      laco.current.acordar(c)
    }
    useMesa.getState().arrumar(poses)
  }, [caso, fecharAmpliado])

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.key === 'Escape' || (e.key === ' ' && ampliado)) {
        e.preventDefault()
        fecharAmpliado()
      } else if (e.key === 'r' || e.key === 'R') arrumar()
    }
    addEventListener('keydown', tecla)
    return () => removeEventListener('keydown', tecla)
  }, [ampliado, arrumar, fecharAmpliado])

  // Arrastar: a posição segue o ponteiro; a velocidade inclina o papel.
  const arrasto = useRef<{ id: string; dx: number; dy: number; r0: number; ux: number; t: number } | null>(
    null,
  )

  const aoApertar = (id: string) => (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    if (ampliado) {
      if (ampliado !== id) fecharAmpliado()
      return
    }
    const c = corpos.current.get(id)
    if (!c) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const [px, py] = paraPalco(e)
    mesa.trazerParaFrente(id)
    arrasto.current = { id, dx: c.x - px, dy: c.y - py, r0: c.tr, ux: px, t: performance.now() }
    c.preso = true
    c.ts = 1.04
    e.currentTarget.classList.add('arrastando')
    laco.current.acordar(c)
  }

  const aoMover = (e: React.PointerEvent<HTMLDivElement>) => {
    const a = arrasto.current
    if (!a) return
    const c = corpos.current.get(a.id)!
    const [px, py] = paraPalco(e)
    const [x, y] = limitar(doc(a.id), px + a.dx, py + a.dy)
    const agora = performance.now()
    const vel = (px - a.ux) / Math.max(8, agora - a.t)
    a.ux = px
    a.t = agora
    c.x = c.tx = x
    c.y = c.ty = y
    c.tr = a.r0 + Math.max(-8, Math.min(8, vel * 6))
  }

  const aoSoltar = (e: React.PointerEvent<HTMLDivElement>) => {
    const a = arrasto.current
    if (!a) return
    arrasto.current = null
    const c = corpos.current.get(a.id)!
    c.preso = false
    c.ts = 1
    c.tr = a.r0
    e.currentTarget.classList.remove('arrastando')
    laco.current.acordar(c)
    mesa.mover(a.id, { x: c.tx, y: c.ty, r: c.tr })
  }

  return (
    <div className="vista">
      <div className="palco" ref={palco} data-testid="palco">
        <div className="parede" aria-hidden="true" />
        <div className="escrivaninha" aria-label="Escrivaninha com escaninhos">
          <div className="topo" />
          <div className="grade">
            {Array.from({ length: 12 }, (_, i) => {
              const d = escaninhos[i]
              if (d) {
                const vazio = !!mesa.poses[d.id]
                return (
                  <button
                    key={i}
                    type="button"
                    className={`escaninho${vazio ? ' vazio' : ''}`}
                    onClick={() => tirarDoEscaninho(d, i)}
                    aria-label={vazio ? `${d.nome}: já está na mesa` : `${d.nome}: levar à mesa`}
                  >
                    {!vazio && <span className="envelope" />}
                    <span className="etiqueta">
                      {vazio ? 'Examinado' : `Documento ${caso.documentos.indexOf(d) + 1}`}
                    </span>
                  </button>
                )
              }
              return <div key={i} className="escaninho decoracao" aria-hidden="true" />
            })}
          </div>
        </div>
        <div className="tampo" />

        {!mesa.pastaAberta && (
          <button type="button" className="pasta" onClick={abrirPasta} data-testid="pasta">
            <span className="rotulo">
              Caso nº {caso.numero}
              <small>{caso.titulo}</small>
            </span>
            <span className="carimbo">Arquivo {caso.arquivo}</span>
            <span className="convite">Clique para abrir a pasta</span>
          </button>
        )}

        {ampliado && <div className="fundo" onPointerDown={fecharAmpliado} data-testid="fundo" />}

        {naMesa.map((d) => (
          <div
            key={d.id}
            ref={(el) => {
              if (el) elementos.current.set(d.id, el)
              else elementos.current.delete(d.id)
            }}
            className={`papel${ampliado === d.id ? ' ampliado' : ''}`}
            data-doc={d.id}
            role="button"
            tabIndex={0}
            aria-label={`${d.nome}. Clique duplo para ler.`}
            style={{
              width: d.tamanho[0],
              height: d.tamanho[1],
              zIndex: ampliado === d.id ? 500 : 10 + mesa.pilha.indexOf(d.id),
            }}
            onPointerDown={aoApertar(d.id)}
            onPointerMove={aoMover}
            onPointerUp={aoSoltar}
            onPointerCancel={aoSoltar}
            onDoubleClick={() => {
              if (ampliado === d.id) fecharAmpliado()
              else ampliar(d.id)
            }}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return
              if (ampliado === d.id) fecharAmpliado()
              else ampliar(d.id)
            }}
          >
            <div className="sombra" />
            {/* O HTML dos documentos vem dos arquivos do próprio repositório. */}
            <div className="pg" dangerouslySetInnerHTML={{ __html: html[d.frente] ?? '' }} />
          </div>
        ))}

        <div className="hud">
          <span>Arraste · clique duplo lê · Esc fecha · R arruma</span>
          <button type="button" onClick={arrumar} disabled={!mesa.pastaAberta}>
            Arrumar
          </button>
          <button
            type="button"
            onClick={() => {
              setAmpliado(null)
              corpos.current.clear()
              mesa.recomecar()
            }}
          >
            Recomeçar
          </button>
        </div>
      </div>
    </div>
  )
}
