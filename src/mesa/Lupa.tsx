import { useEffect, useRef } from 'react'

/** Lupa de 280 px (GDD 4.9): mostra a mesa 2,7 vezes maior sob o ponteiro. */
export const DIAMETRO_LUPA = 280
const RAIO = DIAMETRO_LUPA / 2
const AUMENTO = 2.7
const BORDA = 13

interface Props {
  ligada: boolean
  /** Linha do palco acima da qual a lupa some (a escrivaninha). */
  topo: number
  paraPalco: (e: { clientX: number; clientY: number }) => [number, number]
  palco: React.RefObject<HTMLDivElement | null>
}

/**
 * A lupa clona o papel que está sob o ponteiro e o pinta, aumentado, dentro do
 * vidro. O laço só roda enquanto ela está ligada e não passa pelo React.
 */
export function Lupa({ ligada, topo, paraPalco, palco }: Props) {
  const lupa = useRef<HTMLDivElement>(null)
  const mundo = useRef<HTMLDivElement>(null)
  const ponteiro = useRef<{ x: number; y: number; cx: number; cy: number } | null>(null)

  useEffect(() => {
    const el = palco.current
    if (!el) return
    const mover = (e: PointerEvent) => {
      const [x, y] = paraPalco(e)
      ponteiro.current = { x, y, cx: e.clientX, cy: e.clientY }
    }
    const sair = () => (ponteiro.current = null)
    el.addEventListener('pointermove', mover)
    el.addEventListener('pointerleave', sair)
    return () => {
      el.removeEventListener('pointermove', mover)
      el.removeEventListener('pointerleave', sair)
    }
  }, [palco, paraPalco])

  useEffect(() => {
    const vidro = lupa.current
    const dentro = mundo.current
    if (!ligada || !vidro || !dentro) return
    // A madeira da mesa por baixo dos papéis.
    const tampo = palco.current?.querySelector('.tampo')?.cloneNode(true)
    if (tampo) dentro.append(tampo)
    let original: HTMLElement | null = null
    let copia: HTMLElement | null = null
    let versao = ''
    let quadro = 0

    const passo = () => {
      quadro = requestAnimationFrame(passo)
      const p = ponteiro.current
      const visivel = !!p && p.y > topo - 10
      vidro.classList.toggle('ligada', visivel)
      if (!p || !visivel) return
      vidro.style.transform = `translate3d(${p.x - RAIO}px,${p.y - RAIO}px,0)`
      dentro.style.transform = `translate3d(${RAIO - BORDA - p.x * AUMENTO}px,${RAIO - BORDA - p.y * AUMENTO}px,0) scale(${AUMENTO})`
      let alvo: HTMLElement | null = null
      for (const el of document.elementsFromPoint(p.cx, p.cy)) {
        const papel = el.closest<HTMLElement>('.papel')
        if (papel) {
          alvo = papel
          break
        }
      }
      // Clona de novo quando o papel muda ou quando o conteúdo dele muda (uma dica marcou um trecho).
      const v = alvo ? (alvo.dataset.doc ?? '') + alvo.innerHTML.length + alvo.className : ''
      if (alvo !== original || v !== versao) {
        copia?.remove()
        copia = null
        original = alvo
        versao = v
        if (alvo) {
          copia = alvo.cloneNode(true) as HTMLElement
          copia.removeAttribute('data-doc')
          copia.removeAttribute('tabindex')
          copia.setAttribute('aria-hidden', 'true')
          copia.classList.remove('brilha')
          copia.style.zIndex = ''
          dentro.append(copia)
        }
      }
      if (copia && original) copia.style.transform = original.style.transform
    }
    quadro = requestAnimationFrame(passo)
    return () => {
      cancelAnimationFrame(quadro)
      vidro.classList.remove('ligada')
      dentro.replaceChildren()
    }
  }, [ligada, topo, palco])

  return (
    <div className="lupa" ref={lupa} aria-hidden="true" data-testid="lupa">
      <div className="cabo" />
      <div className="vidro">
        <div className="mundo" ref={mundo} />
      </div>
    </div>
  )
}
