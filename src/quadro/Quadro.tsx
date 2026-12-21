import { useEffect, useRef, useState } from 'react'
import type { Caso, TipoLigacao } from '../caso/schema'
import type { Recorte } from '../caderno/recortes'
import { TIPOS, ehEtiqueta, type Fio } from './fios'
import { nomeCurto } from './nome'
import { retratoDe } from './retratos'
import './quadro.css'

/** Área útil da cortiça, dentro da moldura de 14 px. */
const LARGURA = 1252
const ALTURA = 692
const CARTAO = { w: 200, h: 60 }
const ETIQUETA = { w: 150, y: 140 }

interface Props {
  caso: Caso
  recortes: Recorte[]
  fios: Fio[]
  posicoes: Record<string, [number, number]>
  nomeDoc: (id: string) => string
  aoLigar: (a: string, b: string, tipo: TipoLigacao) => void
  aoDesfazer: (i: number) => void
  aoMover: (id: string, pos: [number, number]) => void
  aoFechar: () => void
  paraPalco: (e: { clientX: number; clientY: number }) => [number, number]
}

interface Etiqueta {
  id: string
  tipo: 'Álibi' | 'Motivo'
  texto: string
  x: number
  dono: string
}

function etiquetas(caso: Caso): Etiqueta[] {
  const passo = LARGURA / caso.suspeitos.length
  return caso.suspeitos.flatMap((s, i) => {
    const x0 = passo * i + (passo - 2 * ETIQUETA.w - 10) / 2
    const primeiro = nomeCurto(s.nome)
    return [
      { id: `alibi:${s.id}`, tipo: 'Álibi' as const, texto: s.alibi, x: x0, dono: `o álibi de ${primeiro}` },
      {
        id: `motivo:${s.id}`,
        tipo: 'Motivo' as const,
        texto: 'a descobrir',
        x: x0 + ETIQUETA.w + 10,
        dono: `o motivo de ${primeiro}`,
      },
    ]
  })
}

/** Lugar inicial de um recorte: em fileiras de cinco, abaixo das etiquetas. */
function posicaoInicial(k: number): [number, number] {
  return [30 + (k % 5) * 240, 300 + Math.floor(k / 5) * 100]
}

export function Quadro(props: Props) {
  const { caso, recortes, fios, posicoes } = props
  const cortica = useRef<HTMLDivElement>(null)
  const [selecionado, setSelecionado] = useState<string | null>(null)
  const [pendente, setPendente] = useState<[string, string] | null>(null)
  const [mira, setMira] = useState<[number, number] | null>(null)
  const [arrastando, setArrastando] = useState<Record<string, [number, number]>>({})
  const tags = etiquetas(caso)
  const ordem = [...recortes].reverse()

  const pos = (r: Recorte): [number, number] =>
    arrastando[r.id] ?? posicoes[r.id] ?? posicaoInicial(Math.max(0, ordem.indexOf(r)))

  const alfinete = (id: string): [number, number] => {
    if (ehEtiqueta(id)) {
      const t = tags.find((t) => t.id === id)!
      return [t.x + ETIQUETA.w / 2, ETIQUETA.y + 4]
    }
    const r = recortes.find((r) => r.id === id)
    if (!r) return [0, 0]
    const [x, y] = pos(r)
    return [x + CARTAO.w / 2, y + 6]
  }

  const nome = (id: string) => {
    if (ehEtiqueta(id)) return tags.find((t) => t.id === id)?.dono ?? id
    const r = recortes.find((r) => r.id === id)
    if (!r) return id
    return `“${r.texto.length > 38 ? r.texto.slice(0, 36) + '…' : r.texto}”`
  }

  const paraCortica = (e: { clientX: number; clientY: number }): [number, number] => {
    const [x, y] = props.paraPalco(e)
    return [x - 14, y - 14]
  }

  // Esc desfaz a escolha em andamento; sem nada em andamento, fecha o quadro.
  const { aoFechar } = props
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopImmediatePropagation()
      if (pendente) {
        setPendente(null)
        setSelecionado(null)
      } else if (selecionado) setSelecionado(null)
      else aoFechar()
    }
    addEventListener('keydown', tecla)
    return () => removeEventListener('keydown', tecla)
  }, [pendente, selecionado, aoFechar])

  useEffect(() => {
    cortica.current?.querySelector<HTMLElement>('.cartao, .etiqueta-quadro')?.focus({ preventScroll: true })
  }, [])

  const clicar = (id: string) => {
    if (pendente) setPendente(null)
    if (!selecionado) return setSelecionado(id)
    if (selecionado === id) return setSelecionado(null)
    if (ehEtiqueta(selecionado) && ehEtiqueta(id)) return setSelecionado(id)
    setPendente([selecionado, id])
  }

  const escolherTipo = (tipo: TipoLigacao | null) => {
    if (tipo && pendente) props.aoLigar(pendente[0], pendente[1], tipo)
    const alvo = pendente?.[1]
    setPendente(null)
    setSelecionado(null)
    setMira(null)
    if (alvo)
      cortica.current
        ?.querySelector<HTMLElement>(`[data-ponta="${CSS.escape(alvo)}"]`)
        ?.focus({ preventScroll: true })
  }

  const apertarCartao = (r: Recorte) => (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return
    const el = e.currentTarget
    const inicio = paraCortica(e)
    const p0 = pos(r)
    let moveu = false
    let ultimo = p0
    el.setPointerCapture(e.pointerId)
    const mover = (ev: PointerEvent) => {
      const [x, y] = paraCortica(ev)
      if (!moveu && Math.hypot(x - inicio[0], y - inicio[1]) < 5) return
      moveu = true
      ultimo = [
        Math.max(0, Math.min(LARGURA - CARTAO.w, p0[0] + x - inicio[0])),
        Math.max(0, Math.min(ALTURA - CARTAO.h, p0[1] + y - inicio[1])),
      ]
      setArrastando({ [r.id]: ultimo })
    }
    const soltar = () => {
      el.removeEventListener('pointermove', mover)
      el.removeEventListener('pointerup', soltar)
      el.removeEventListener('pointercancel', soltar)
      setArrastando({})
      if (moveu) props.aoMover(r.id, ultimo)
      else clicar(r.id)
    }
    el.addEventListener('pointermove', mover)
    el.addEventListener('pointerup', soltar)
    el.addEventListener('pointercancel', soltar)
  }

  const menu = pendente ? alfinete(pendente[1]) : null

  return (
    <div className="quadro" role="dialog" aria-modal="true" aria-label="Quadro de conexões">
      <div
        className="cortica"
        ref={cortica}
        onPointerMove={(e) => selecionado && !pendente && setMira(paraCortica(e))}
      >
        {caso.suspeitos.map((s, i) => {
          const passo = LARGURA / caso.suspeitos.length
          const x = passo * i + (passo - 250) / 2
          const retrato = retratoDe(s.id)
          return (
            <div key={s.id} className="ficha-suspeito" style={{ left: x }}>
              <div className={`retrato${retrato ? ' desenhado' : ''}`}>
                {retrato && <img src={retrato} alt="" draggable={false} />}
              </div>
              <b>{s.nome}</b>
              <i>{s.relacao}</i>
              <span className="alfinete" style={{ left: 125, top: 6 }} />
            </div>
          )
        })}
        {tags.map((t) => (
          <button
            key={t.id}
            type="button"
            data-ponta={t.id}
            className={`etiqueta-quadro${selecionado === t.id ? ' selecionado' : ''}`}
            style={{ left: t.x, top: ETIQUETA.y, width: ETIQUETA.w }}
            onClick={() => clicar(t.id)}
          >
            <b>{`${t.tipo} de ${t.dono.split(' de ')[1]}`}</b>
            {t.texto}
            <span className="alfinete" />
          </button>
        ))}
        {ordem.map((r) => {
          const [x, y] = pos(r)
          return (
            <button
              key={r.id}
              type="button"
              data-ponta={r.id}
              className={`cartao${selecionado === r.id ? ' selecionado' : ''}${arrastando[r.id] ? ' movendo' : ''}`}
              style={{ left: x, top: y, width: CARTAO.w }}
              onPointerDown={apertarCartao(r)}
              onClick={(e) => e.detail === 0 && clicar(r.id)}
            >
              {r.texto}
              <small>↗ {props.nomeDoc(r.doc)}</small>
              <span className="alfinete" />
            </button>
          )
        })}
        {recortes.length === 0 && (
          <p className="quadro-vazio">
            Ainda não há recortes. Leia os papéis e recorte frases para pregá-las aqui.
          </p>
        )}

        <svg className="fios" width={LARGURA} height={ALTURA} aria-hidden="true">
          {fios.map((f, i) => {
            const [x1, y1] = alfinete(f.a)
            const [x2, y2] = alfinete(f.b)
            const t = TIPOS[f.tipo]
            const my = (y1 + y2) / 2 + Math.min(40, Math.hypot(x2 - x1, y2 - y1) * 0.08)
            return (
              <path
                key={i}
                d={`M${x1} ${y1} Q ${(x1 + x2) / 2} ${my + 12} ${x2} ${y2}`}
                stroke={t.linha}
                strokeDasharray={t.tracejado}
              />
            )
          })}
          {selecionado && mira && !pendente && (
            <path className="mira" d={`M${alfinete(selecionado).join(' ')} L ${mira.join(' ')}`} />
          )}
        </svg>
        <div className="rotulos-fios">
          {fios.map((f, i) => {
            const [x1, y1] = alfinete(f.a)
            const [x2, y2] = alfinete(f.b)
            const t = TIPOS[f.tipo]
            const my = (y1 + y2) / 2 + Math.min(40, Math.hypot(x2 - x1, y2 - y1) * 0.08)
            return (
              <button
                key={i}
                type="button"
                className="rotulo-fio"
                style={{ left: (x1 + x2) / 2, top: my + 6, color: t.cor, borderColor: t.cor }}
                aria-label={`${nome(f.a)} ${f.tipo} ${nome(f.b)}. Desfazer`}
                onClick={() => props.aoDesfazer(i)}
              >
                {t.rotulo}
              </button>
            )
          })}
        </div>

        {pendente && menu && (
          <div
            className="escolha-fio"
            role="menu"
            style={{
              left: Math.max(6, Math.min(LARGURA - 196, menu[0] + 16)),
              top: Math.max(6, Math.min(ALTURA - 250, menu[1] + 10)),
            }}
          >
            <p>{nome(pendente[0])}…</p>
            {(Object.keys(TIPOS) as TipoLigacao[]).map((tipo, k) => (
              <button
                key={tipo}
                type="button"
                role="menuitem"
                autoFocus={k === 0}
                onClick={() => escolherTipo(tipo)}
              >
                {TIPOS[tipo].rotulo}
              </button>
            ))}
            <p>…{nome(pendente[1])}</p>
            <button type="button" role="menuitem" onClick={() => escolherTipo(null)}>
              Cancelar
            </button>
          </div>
        )}

        <p className="ajuda-quadro">
          Clique num recorte e depois noutro recorte ou numa etiqueta de álibi ou motivo para ligá-los com um
          fio. Arraste um recorte para mudá-lo de lugar. Clique no rótulo de um fio para desfazê-lo.
        </p>
        <div className="barra-quadro">
          <div className="legenda">
            {(Object.keys(TIPOS) as TipoLigacao[]).map((tipo) => (
              <span key={tipo}>
                <i
                  style={{
                    borderTop: `3px ${TIPOS[tipo].tracejado ? 'dashed' : 'solid'} ${TIPOS[tipo].linha}`,
                  }}
                />
                {TIPOS[tipo].rotulo}
              </span>
            ))}
            <em>nenhum fio é conferido antes da acusação</em>
          </div>
          <span className="contagem">Conexões: {fios.length}</span>
        </div>
      </div>
      <button type="button" className="voltar" onClick={props.aoFechar}>
        ← Voltar à mesa · Esc
      </button>
    </div>
  )
}
