import { useEffect, type RefObject } from 'react'
import { useMesa } from '../estado/mesa'

/**
 * Teclado da mesa (GDD 7): Shift segura a lupa, C abre o caderno, Q o quadro,
 * R arruma, L acende a lâmpada (quando o caso tem), Esc e Espaço fecham. Os
 * atalhos não valem enquanto a pessoa digita, nem com uma janela aberta (o
 * quadro trata o próprio teclado).
 */
export interface Atalhos {
  /** Há uma janela aberta (referência, quadro, relatório…). */
  janela: unknown
  /** O quadro de conexões está aberto: ele trata o próprio teclado. */
  quadroAberto: boolean
  ampliado: string | null
  temSelecao: boolean
  temLampada: boolean
  palco: RefObject<HTMLDivElement | null>
  setShift: (apertado: boolean) => void
  fecharJanela: () => void
  limparSelecao: () => void
  fecharAmpliado: () => void
  arrumar: () => void
  abrirQuadro: () => void
}

const digitando = (e: KeyboardEvent) =>
  e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement

export function useAtalhos(a: Atalhos) {
  const {
    janela,
    quadroAberto,
    ampliado,
    temSelecao,
    temLampada,
    palco,
    setShift,
    fecharJanela,
    limparSelecao,
    fecharAmpliado,
    arrumar,
    abrirQuadro,
  } = a
  useEffect(() => {
    const desce = (e: KeyboardEvent) => {
      if (e.key === 'Shift' && !digitando(e)) return setShift(true)
      if (quadroAberto) return
      if (e.key === 'Escape') {
        if (janela) return fecharJanela()
        if (temSelecao) return limparSelecao()
        return fecharAmpliado()
      }
      if (digitando(e) || janela || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === ' ' && ampliado) {
        e.preventDefault()
        fecharAmpliado()
      } else if (e.key === 'r' || e.key === 'R') arrumar()
      else if (e.key === 'c' || e.key === 'C') {
        const s = useMesa.getState()
        s.abrirCaderno(!s.caderno.aberto)
      } else if (e.key === 'q' || e.key === 'Q') abrirQuadro()
      else if ((e.key === 'l' || e.key === 'L') && temLampada) useMesa.getState().alternarLampada()
    }
    const sobe = (e: KeyboardEvent) => e.key === 'Shift' && setShift(false)
    const perdeu = () => setShift(false)
    addEventListener('keydown', desce)
    addEventListener('keyup', sobe)
    addEventListener('blur', perdeu)
    // Sinal para os testes de ponta a ponta: os atalhos já respondem.
    palco.current?.setAttribute('data-atalhos', 'prontos')
    return () => {
      removeEventListener('keydown', desce)
      removeEventListener('keyup', sobe)
      removeEventListener('blur', perdeu)
    }
  }, [
    janela,
    quadroAberto,
    ampliado,
    temSelecao,
    temLampada,
    palco,
    setShift,
    fecharJanela,
    limparSelecao,
    fecharAmpliado,
    arrumar,
    abrirQuadro,
  ])
}
