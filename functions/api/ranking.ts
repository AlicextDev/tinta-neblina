import { conferirEnvio, gravar, listar, type BancoD1 } from '../../src/ranking/servidor'

/**
 * /api/ranking, uma função da Cloudflare Pages com o banco D1 ligado como DB.
 * POST recebe um relatório entregue e grava a nota recalculada; GET devolve os
 * dez melhores do arquivo inteiro ou de um caso (?caso=<id>).
 */

interface Ambiente {
  DB?: BancoD1
}

interface Contexto {
  request: Request
  env: Ambiente
}

const json = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  })

const semBanco = () => json({ erro: 'O ranking está fora do ar.' }, 503)

export async function onRequestPost({ request, env }: Contexto) {
  if (!env.DB) return semBanco()
  let corpo: unknown
  try {
    corpo = await request.json()
  } catch {
    return json({ erro: 'Envio mal formado.' }, 400)
  }
  const conferido = conferirEnvio(corpo)
  if (!conferido.ok) return json({ erro: conferido.erro }, conferido.status)
  if (conferido.nota) await gravar(env.DB, conferido.nota)
  return json({
    pontos: conferido.resultado.total,
    lupas: conferido.resultado.lupas,
    gravada: !!conferido.nota,
  })
}

export async function onRequestGet({ request, env }: Contexto) {
  if (!env.DB) return semBanco()
  const url = new URL(request.url)
  const linhas = await listar(env.DB, url.searchParams.get('caso'), url.searchParams.get('jogador'))
  return json({ linhas })
}
