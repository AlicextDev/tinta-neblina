import { Caso, Solucao } from '../caso/schema'
import c1 from '../../casos/a1-c1-confeitaria-ashby/caso.json'
import s1 from '../../casos/a1-c1-confeitaria-ashby/solucao.json'
import c2 from '../../casos/a1-c2-chapelaria-marsh/caso.json'
import s2 from '../../casos/a1-c2-chapelaria-marsh/solucao.json'
import c3 from '../../casos/a1-c3-joalheria-ferrand/caso.json'
import s3 from '../../casos/a1-c3-joalheria-ferrand/solucao.json'
import c4 from '../../casos/a1-c4-rifa-associacao/caso.json'
import s4 from '../../casos/a1-c4-rifa-associacao/solucao.json'
import c5 from '../../casos/a1-c5-livro-de-cautelas/caso.json'
import s5 from '../../casos/a1-c5-livro-de-cautelas/solucao.json'
import c6 from '../../casos/a2-c6-cheque-fane/caso.json'
import s6 from '../../casos/a2-c6-cheque-fane/solucao.json'
import c7 from '../../casos/a2-c7-noivado-desfeito/caso.json'
import s7 from '../../casos/a2-c7-noivado-desfeito/solucao.json'
import c8 from '../../casos/a2-c8-prataria-belgrave/caso.json'
import s8 from '../../casos/a2-c8-prataria-belgrave/solucao.json'
import c9 from '../../casos/a2-c9-cartas-abertas/caso.json'
import s9 from '../../casos/a2-c9-cartas-abertas/solucao.json'
import c10 from '../../casos/a2-c10-preco-do-silencio/caso.json'
import s10 from '../../casos/a2-c10-preco-do-silencio/solucao.json'

/**
 * Casos e soluções do lado do servidor. A função da Cloudflare não tem o
 * `import.meta.glob` do Vite, então cada caso novo entra aqui à mão; um teste
 * confere que a lista bate com a pasta `casos/`.
 */
export const GABARITO = new Map(
  [
    [c1, s1],
    [c2, s2],
    [c3, s3],
    [c4, s4],
    [c5, s5],
    [c6, s6],
    [c7, s7],
    [c8, s8],
    [c9, s9],
    [c10, s10],
  ].map(([c, s]) => {
    const caso = Caso.parse(c)
    return [caso.id, { caso, solucao: Solucao.parse(s) }] as const
  }),
)
