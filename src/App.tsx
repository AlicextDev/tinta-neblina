import { useState } from 'react'
import { casoPorId, casos } from './caso/casos'
import { useMesa } from './estado/mesa'
import { liberados, useProgresso } from './estado/progresso'
import { useTela } from './estado/tela'
import { Mesa } from './mesa/Mesa'
import { Menu } from './menu/Menu'
import { useSom } from './som/useSom'

const ordem = casos.map((c) => c.caso.id)

export function App() {
  const casoId = useMesa((s) => s.casoId)
  const resolvidos = useProgresso((s) => s.resolvidos)
  const tela = useTela((s) => s.tela)
  const abertos = liberados(ordem, resolvidos)
  useSom()

  // ?caso=<id> pula o menu e abre direto um caso já liberado (atalho para testes e links).
  useState(() => {
    const pedido = new URLSearchParams(location.search).get('caso')
    if (pedido && liberados(ordem, useProgresso.getState().resolvidos).has(pedido)) {
      useMesa.getState().iniciarCaso(pedido)
      useTela.getState().ir('mesa')
    }
  })

  if (casos.length === 0) return <p>Nenhum caso encontrado na pasta casos/.</p>
  if (tela === 'menu') return <Menu />
  const atual = (casoId && abertos.has(casoId) && casoPorId(casoId)) || casos[0]
  // A chave remonta a mesa ao trocar de caso: papéis, janelas e lupa começam do zero.
  return <Mesa key={atual.caso.id} dados={atual} />
}
