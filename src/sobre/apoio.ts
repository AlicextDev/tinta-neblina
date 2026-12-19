/**
 * Dados do Pix para apoiar o jogo (GDD 5.5): chave aleatória de pessoa
 * física, com o nome e a cidade como estão no banco. O QR code é estático,
 * sem valor fixo. Enquanto estiver null, o apoio não aparece no jogo.
 */
export interface DadosPix {
  chave: string
  nome: string
  cidade: string
}

export const PIX: DadosPix | null = null

export const temApoio = (pix: DadosPix | null = PIX) => pix !== null
