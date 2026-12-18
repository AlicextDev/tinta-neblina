import { useEffect, useRef } from 'react'
import type { Caso, Pergunta } from '../caso/schema'
import type { AbaCaderno } from '../estado/mesa'
import type { Recorte } from './recortes'
import './caderno.css'

interface Props {
  caso: Caso
  aberto: boolean
  aba: AbaCaderno
  recortes: Recorte[]
  notas: string
  pastaAberta: boolean
  /** Recortes já anexados como prova no relatório (ficam esmaecidos). */
  usados: Set<string>
  /** Recorte que acabou de entrar, para piscar. */
  novo: string | null
  /** Com o relatório aberto, os recortes podem ser arrastados até uma prova. */
  modoRelatorio: boolean
  aoAbrir: (aberto: boolean, aba?: AbaCaderno) => void
  aoIrParaOrigem: (r: Recorte) => void
  aoJogarFora: (id: string) => void
  aoEscreverNotas: (texto: string) => void
  aoAbrirQuadro: () => void
  aoSoltarNaProva: (recorte: string, pergunta: Pergunta) => void
  paraPalco: (e: { clientX: number; clientY: number }) => [number, number]
}

const ABAS: Array<[AbaCaderno, string]> = [
  ['recortes', 'Recortes'],
  ['suspeitos', 'Suspeitos'],
  ['notas', 'Notas'],
]

export function Caderno(props: Props) {
  const { caso, aberto, aba, recortes, aoAbrir } = props
  const pagina = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (props.novo && pagina.current) pagina.current.scrollTop = 0
  }, [props.novo])

  return (
    <aside
      className={`caderno${aberto ? '' : ' fechado'}${props.modoRelatorio ? ' modo-relatorio' : ''}`}
      aria-label="Caderno"
    >
      <button
        type="button"
        className="aba-lateral"
        aria-expanded={aberto}
        aria-controls="caderno-dentro"
        onClick={() => aoAbrir(!aberto)}
      >
        {aberto ? 'Fechar caderno' : 'Caderno'}
      </button>
      <div className="dentro" id="caderno-dentro">
        <div className="abas" role="tablist">
          {ABAS.map(([id, nome]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={aba === id}
              onClick={() => aoAbrir(true, id)}
            >
              {id === 'recortes' ? `${nome} · ${recortes.length}` : nome}
            </button>
          ))}
        </div>
        <div className="pagina" role="tabpanel" ref={pagina}>
          {aba === 'recortes' && <Recortes {...props} />}
          {aba === 'suspeitos' && (
            <>
              <h3>Suspeitos</h3>
              {caso.suspeitos.map((s) => (
                <div key={s.id} className="suspeito">
                  <b>{s.nome}</b>
                  <i>{s.relacao}</i>
                  <span>
                    <strong>Álibi declarado:</strong> {s.alibi}.
                  </span>
                </div>
              ))}
            </>
          )}
          {aba === 'notas' && (
            <>
              <h3>Notas</h3>
              <textarea
                className="notas"
                aria-label="Notas do caderno"
                placeholder="Escreva aqui o que pensar…"
                maxLength={4000}
                value={props.notas}
                onChange={(e) => props.aoEscreverNotas(e.target.value)}
              />
            </>
          )}
        </div>
        <button type="button" className="abrir-quadro" onClick={props.aoAbrirQuadro}>
          Abrir o quadro de conexões
        </button>
      </div>
    </aside>
  )
}

function Recortes(props: Props) {
  const { recortes, caso } = props
  const nomeDoc = (id: string) => caso.documentos.find((d) => d.id === id)?.nome ?? 'documento'

  // Arrastar um recorte até o espaço de prova do relatório.
  const aoApertar = (r: Recorte) => (e: React.PointerEvent<HTMLDivElement>) => {
    if (!props.modoRelatorio || e.button !== 0 || (e.target as HTMLElement).closest('button')) return
    e.preventDefault()
    const el = e.currentTarget
    const fantasma = document.createElement('div')
    fantasma.className = 'recorte-voando'
    fantasma.textContent = r.texto
    el.closest('.palco')?.append(fantasma)
    let sobre: HTMLElement | null = null
    const mover = (ev: PointerEvent) => {
      const [x, y] = props.paraPalco(ev)
      fantasma.style.transform = `translate(${x - 60}px,${y - 16}px) rotate(-4deg)`
      const alvo =
        document
          .elementsFromPoint(ev.clientX, ev.clientY)
          .map((n) => n.closest<HTMLElement>('[data-prova]'))
          .find(Boolean) ?? null
      if (alvo !== sobre) {
        sobre?.classList.remove('sobre')
        sobre = alvo
        sobre?.classList.add('sobre')
      }
    }
    const soltar = () => {
      el.removeEventListener('pointermove', mover)
      el.removeEventListener('pointerup', soltar)
      el.removeEventListener('pointercancel', soltar)
      fantasma.remove()
      if (sobre) {
        sobre.classList.remove('sobre')
        props.aoSoltarNaProva(r.id, sobre.dataset.prova as Pergunta)
      }
    }
    mover(e.nativeEvent)
    el.setPointerCapture(e.pointerId)
    el.addEventListener('pointermove', mover)
    el.addEventListener('pointerup', soltar)
    el.addEventListener('pointercancel', soltar)
  }

  return (
    <>
      <h3>Recortes</h3>
      {recortes.length === 0 && (
        <p className="vazio">
          {props.pastaAberta
            ? 'Clique duas vezes num papel para ler. Depois selecione uma frase com o mouse para recortá-la.'
            : 'Abra a pasta do caso para começar.'}
        </p>
      )}
      {recortes.map((r) => (
        <div key={r.id} className={`recorte-sombra${props.usados.has(r.id) ? ' usado' : ''}`}>
          <div
            className={`recorte${props.novo === r.id ? ' novo' : ''}`}
            data-recorte={r.id}
            onPointerDown={aoApertar(r)}
          >
            {r.texto}
            <br />
            <button type="button" className="origem" onClick={() => props.aoIrParaOrigem(r)}>
              ↗ {nomeDoc(r.doc)}
            </button>
            <button
              type="button"
              className="jogar-fora"
              aria-label={`Jogar fora o recorte “${r.texto}”`}
              onClick={() => props.aoJogarFora(r.id)}
            >
              ×
            </button>
          </div>
        </div>
      ))}
    </>
  )
}
