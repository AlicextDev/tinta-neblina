import { useEffect, useRef } from 'react'
import { restanteMs } from '../caso/relogio'
import { useMesa } from '../estado/mesa'
import { som } from '../som/som'
import { Atmosfera } from './Atmosfera'
import { Relogio } from './Relogio'

/**
 * O relógio do caso e a neblina que engrossa com ele. São as únicas partes da
 * mesa que leem o tempo gasto, que muda a cada segundo: assim o resto da mesa
 * (papéis, escaninhos, caderno) não é desenhado de novo a cada tique.
 */

interface Props {
  /** Prazo do caso em milissegundos; null quando o caso não tem relógio. */
  prazo: number | null
  /** O relógio só aparece com a pasta aberta. */
  visivel: boolean
  avisar: (texto: string, ms?: number) => void
}

export function RelogioDoCaso({ prazo, visivel, avisar }: Props) {
  const restante = useMesa((s) => (prazo === null ? null : restanteMs(prazo, s.gastoMs)))

  // Avisos de prazo para quem não está olhando o relógio (e para o leitor de tela).
  const restanteAntes = useRef(restante)
  useEffect(() => {
    const antes = restanteAntes.current
    restanteAntes.current = restante
    if (antes === null || restante === null || restante >= antes) return
    if (antes > 300_000 && restante <= 300_000 && restante > 0) avisar('Faltam 5 minutos para o prazo.', 4000)
    else if (antes > 60_000 && restante <= 60_000 && restante > 0)
      avisar('Falta 1 minuto para o prazo.', 4000)
    else if (antes > 0 && restante === 0)
      avisar('O prazo acabou. Você ainda pode acusar, mas sem bônus de tempo.', 6000)
    // No último minuto o relógio de bolso tiquetaqueia cada vez mais depressa (GDD 8).
    som.tiquetaque(restante)
  }, [restante, avisar])

  if (prazo === null || restante === null || !visivel) return null
  return <Relogio prazo={prazo} restante={restante} />
}

/** A neblina da janela (PixiJS), que engrossa conforme o prazo passa; muda em passos de 1%. */
export function NeblinaDoCaso({ prazo }: { prazo: number | null }) {
  const progresso = useMesa((s) =>
    prazo === null ? 0 : Math.round(Math.min(1, s.gastoMs / prazo) * 100) / 100,
  )
  return <Atmosfera progresso={progresso} />
}
