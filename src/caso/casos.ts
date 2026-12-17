import { Caso, Solucao } from './schema'

/**
 * Carrega os casos da pasta `casos/` no build. O Zod confere cada arquivo:
 * um erro de escrita num caso quebra o build em vez de aparecer no jogo.
 *
 * No modo relaxado a solução vai para o navegador. No modo ranqueado (fase 4)
 * ela sai daqui e passa a viver só na função do servidor.
 */

const arquivosCaso = import.meta.glob<unknown>('/casos/*/caso.json', { eager: true, import: 'default' })
const arquivosSolucao = import.meta.glob<unknown>('/casos/*/solucao.json', { eager: true, import: 'default' })
const arquivosHtml = import.meta.glob<string>('/casos/*/docs/*.html', {
  eager: true,
  query: '?raw',
  import: 'default',
})

export interface CasoCarregado {
  caso: Caso
  solucao: Solucao
  /** HTML de cada documento, por caminho relativo (ex.: `docs/ingresso.html`). */
  html: Record<string, string>
}

function pasta(caminho: string) {
  return caminho.split('/')[2]
}

export const casos: CasoCarregado[] = Object.entries(arquivosCaso)
  .map(([caminho, dados]) => {
    const dir = pasta(caminho)
    const caso = Caso.parse(dados)
    const solucao = Solucao.parse(arquivosSolucao[`/casos/${dir}/solucao.json`])
    const html: Record<string, string> = {}
    for (const [c, conteudo] of Object.entries(arquivosHtml)) {
      if (pasta(c) === dir) html[c.split('/').slice(3).join('/')] = conteudo
    }
    return { caso, solucao, html }
  })
  .sort((a, b) => a.caso.arquivo - b.caso.arquivo || a.caso.numero - b.caso.numero)

export function casoPorId(id: string) {
  return casos.find((c) => c.caso.id === id)
}
