import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { Caso } from '../caso/schema'
import { nomeCurto } from './nome'
import { nomeDoArquivo, retratoDe } from './retratos'

const raiz = process.cwd()
const casos = readdirSync(join(raiz, 'casos'), { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => Caso.parse(JSON.parse(readFileSync(join(raiz, 'casos', d.name, 'caso.json'), 'utf8'))))
const suspeitos = casos.flatMap((c) => c.suspeitos.map((s) => ({ ...s, caso: c.numero })))

describe('retratos', () => {
  it('acha o retrato pelo id do suspeito', () => {
    expect(retratoDe('voss', { voss: '/assets/voss.webp' })).toBe('/assets/voss.webp')
    expect(retratoDe('crewe', { voss: '/assets/voss.webp' })).toBeUndefined()
    expect(retratoDe('constructor', {})).toBeUndefined()
  })

  it('tira a pasta e a extensão do nome do arquivo', () => {
    expect(nomeDoArquivo('/retratos/durrant.webp')).toBe('durrant')
  })

  it('cada arquivo em retratos/ é de um suspeito que existe', () => {
    const ids = new Set(suspeitos.map((s) => s.id))
    for (const f of readdirSync(join(raiz, 'retratos'))) {
      if (f === 'LEIA-ME.md') continue
      expect(f, 'use .webp, .png ou .jpg').toMatch(/^[a-z0-9-]+\.(webp|png|jpg)$/)
      expect(ids.has(nomeDoArquivo(f)), `${f} não é de nenhum suspeito`).toBe(true)
    }
  })

  it('o mesmo id é sempre a mesma pessoa, para o retrato servir em todos os casos', () => {
    const porId = new Map<string, string>()
    for (const s of suspeitos) {
      const nome = nomeCurto(s.nome) + ' ' + s.nome.split(' ').at(-1)
      const visto = porId.get(s.id)
      if (visto) expect(nome, `"${s.id}" no caso ${s.caso}`).toBe(visto)
      else porId.set(s.id, nome)
    }
  })
})
