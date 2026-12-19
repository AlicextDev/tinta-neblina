import { z } from 'zod'
import { pontuar, type Resultado } from '../caso/pontuacao'
import { TipoLigacao } from '../caso/schema'
import { conferirApelido } from './apelido'
import { GABARITO } from './gabarito'

/**
 * O lado do servidor do ranking (GDD 10). O navegador manda as respostas, as
 * ligações, as dicas e o tempo; a nota é calculada de novo aqui, com a solução
 * que só o servidor consulta. Uma nota inventada no navegador não entra.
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
})
export type Envio = z.infer<typeof Envio>

export interface Nota {
  jogador: string
  apelido: string
  caso: string
  pontos: number
  lupas: number
}

export type Conferido =
  { ok: true; nota: Nota | null; resultado: Resultado } | { ok: false; status: 400 | 404 | 422; erro: string }

/** Confere o envio e recalcula a nota. `nota` vem null quando o relatório não resolveu o caso. */
export function conferirEnvio(corpo: unknown): Conferido {
  const envio = Envio.safeParse(corpo)
  if (!envio.success) return { ok: false, status: 400, erro: 'Envio mal formado.' }
  const { jogador, caso, entrega } = envio.data
  const gabarito = GABARITO.get(caso)
  if (!gabarito) return { ok: false, status: 404, erro: 'Caso desconhecido.' }
  const apelido = conferirApelido(envio.data.apelido)
  if (!apelido.ok) return { ok: false, status: 422, erro: apelido.motivo }

  // Se as dicas do caso são grátis, quem diz é o caso, não o navegador.
  const resultado = pontuar(gabarito.solucao, { ...entrega, dicasGratis: gabarito.caso.dicasGratis })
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

/** Apaga tudo o que o ranking guarda de um jogador (política de privacidade). */
export async function apagar(db: BancoD1, jogador: string) {
  await db.batch([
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
