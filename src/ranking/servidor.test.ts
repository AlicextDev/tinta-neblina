import { describe, expect, it } from 'vitest'
import { casos } from '../caso/casos'
import type { Entrega } from '../caso/pontuacao'
import { pontuar } from '../caso/pontuacao'
import { GABARITO } from './gabarito'
import { conferirEnvio, type Envio } from './servidor'

const JOGADOR = '7b0e3a52-6f7d-4c1e-9a43-0c2b5f1d8e90'

/** Um relatório perfeito para o caso: respostas e provas da solução, sem dicas. */
function perfeito(id: string): Envio {
  const { solucao } = GABARITO.get(id)!
  const r = (p: 'quem' | 'como' | 'porque') => ({
    escolha: solucao.respostas[p].resposta,
    prova: solucao.respostas[p].provas[0],
  })
  return {
    jogador: JOGADOR,
    apelido: 'Lady Ada',
    caso: id,
    entrega: {
      respostas: { quem: r('quem'), como: r('como'), porque: r('porque') },
      ligacoes: solucao.deducoes.map((d) => ({ de: d.de, para: d.para, tipo: d.tipo })),
      dicas: [],
      tempoRestante: 0.5,
      tentativa: 1,
    },
  }
}

describe('ranking: o servidor confere o relatório', () => {
  it('conhece todos os casos da pasta casos/, com a mesma solução do jogo', () => {
    expect([...GABARITO.keys()].sort()).toEqual(casos.map((c) => c.caso.id).sort())
    for (const c of casos) expect(GABARITO.get(c.caso.id)!.solucao).toEqual(c.solucao)
  })

  it('recalcula a nota de um relatório perfeito igual ao jogo', () => {
    for (const { caso, solucao } of casos) {
      const envio = perfeito(caso.id)
      const conferido = conferirEnvio(envio)
      const esperado = pontuar(solucao, { ...envio.entrega, dicasGratis: caso.dicasGratis } as Entrega)
      expect(conferido).toMatchObject({
        ok: true,
        nota: { jogador: JOGADOR, apelido: 'Lady Ada', caso: caso.id, pontos: esperado.total },
      })
    }
  })

  it('ignora a nota que o navegador diria: o que vale são as respostas', () => {
    const envio = perfeito('a1-c1-confeitaria-ashby')
    const conferido = conferirEnvio({ ...envio, pontos: 99999, total: 99999 })
    expect(conferido.ok && conferido.nota!.pontos).toBeLessThanOrEqual(1050)
  })

  it('não grava nota de relatório errado', () => {
    const envio = perfeito('a1-c1-confeitaria-ashby')
    envio.entrega.respostas.quem.escolha = 'outra-pessoa'
    expect(conferirEnvio(envio)).toMatchObject({ ok: true, nota: null })
  })

  it('não deixa o navegador dizer que as dicas eram grátis', () => {
    const envio = perfeito('a1-c4-rifa-associacao')
    const sem = conferirEnvio(envio)
    envio.entrega.dicas = [1, 2, 3]
    const com = conferirEnvio({ ...envio, entrega: { ...envio.entrega, dicasGratis: true } })
    expect(sem.ok && com.ok && com.nota!.pontos < sem.nota!.pontos).toBe(true)
  })

  it('recusa envio sem tempo, caso desconhecido ou apelido proibido', () => {
    const envio = perfeito('a1-c1-confeitaria-ashby')
    expect(conferirEnvio({ ...envio, entrega: { ...envio.entrega, tempoRestante: null } })).toMatchObject({
      ok: false,
      status: 400,
    })
    expect(conferirEnvio({ ...envio, caso: 'a9-c9-nada' })).toMatchObject({ ok: false, status: 404 })
    expect(conferirEnvio({ ...envio, apelido: 'merda' })).toMatchObject({ ok: false, status: 422 })
    expect(conferirEnvio({ ...envio, jogador: 'qualquer' })).toMatchObject({ ok: false, status: 400 })
  })
})
