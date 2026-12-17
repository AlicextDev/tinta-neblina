import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { Caso, Solucao, conferirSolucao } from './schema'

const raiz = join(process.cwd(), 'casos')
const pastas = readdirSync(raiz, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name)

const ler = (...p: string[]) => readFileSync(join(raiz, ...p), 'utf8')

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
      const html = ler(pasta, doc.frente)
      const el = new DOMParser().parseFromString(html, 'text/html')
      for (const t of doc.trechos) {
        const marcado = el.querySelector(`[data-t="${t.id}"]`)
        expect(marcado, `falta data-t="${t.id}" em ${doc.frente}`).not.toBeNull()
        expect(marcado!.textContent?.trim()).toBe(t.texto)
      }
    },
  )

  it('não tem trechos marcados no HTML que faltam no JSON', () => {
    const declarados = new Set(caso.documentos.flatMap((d) => d.trechos.map((t) => t.id)))
    for (const doc of caso.documentos) {
      const el = new DOMParser().parseFromString(ler(pasta, doc.frente), 'text/html')
      for (const m of el.querySelectorAll('[data-t]')) {
        expect(declarados.has(m.getAttribute('data-t')!), `${doc.frente}: ${m.getAttribute('data-t')}`).toBe(
          true,
        )
      }
    }
  })
})
