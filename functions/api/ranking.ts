import { z } from 'zod'
import { apagar, buscarInicio, conferirEnvio, gravar, listar, usarInicio } from '../../src/ranking/servidor'
import { barrarExcesso, json, semBanco, type Contexto } from '../../src/ranking/api'

/**
 * /api/ranking, uma função da Cloudflare Pages com o banco D1 ligado como DB.
 * POST recebe um relatório entregue e grava a nota recalculada; GET devolve os
 * dez melhores do arquivo inteiro ou de um caso (?caso=<id>); DELETE apaga
 * os dados de um jogador ({jogador}). POST e DELETE têm limite de pedidos por
 * hora para cada endereço (src/ranking/api.ts).
 */

export async function onRequestPost({ request, env }: Contexto) {
  if (!env.DB) return semBanco()
  const barrado = await barrarExcesso(env.DB, request, 'nota')
  if (barrado) return barrado
  let corpo: unknown
  try {
    corpo = await request.json()
  } catch {
    return json({ erro: 'Envio mal formado.' }, 400)
  }
  // O registro de início diz, pelo relógio do servidor, quando a partida começou.
  const id = z.uuid().safeParse((corpo as { inicio?: unknown } | null)?.inicio)
  const inicio = id.success ? await buscarInicio(env.DB, id.data) : null
  const conferido = conferirEnvio(corpo, { inicio, agora: Date.now() })
  if (!conferido.ok) return json({ erro: conferido.erro }, conferido.status)
  if (conferido.nota && id.success) {
    await gravar(env.DB, conferido.nota)
    await usarInicio(env.DB, id.data)
  }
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

export async function onRequestDelete({ request, env }: Contexto) {
  if (!env.DB) return semBanco()
  const barrado = await barrarExcesso(env.DB, request, 'apagar')
  if (barrado) return barrado
  const corpo = z.object({ jogador: z.uuid() }).safeParse(await request.json().catch(() => null))
  if (!corpo.success) return json({ erro: 'Envio mal formado.' }, 400)
  await apagar(env.DB, corpo.data.jogador)
  return json({ apagado: true })
}
