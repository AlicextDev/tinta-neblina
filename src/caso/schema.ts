import { z } from 'zod'

/**
 * Formato de um caso (GDD, seção 10). O caso fica em `casos/<id>/caso.json`,
 * os documentos em `casos/<id>/docs/*.html` e a solução em `solucao.json`,
 * que no modo ranqueado só existe no servidor.
 */

const id = z.string().regex(/^[a-z0-9-]+$/, 'use só minúsculas, números e hífen')
const trechoId = z.string().regex(/^t-[a-z0-9-]+$/, 'trechos começam com "t-"')

/** Objetos de referência da escrivaninha (GDD 4.10). */
export const REFERENCIAS = [
  'almanaque-1889',
  'horario-de-trens',
  'tabela-de-moedas',
  'guia-de-carimbos',
  'anuario-de-enderecos',
  'mapa-do-bairro',
  'fichario-da-delegacia',
  'tabela-de-tintas',
] as const
export type Referencia = (typeof REFERENCIAS)[number]

export const Trecho = z.object({
  id: trechoId,
  texto: z.string().min(1),
  soComLupa: z.boolean().optional(),
})

export const Documento = z.object({
  id: z.string().regex(/^doc-[a-z0-9-]+$/, 'documentos começam com "doc-"'),
  nome: z.string().min(1),
  tipo: z.string().min(1),
  /** Onde o papel começa: na mesa, num escaninho, ou só chega se o jogador mandar o telegrama. */
  local: z.enum(['mesa', 'escaninho', 'telegrama']),
  frente: z.string().endsWith('.html'),
  verso: z.string().endsWith('.html').nullable(),
  /** Largura e altura na mesa, em pixels do palco de 1280 × 720. */
  tamanho: z.tuple([z.number().positive(), z.number().positive()]),
  /** Centro (x, y) e rotação em graus quando o papel está na mesa. */
  posicao: z.tuple([z.number(), z.number(), z.number()]),
  trechos: z.array(Trecho),
})

export const Suspeito = z.object({
  id,
  nome: z.string().min(1),
  relacao: z.string().min(1),
  alibi: z.string().min(1),
})

const Opcao = z.object({ id, texto: z.string().min(1) })

export const Pergunta = z.enum(['quem', 'como', 'porque'])
export type Pergunta = z.infer<typeof Pergunta>

export const Dica = z.discriminatedUnion('nivel', [
  z.object({ nivel: z.literal('olhar'), alvo: z.string() }),
  z.object({ nivel: z.literal('foco'), alvo: trechoId }),
  z.object({ nivel: z.literal('pergunta'), texto: z.string().min(1) }),
])

export const Caso = z
  .object({
    id,
    arquivo: z.number().int().positive(),
    numero: z.number().int().positive(),
    titulo: z.string().min(1),
    /** Dia do crime (AAAA-MM-DD). O almanaque abre neste mês. */
    data: z.string().regex(/^1[89]\d\d-\d\d-\d\d$/, 'use AAAA-MM-DD'),
    dificuldade: z.enum(['tutorial', 'facil', 'medio', 'dificil']),
    tempoLimiteMin: z.number().int().positive().nullable(),
    dicasGratis: z.boolean(),
    ferramentas: z.array(z.enum(['lupa', 'lampada', 'contra-luz', 'linha-do-tempo'])),
    referencias: z.array(z.enum(REFERENCIAS)),
    suspeitos: z.array(Suspeito).min(2),
    documentos: z.array(Documento).min(1),
    acusacao: z.object({
      quem: z.array(Opcao).min(2),
      como: z.array(Opcao).min(2),
      porque: z.array(Opcao).min(2),
    }),
    dicas: z.tuple([Dica, Dica, Dica]),
    /**
     * Ajuda extra (GDD 4.10): uma vez por caso, um telegrama ao inspetor pede
     * um documento a mais. Custa tempo no relógio, não pontos.
     */
    telegrama: z.object({ pedido: z.string().min(1), documento: z.string() }).optional(),
  })
  .superRefine((caso, ctx) => {
    const docs = new Set<string>()
    const trechos = new Set<string>()
    for (const d of caso.documentos) {
      if (docs.has(d.id)) ctx.addIssue({ code: 'custom', message: `documento repetido: ${d.id}` })
      docs.add(d.id)
      for (const t of d.trechos) {
        if (trechos.has(t.id)) ctx.addIssue({ code: 'custom', message: `trecho repetido: ${t.id}` })
        trechos.add(t.id)
      }
    }
    const suspeitos = new Set(caso.suspeitos.map((s) => s.id))
    for (const o of caso.acusacao.quem) {
      if (!suspeitos.has(o.id))
        ctx.addIssue({ code: 'custom', message: `"quem" cita suspeito inexistente: ${o.id}` })
    }
    for (const d of caso.dicas) {
      if (d.nivel === 'olhar' && !docs.has(d.alvo))
        ctx.addIssue({ code: 'custom', message: `dica aponta documento inexistente: ${d.alvo}` })
      if (d.nivel === 'foco' && !trechos.has(d.alvo))
        ctx.addIssue({ code: 'custom', message: `dica aponta trecho inexistente: ${d.alvo}` })
    }
    const doTelegrama = caso.documentos.filter((d) => d.local === 'telegrama').map((d) => d.id)
    if (caso.telegrama) {
      const alvo = caso.documentos.find((d) => d.id === caso.telegrama!.documento)
      if (alvo?.local !== 'telegrama')
        ctx.addIssue({
          code: 'custom',
          message: `o telegrama pede um documento que não chega por telegrama: ${caso.telegrama.documento}`,
        })
    }
    if (doTelegrama.length > (caso.telegrama ? 1 : 0))
      ctx.addIssue({ code: 'custom', message: `documentos com local "telegrama" sem pedido: ${doTelegrama}` })
    if ((caso.dificuldade === 'tutorial') !== (caso.tempoLimiteMin === null))
      ctx.addIssue({ code: 'custom', message: 'só o tutorial fica sem relógio' })
  })
export type Caso = z.infer<typeof Caso>
export type Documento = z.infer<typeof Documento>

/** Destino de um fio no quadro: um álibi, um motivo ou outro recorte. */
export const Alvo = z.string().regex(/^(alibi|motivo):[a-z0-9-]+$/)

export const TipoLigacao = z.enum(['confirma', 'contradiz', 'explica'])
export type TipoLigacao = z.infer<typeof TipoLigacao>

export const Solucao = z.object({
  caso: id,
  respostas: z.object({
    quem: z.object({ resposta: id, provas: z.array(trechoId).min(1) }),
    como: z.object({ resposta: id, provas: z.array(trechoId).min(1) }),
    porque: z.object({ resposta: id, provas: z.array(trechoId).min(1) }),
  }),
  deducoes: z
    .array(
      z.object({
        de: trechoId,
        /** Outros trechos que provam a mesma coisa (ex.: o telegrama repete o que o ingresso mostra). */
        alternativas: z.array(trechoId).optional(),
        para: Alvo,
        tipo: TipoLigacao,
        texto: z.string().min(1),
      }),
    )
    .min(1),
  /** Solução comentada, mostrada na tela de resultado: um item por passo do raciocínio. */
  explicacao: z.array(z.string().min(1)).min(1),
  /** Fecho do arquivo: o envelope que o inspetor manda depois do último caso (GDD 9.1, caso 5). */
  gancho: z.string().min(1).optional(),
  /** P.S. do inspetor na tela de resultado: puxa o fio da temporada (GDD 9.2, caso 8). */
  ps: z.string().min(1).optional(),
  /** Recorte de jornal que vem junto do resultado e abre o próximo arquivo (GDD 9.2, caso 10). */
  recorte: z.string().min(1).optional(),
})
export type Solucao = z.infer<typeof Solucao>

/** Confere se a solução bate com o caso: respostas e trechos precisam existir nele. */
export function conferirSolucao(caso: Caso, solucao: Solucao): string[] {
  const erros: string[] = []
  if (solucao.caso !== caso.id) erros.push(`solução é de outro caso: ${solucao.caso}`)
  const trechos = new Set(caso.documentos.flatMap((d) => d.trechos.map((t) => t.id)))
  const suspeitos = new Set(caso.suspeitos.map((s) => s.id))
  for (const p of Pergunta.options) {
    const r = solucao.respostas[p]
    if (!caso.acusacao[p].some((o) => o.id === r.resposta))
      erros.push(`${p}: resposta "${r.resposta}" não está entre as opções`)
    for (const t of r.provas) if (!trechos.has(t)) erros.push(`${p}: prova "${t}" não existe`)
  }
  for (const d of solucao.deducoes) {
    for (const t of [d.de, ...(d.alternativas ?? [])])
      if (!trechos.has(t)) erros.push(`dedução parte de trecho inexistente: ${t}`)
    const quem = d.para.split(':')[1]
    if (!suspeitos.has(quem)) erros.push(`dedução aponta suspeito inexistente: ${d.para}`)
  }
  return erros
}
