/**
 * Retratos dos suspeitos (GDD 7, personagens): ilustrações sépia encomendadas,
 * uma por personagem, em `retratos/<id do suspeito>.webp` (ou .png, .jpg). Quem
 * reaparece em outro caso usa o mesmo id e reaproveita o retrato. Sem arquivo,
 * a ficha mostra a silhueta.
 */
const arquivos = import.meta.glob<string>('/retratos/*.{webp,png,jpg}', {
  eager: true,
  query: '?url',
  import: 'default',
})

export const RETRATOS: Record<string, string> = Object.fromEntries(
  Object.entries(arquivos).map(([caminho, url]) => [nomeDoArquivo(caminho), url]),
)

export function nomeDoArquivo(caminho: string) {
  return caminho
    .split('/')
    .pop()!
    .replace(/\.[a-z]+$/, '')
}

export function retratoDe(id: string, retratos: Record<string, string> = RETRATOS): string | undefined {
  return Object.hasOwn(retratos, id) ? retratos[id] : undefined
}
