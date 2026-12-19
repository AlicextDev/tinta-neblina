// @vitest-environment node
import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { beforeEach, describe, expect, it } from 'vitest'
import {
  apagar,
  buscarInicio,
  chaveDoEndereco,
  dentroDoLimite,
  gravar,
  iniciar,
  listar,
  usarInicio,
  type BancoD1,
  type Nota,
} from './servidor'

/** Um D1 de mentira sobre o SQLite do Node, com a mesma migração do banco de verdade. */
function bancoDeTeste(): BancoD1 {
  const sqlite = new DatabaseSync(':memory:')
  for (const migracao of ['0001_ranking.sql', '0002_inicios_e_limites.sql'])
    sqlite.exec(readFileSync(`migrations/${migracao}`, 'utf8'))
  const prepare = (sql: string) => ({
    bind: (...valores: unknown[]) => {
      const args = valores as Array<string | number | null>
      return {
        run: async () => sqlite.prepare(sql).run(...args),
        all: async <T>() => ({ results: sqlite.prepare(sql).all(...args) as T[] }),
      }
    },
  })
  return {
    prepare,
    batch: async (consultas) => {
      for (const c of consultas as Array<{ run(): Promise<unknown> }>) await c.run()
    },
  }
}

const ADA = '11111111-1111-4111-8111-111111111111'
const BIA = '22222222-2222-4222-8222-222222222222'
const nota = (jogador: string, apelido: string, caso: string, pontos: number): Nota => ({
  jogador,
  apelido,
  caso,
  pontos,
  lupas: 3,
})

describe('ranking no banco', () => {
  let db: BancoD1
  beforeEach(() => {
    db = bancoDeTeste()
  })

  it('guarda só a melhor nota de cada jogador em cada caso', async () => {
    await gravar(db, nota(ADA, 'Ada', 'c1', 700), 1)
    await gravar(db, nota(ADA, 'Ada', 'c1', 500), 2)
    await gravar(db, nota(ADA, 'Ada', 'c1', 820), 3)
    expect(await listar(db, 'c1', null)).toEqual([{ apelido: 'Ada', pontos: 820, detalhe: 3, voce: false }])
  })

  it('soma as melhores notas no ranking geral e marca quem pediu', async () => {
    await gravar(db, nota(ADA, 'Ada', 'c1', 700), 1)
    await gravar(db, nota(ADA, 'Ada', 'c2', 600), 2)
    await gravar(db, nota(BIA, 'Bia', 'c1', 900), 3)
    expect(await listar(db, null, BIA)).toEqual([
      { apelido: 'Ada', pontos: 1300, detalhe: 2, voce: false },
      { apelido: 'Bia', pontos: 900, detalhe: 1, voce: true },
    ])
  })

  it('usa o apelido mais recente e desempata por quem chegou antes', async () => {
    await gravar(db, nota(BIA, 'Bia', 'c1', 800), 1)
    await gravar(db, nota(ADA, 'Ada', 'c1', 800), 2)
    await gravar(db, nota(ADA, 'Ada Lovelace', 'c2', 100), 3)
    const linhas = await listar(db, 'c1', null)
    expect(linhas.map((l) => l.apelido)).toEqual(['Bia', 'Ada Lovelace'])
  })

  it('anota o início da partida, marca como usado e esquece registros velhos', async () => {
    const dia = 24 * 3_600_000
    const velho = await iniciar(db, ADA, 'c1', 1_000)
    const id = await iniciar(db, ADA, 'c2', 3 * dia)
    expect(await buscarInicio(db, id)).toEqual({ jogador: ADA, caso: 'c2', criado_em: 3 * dia, usado: 0 })
    await usarInicio(db, id)
    expect((await buscarInicio(db, id))!.usado).toBe(1)
    expect(await buscarInicio(db, velho)).toBeNull()
  })

  it('limita os pedidos por hora de cada endereço, sem guardar o IP', async () => {
    const hora = 3_600_000
    const chave = await chaveDoEndereco('203.0.113.7', 'nota', 5 * hora)
    expect(chave).not.toContain('203.0.113.7')
    expect(chave).not.toBe(await chaveDoEndereco('203.0.113.8', 'nota', 5 * hora))
    const vezes = []
    for (let i = 0; i < 4; i++) vezes.push(await dentroDoLimite(db, chave, 3, 5 * hora))
    expect(vezes).toEqual([true, true, true, false])
    // Na hora seguinte a conta recomeça.
    expect(await dentroDoLimite(db, chave, 3, 6 * hora)).toBe(true)
  })

  it('apaga as notas e o apelido de um jogador, e só dele', async () => {
    await gravar(db, nota(ADA, 'Ada', 'c1', 700), 1)
    await gravar(db, nota(BIA, 'Bia', 'c1', 900), 2)
    const inicio = await iniciar(db, ADA, 'c1', 3)
    await apagar(db, ADA)
    expect((await listar(db, null, null)).map((l) => l.apelido)).toEqual(['Bia'])
    expect(await buscarInicio(db, inicio)).toBeNull()
  })
})
