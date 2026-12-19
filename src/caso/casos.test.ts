import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { DIAS_DA_SEMANA, MESES, diaDaSemana } from '../referencias/almanaque'
import { Caso, Solucao, conferirSolucao } from './schema'

/** "sábado, 9 de março de 1889", "Sexta, 8 de março", "segunda-feira, 11 de março"… */
const DATA_ESCRITA = new RegExp(
  `(${DIAS_DA_SEMANA.join('|')})(?:-feira)?,\\s+(\\d{1,2})º?\\s+de\\s+(${MESES.join('|')})(?:\\s+de\\s+(\\d{4}))?`,
  'gi',
)

const raiz = join(process.cwd(), 'casos')
const pastas = readdirSync(raiz, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)

const ler = (...p: string[]) => readFileSync(join(raiz, ...p), 'utf8')

/** Frente e verso de um documento, juntos: os trechos podem estar em qualquer lado. */
const lerFaces = (pasta: string, doc: { frente: string; verso: string | null }) =>
  [doc.frente, doc.verso]
    .filter((f): f is string => f !== null)
    .map((f) => ler(pasta, f))
    .join('\n')

describe.each(pastas)('caso %s', (pasta) => {
  const caso = Caso.parse(JSON.parse(ler(pasta, 'caso.json')))
  const solucao = Solucao.parse(JSON.parse(ler(pasta, 'solucao.json')))

  it('tem o id igual ao nome da pasta', () => {
    expect(caso.id).toBe(pasta)
  })

  it('tem uma solução coerente com o caso', () => {
    expect(conferirSolucao(caso, solucao)).toEqual([])
  })

  it.each(caso.documentos.map((d) => [d.id, d] as const))(
    '%s: cada trecho está marcado no HTML',
    (_, doc) => {
      const html = lerFaces(pasta, doc)
      const el = new DOMParser().parseFromString(html, 'text/html')
      for (const t of doc.trechos) {
        const marcado = el.querySelector(`[data-t="${t.id}"]`)
        expect(marcado, `falta data-t="${t.id}" em ${doc.frente} ou no verso`).not.toBeNull()
        expect(marcado!.textContent?.trim()).toBe(t.texto)
      }
    },
  )

  it('usa a letra de mão pela variável --mao, para a opção “letra legível” funcionar', () => {
    for (const doc of caso.documentos) {
      expect(lerFaces(pasta, doc), doc.frente).not.toMatch(/Kalam|Caveat/)
    }
  })

  it('escreve cada data com o dia da semana certo no calendário de 1889', () => {
    const ano = Number(caso.data.slice(0, 4))
    let conferidas = 0
    for (const doc of caso.documentos) {
      const texto = new DOMParser().parseFromString(lerFaces(pasta, doc), 'text/html').body.textContent ?? ''
      for (const m of texto.matchAll(DATA_ESCRITA)) {
        const semana = DIAS_DA_SEMANA.indexOf(m[1].toLowerCase() as (typeof DIAS_DA_SEMANA)[number])
        const mes = MESES.indexOf(m[3].toLowerCase() as (typeof MESES)[number]) + 1
        const real = diaDaSemana(Number(m[4] ?? ano), mes, Number(m[2]))
        expect(DIAS_DA_SEMANA[real], `${doc.frente}: "${m[0]}"`).toBe(DIAS_DA_SEMANA[semana])
        conferidas++
      }
    }
    // Todo caso tem ao menos uma data escrita; se nenhuma casou, o padrão acima falhou.
    expect(conferidas).toBeGreaterThan(0)
  })

  it('não tem trechos marcados no HTML que faltam no JSON', () => {
    const declarados = new Set(caso.documentos.flatMap((d) => d.trechos.map((t) => t.id)))
    for (const doc of caso.documentos) {
      const el = new DOMParser().parseFromString(lerFaces(pasta, doc), 'text/html')
      for (const m of el.querySelectorAll('[data-t]')) {
        expect(declarados.has(m.getAttribute('data-t')!), `${doc.frente}: ${m.getAttribute('data-t')}`).toBe(
          true,
        )
      }
    }
  })
})
