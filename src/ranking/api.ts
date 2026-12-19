import { chaveDoEndereco, dentroDoLimite, LIMITES, type BancoD1 } from './servidor'

/** O que as funções de /api/ recebem da Cloudflare Pages. */
export interface Ambiente {
  DB?: BancoD1
}

export interface Contexto {
  request: Request
  env: Ambiente
}

export const json = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  })

export const semBanco = () => json({ erro: 'O ranking está fora do ar.' }, 503)

/** Responde 429 quando o endereço passou do limite de pedidos da hora nesta rota; senão, null. */
export async function barrarExcesso(db: BancoD1, request: Request, rota: keyof typeof LIMITES) {
  const ip = request.headers.get('cf-connecting-ip') ?? 'sem-ip'
  const chave = await chaveDoEndereco(ip, rota)
  if (await dentroDoLimite(db, chave, LIMITES[rota])) return null
  return json({ erro: 'Muitos pedidos ao ranking. Tente de novo daqui a pouco.' }, 429)
}
