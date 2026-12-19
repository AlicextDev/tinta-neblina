import { z } from 'zod'
import { GABARITO } from '../../src/ranking/gabarito'
import { iniciar } from '../../src/ranking/servidor'
import { barrarExcesso, json, semBanco, type Contexto } from '../../src/ranking/api'

/**
 * /api/inicio: o navegador avisa que abriu a pasta de um caso ranqueado ({jogador, caso})
 * e recebe o registro de início ({inicio}), que volta junto com a nota.
 */

const Pedido = z.object({ jogador: z.uuid(), caso: z.string().max(80) })

export async function onRequestPost({ request, env }: Contexto) {
  if (!env.DB) return semBanco()
  const barrado = await barrarExcesso(env.DB, request, 'inicio')
  if (barrado) return barrado
  const pedido = Pedido.safeParse(await request.json().catch(() => null))
  if (!pedido.success) return json({ erro: 'Envio mal formado.' }, 400)
  const gabarito = GABARITO.get(pedido.data.caso)
  if (!gabarito) return json({ erro: 'Caso desconhecido.' }, 404)
  if (gabarito.caso.tempoLimiteMin === null)
    return json({ erro: 'Casos sem relógio ficam fora do ranking.' }, 422)
  return json({ inicio: await iniciar(env.DB, pedido.data.jogador, pedido.data.caso) })
}
