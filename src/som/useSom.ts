import { useEffect } from 'react'
import { useOpcoes } from '../estado/opcoes'
import { som } from './som'

/** Liga o som no primeiro gesto da pessoa e acompanha o volume das Opções. */
export function useSom() {
  const volumes = useOpcoes((o) => o.som)
  useEffect(() => som.ajustar(volumes), [volumes])
  useEffect(() => {
    const ligar = () => {
      som.ligar()
      som.ajustar(useOpcoes.getState().som)
    }
    window.addEventListener('pointerdown', ligar, { once: true })
    window.addEventListener('keydown', ligar, { once: true })
    return () => {
      window.removeEventListener('pointerdown', ligar)
      window.removeEventListener('keydown', ligar)
      som.desligar()
    }
  }, [])
}
