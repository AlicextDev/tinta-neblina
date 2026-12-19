import { useEffect, useRef } from 'react'
import { useMesa } from '../estado/mesa'
import { useOpcoes } from '../estado/opcoes'
import { pedirInicio } from './cliente'

/**
 * Partida ranqueada: quando o relógio começa a andar, pede ao servidor o
 * registro de início (uma vez por partida) e o guarda na mesa. Só com apelido
 * escolhido: sem ele nada vai para o ranking. Quem escolhe o apelido no meio
 * do caso ganha o registro nessa hora; o relógio do navegador continua
 * valendo como teto, então isso não dá vantagem.
 */
export function useInicioRanking(casoId: string, andando: boolean, inicio: string | null) {
  const apelido = useOpcoes((o) => o.apelido)
  const pedindo = useRef(false)
  useEffect(() => {
    if (!apelido || !andando || inicio || pedindo.current) return
    pedindo.current = true
    void pedirInicio(casoId).then((id) => {
      pedindo.current = false
      if (id && useMesa.getState().casoId === casoId) useMesa.getState().guardarInicioRanking(id)
    })
  }, [apelido, andando, inicio, casoId])
}
