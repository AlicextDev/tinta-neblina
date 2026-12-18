import { useEffect } from 'react'
import { casoPorId, casos } from './caso/casos'
import { useMesa } from './estado/mesa'
import { liberados, useProgresso } from './estado/progresso'
import { Mesa } from './mesa/Mesa'
import { useSom } from './som/useSom'

const ordem = casos.map((c) => c.caso.id)

export function App() {
  const casoId = useMesa((s) => s.casoId)
  const resolvidos = useProgresso((s) => s.resolvidos)
  const abertos = liberados(ordem, resolvidos)
  useSom()

  // ?caso=<id> abre um caso já liberado (o menu de casos vem no ciclo 6).
  useEffect(() => {
    const pedido = new URLSearchParams(location.search).get('caso')
    if (pedido && liberados(ordem, useProgresso.getState().resolvidos).has(pedido))
      useMesa.getState().iniciarCaso(pedido)
  }, [])

  const atual = (casoId && abertos.has(casoId) && casoPorId(casoId)) || casos[0]
  if (!atual) return <p>Nenhum caso encontrado na pasta casos/.</p>
  // A chave remonta a mesa ao trocar de caso: papéis, janelas e lupa começam do zero.
  return <Mesa key={atual.caso.id} dados={atual} />
}
