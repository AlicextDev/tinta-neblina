/**
 * Dados de apoio ao jogo (GDD 5.5). Enquanto um campo estiver null, a forma
 * de apoio correspondente não aparece no jogo.
 *
 * - Pix: chave aleatória de pessoa física, com o nome e a cidade como estão
 *   no banco (o QR code é estático, sem valor fixo).
 * - Ko-fi: endereço da página, com a opção “Standard” desligada.
 */
export const APOIO: {
  pix: { chave: string; nome: string; cidade: string } | null
  kofi: string | null
} = {
  pix: null,
  kofi: null,
}

export const temApoio = (apoio = APOIO) => apoio.pix !== null || apoio.kofi !== null

/** Quem apoiou e pediu para aparecer nos créditos. */
export const APOIADORES: string[] = []
