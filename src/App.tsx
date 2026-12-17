import { casos } from './caso/casos'
import { Mesa } from './mesa/Mesa'

export function App() {
  // Por enquanto só o caso 1 (MVP, GDD seção 11). A seleção de casos vem depois.
  const primeiro = casos[0]
  if (!primeiro) return <p>Nenhum caso encontrado na pasta casos/.</p>
  return <Mesa dados={primeiro} />
}
