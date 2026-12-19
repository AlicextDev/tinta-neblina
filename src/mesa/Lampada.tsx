import { useEffect, useRef } from 'react'

/** Raio do facho da lâmpada de exame, em pixels do palco. */
export const RAIO_LAMPADA = 150

interface Props {
  acesa: boolean
  paraPalco: (e: { clientX: number; clientY: number }) => [number, number]
  palco: React.RefObject<HTMLDivElement | null>
}

/**
 * Lâmpada de exame (GDD 4.9, Arquivo 2): com ela acesa a mesa escurece e só o
 * facho, que segue o ponteiro, fica claro. Dentro do facho a tinta invisível,
 * o que foi raspado e a tinta de anilina aparecem (classes `uv`, `raspado` e
 * `anilina` dos documentos, ligadas pela classe `sob-lampada` do palco). A
 * camada não pega cliques: dá para selecionar e recortar o que aparece.
 */
export function Lampada({ acesa, paraPalco, palco }: Props) {
  const camada = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = palco.current
    const luz = camada.current
    if (!el || !luz) return
    el.classList.toggle('sob-lampada', acesa)
    if (!acesa) return
    const mover = (e: PointerEvent) => {
      const [x, y] = paraPalco(e)
      luz.style.setProperty('--x', `${x}px`)
      luz.style.setProperty('--y', `${y}px`)
    }
    el.addEventListener('pointermove', mover)
    return () => {
      el.removeEventListener('pointermove', mover)
      el.classList.remove('sob-lampada')
    }
  }, [acesa, palco, paraPalco])

  return (
    <div
      ref={camada}
      className={`lampada-luz${acesa ? ' acesa' : ''}`}
      aria-hidden="true"
      data-testid="lampada"
      style={{ '--raio': `${RAIO_LAMPADA}px` } as React.CSSProperties}
    />
  )
}
