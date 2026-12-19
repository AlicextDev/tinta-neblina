import { z } from 'zod'
import { pontuar, type Resultado } from '../caso/pontuacao'
import { TipoLigacao } from '../caso/schema'
import { conferirApelido } from './apelido'
import { GABARITO } from './gabarito'

/**
 * O lado do servidor do ranking (GDD 10). O navegador manda as respostas, as
 * ligações, as dicas e o tempo; a nota é calculada de novo aqui, com a solução
 * que só o servidor consulta. Uma nota inventada no navegador não entra.
 *
 * O tempo também é conferido: quando a pasta abre, o navegador pede um
 * registro de início (`iniciar`), e o servidor usa a hora desse registro. O
 * tempo restante que vale é o menor entre o do navegador (que para com a aba
 * escondida) e o do servidor (que não para). Cada registro vale uma nota.
 */

const texto = z.string().max(80)

export const Envio = z.object({
  jogador: z.uuid(),
  apelido: z.string().max(64),
  caso: texto,
  entrega: z.object({
    respostas: z.object({
      quem: z.object({ escolha: texto, prova: texto.nullable() }),
      como: z.object({ escolha: texto, prova: texto.nullable() }),
      porque: z.object({ escolha: texto, prova: texto.nullable() }),
    }),
    ligacoes: z.array(z.object({ de: texto, para: texto, tipo: TipoLigacao })).max(80),
    dicas: z.array(z.union([z.literal(1), z.literal(2), z.literal(3)])).max(3),
    // No ranking o relógio corre sempre: sem tempo não há nota ranqueada.
    tempoRestante: z.number().min(0).max(1),
    tentativa: z.union([z.literal(1), z.literal(2)]),
  }),
  /** O registro de início da partida, dado por `iniciar`. */
  inicio: z.uuid().nullable().default(null),
})
export type Envio = z.input<typeof Envio>

/** Menos que isto entre abrir a pasta e entregar o relatório não é uma partida de verdade. */
export const MINIMO_MS = 20_000

/** O registro de início de uma partida ranqueada, como fica no banco. */
export interface Inicio {
  jogador: string
  caso: string
  criado_em: number
  usado: number
}

/** O que o servidor sabe na hora de conferir: o registro de início (se houver) e a hora atual. */
export interface Relogio {
  inicio: Inicio | null
  agora: number
}

export interface Nota {
  jogador: string
  apelido: string
  caso: string
  pontos: number
  lupas: number
}

export type Conferido =
  | { ok: true; nota: Nota | null; resultado: Resultado }
  | { ok: false; status: 400 | 404 | 409 | 422; erro: string }

/** Confere o envio e recalcula a nota. `nota` vem null quando o relatório não resolveu o caso. */
export function conferirEnvio(corpo: unknown, relogio: Relogio): Conferido {
  const envio = Envio.safeParse(corpo)
  if (!envio.success) return { ok: false, status: 400, erro: 'Envio mal formado.' }
  const { jogador, caso, entrega } = envio.data
  const gabarito = GABARITO.get(caso)
  if (!gabarito) return { ok: false, status: 404, erro: 'Caso desconhecido.' }
  const apelido = conferirApelido(envio.data.apelido)
  if (!apelido.ok) return { ok: false, status: 422, erro: apelido.motivo }

  const limite = gabarito.caso.tempoLimiteMin
  if (limite === null) return { ok: false, status: 422, erro: 'Casos sem relógio ficam fora do ranking.' }
  const { inicio, agora } = relogio
  if (!inicio || inicio.jogador !== jogador || inicio.caso !== caso)
    return {
      ok: false,
      status: 422,
      erro: 'O ranking não registrou o começo desta partida. Recomece o caso com a internet ligada.',
    }
  if (inicio.usado) return { ok: false, status: 409, erro: 'Esta partida já entrou no ranking.' }
  const decorrido = agora - inicio.criado_em
  if (decorrido < MINIMO_MS)
    return { ok: false, status: 422, erro: 'Relatório rápido demais para o ranking.' }
  // Vale o menor dos dois relógios: o do navegador para com a aba escondida, o do servidor não.
  const tempoRestante = Math.min(entrega.tempoRestante, Math.max(0, 1 - decorrido / (limite * 60_000)))

  // Se as dicas do caso são grátis, quem diz é o caso, não o navegador.
  const resultado = pontuar(gabarito.solucao, {
    ...entrega,
    tempoRestante,
    dicasGratis: gabarito.caso.dicasGratis,
  })
  const nota = resultado.resolvido
    ? { jogador, apelido: apelido.apelido, caso, pontos: resultado.total, lupas: resultado.lupas }
    : null
  return { ok: true, nota, resultado }
}

/** O pedaço do D1 que o ranking usa; o tipo completo fica em @cloudflare/workers-types. */
export interface BancoD1 {
  prepare(sql: string): {
    bind(...valores: unknown[]): {
      run(): Promise<unknown>
      all<T>(): Promise<{ results: T[] }>
    }
  }
  batch(consultas: unknown[]): Promise<unknown>
}

export interface LinhaRanking {
  apelido: string
  pontos: number
  /** Lupas no ranking de um caso; casos resolvidos no ranking geral. */
  detalhe: number
  /** O jogador que pediu a lista está nesta linha. */
  voce?: boolean
}

/** Grava a nota, guardando só a melhor de cada jogador em cada caso, e o apelido mais recente. */
export async function gravar(db: BancoD1, nota: Nota, agora = Date.now()) {
  await db.batch([
    db
      .prepare(
        `INSERT INTO jogadores (id, apelido, atualizado_em) VALUES (?1, ?2, ?3)
         ON CONFLICT (id) DO UPDATE SET apelido = excluded.apelido, atualizado_em = excluded.atualizado_em`,
      )
      .bind(nota.jogador, nota.apelido, agora),
    db
      .prepare(
        `INSERT INTO notas (jogador, caso, pontos, lupas, criado_em) VALUES (?1, ?2, ?3, ?4, ?5)
         ON CONFLICT (jogador, caso) DO UPDATE SET pontos = excluded.pontos, lupas = excluded.lupas,
           criado_em = excluded.criado_em
         WHERE excluded.pontos > notas.pontos`,
      )
      .bind(nota.jogador, nota.caso, nota.pontos, nota.lupas, agora),
  ])
}

/** Registros de início com mais de dois dias são apagados: nenhuma partida dura tanto. */
const VALIDADE_INICIO_MS = 2 * 24 * 3_600_000

/** Anota o começo de uma partida ranqueada e devolve o registro que o navegador manda com a nota. */
export async function iniciar(
  db: BancoD1,
  jogador: string,
  caso: string,
  agora = Date.now(),
  id = crypto.randomUUID(),
) {
  await db.batch([
    db.prepare('DELETE FROM inicios WHERE criado_em < ?1').bind(agora - VALIDADE_INICIO_MS),
    db
      .prepare('INSERT INTO inicios (id, jogador, caso, criado_em) VALUES (?1, ?2, ?3, ?4)')
      .bind(id, jogador, caso, agora),
  ])
  return id
}

export async function buscarInicio(db: BancoD1, id: string): Promise<Inicio | null> {
  const { results } = await db
    .prepare('SELECT jogador, caso, criado_em, usado FROM inicios WHERE id = ?1')
    .bind(id)
    .all<Inicio>()
  return results[0] ?? null
}

/** Marca o registro como usado: cada partida vale uma nota. */
export async function usarInicio(db: BancoD1, id: string) {
  await db.prepare('UPDATE inicios SET usado = 1 WHERE id = ?1').bind(id).run()
}

/** Quantos pedidos cada endereço pode fazer por hora, em cada rota. */
export const LIMITES = { inicio: 60, nota: 30, apagar: 10 } as const

/**
 * Conta mais um pedido desta chave (o resumo do IP com a rota) na hora atual e
 * diz se ainda está dentro do limite. As horas anteriores são apagadas.
 */
export async function dentroDoLimite(db: BancoD1, chave: string, limite: number, agora = Date.now()) {
  const janela = Math.floor(agora / 3_600_000)
  await db.prepare('DELETE FROM limites WHERE janela < ?1').bind(janela).run()
  const { results } = await db
    .prepare(
      `INSERT INTO limites (chave, janela, contagem) VALUES (?1, ?2, 1)
       ON CONFLICT (chave, janela) DO UPDATE SET contagem = contagem + 1
       RETURNING contagem`,
    )
    .bind(chave, janela)
    .all<{ contagem: number }>()
  return (results[0]?.contagem ?? 0) <= limite
}

/** O resumo do IP que vira chave de limite: o endereço em si não é guardado. */
export async function chaveDoEndereco(ip: string, rota: string, agora = Date.now()) {
  const janela = Math.floor(agora / 3_600_000)
  const bytes = new TextEncoder().encode(`${ip}|${rota}|${janela}`)
  const resumo = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
  return [...resumo.slice(0, 12)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

/** Apaga tudo o que o ranking guarda de um jogador (política de privacidade). */
export async function apagar(db: BancoD1, jogador: string) {
  await db.batch([
    db.prepare('DELETE FROM inicios WHERE jogador = ?1').bind(jogador),
    db.prepare('DELETE FROM notas WHERE jogador = ?1').bind(jogador),
    db.prepare('DELETE FROM jogadores WHERE id = ?1').bind(jogador),
  ])
}

export const TAMANHO_RANKING = 10

/** Os dez melhores de um caso, ou do arquivo inteiro (soma das melhores notas) quando `caso` é null. */
export async function listar(db: BancoD1, caso: string | null, jogador: string | null) {
  const consulta = caso
    ? db
        .prepare(
          `SELECT j.apelido, n.pontos, n.lupas AS detalhe, n.jogador = ?3 AS voce
           FROM notas n JOIN jogadores j ON j.id = n.jogador
           WHERE n.caso = ?1 ORDER BY n.pontos DESC, n.criado_em ASC LIMIT ?2`,
        )
        .bind(caso, TAMANHO_RANKING, jogador)
    : db
        .prepare(
          `SELECT j.apelido, SUM(n.pontos) AS pontos, COUNT(*) AS detalhe, n.jogador = ?3 AS voce
           FROM notas n JOIN jogadores j ON j.id = n.jogador
           GROUP BY n.jogador ORDER BY pontos DESC, MAX(n.criado_em) ASC LIMIT ?2`,
        )
        .bind(caso, TAMANHO_RANKING, jogador)
  const { results } = await consulta.all<Omit<LinhaRanking, 'voce'> & { voce: number | null }>()
  return results.map((l) => ({ ...l, voce: l.voce === 1 }))
}
