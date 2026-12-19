import { describe, expect, it } from 'vitest'
import { casos } from '../caso/casos'
import type { Entrega } from '../caso/pontuacao'
import { pontuar } from '../caso/pontuacao'
import { GABARITO } from './gabarito'
import { conferirEnvio, MINIMO_MS, type Envio, type Relogio } from './servidor'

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

const INICIO = '3c9f1a2b-4d5e-4f60-8a71-b82c93d4e5f6'

/** O registro de início da partida, aberto `decorridoMs` antes da entrega (5 minutos por padrão). */
function relogio(envio: Envio, decorridoMs = 300_000, usado = 0): Relogio {
  return {
    inicio: { jogador: envio.jogador, caso: envio.caso, criado_em: 1_000_000, usado },
    agora: 1_000_000 + decorridoMs,
  }
}

/** Os casos que têm relógio: só eles entram no ranking. */
const comRelogio = casos.filter((c) => c.caso.tempoLimiteMin !== null)

describe('ranking: o servidor confere o relatório', () => {
  it('conhece todos os casos da pasta casos/, com a mesma solução do jogo', () => {
    expect([...GABARITO.keys()].sort()).toEqual(casos.map((c) => c.caso.id).sort())
    for (const c of casos) expect(GABARITO.get(c.caso.id)!.solucao).toEqual(c.solucao)
  })

  it('recalcula a nota de um relatório perfeito igual ao jogo', () => {
    for (const { caso, solucao } of comRelogio) {
      const envio = perfeito(caso.id)
      // Pelo relógio do servidor passou pouco tempo: vale o tempo do navegador (0.5).
      const conferido = conferirEnvio(envio, relogio(envio))
      const esperado = pontuar(solucao, { ...envio.entrega, dicasGratis: caso.dicasGratis } as Entrega)
      expect(conferido).toMatchObject({
        ok: true,
        nota: { jogador: JOGADOR, apelido: 'Lady Ada', caso: caso.id, pontos: esperado.total },
      })
    }
  })

  it('ignora a nota que o navegador diria: o que vale são as respostas', () => {
    const envio = perfeito('a1-c2-chapelaria-marsh')
    const conferido = conferirEnvio({ ...envio, pontos: 99999, total: 99999 }, relogio(envio))
    expect(conferido.ok && conferido.nota!.pontos).toBeLessThanOrEqual(1050)
  })

  it('não grava nota de relatório errado', () => {
    const envio = perfeito('a1-c2-chapelaria-marsh')
    envio.entrega.respostas.quem.escolha = 'outra-pessoa'
    expect(conferirEnvio(envio, relogio(envio))).toMatchObject({ ok: true, nota: null })
  })

  it('não deixa o navegador dizer que as dicas eram grátis', () => {
    const envio = perfeito('a1-c4-rifa-associacao')
    const sem = conferirEnvio(envio, relogio(envio))
    envio.entrega.dicas = [1, 2, 3]
    const com = conferirEnvio({ ...envio, entrega: { ...envio.entrega, dicasGratis: true } }, relogio(envio))
    expect(sem.ok && com.ok && com.nota!.pontos < sem.nota!.pontos).toBe(true)
  })

  it('recusa envio sem tempo, caso desconhecido, caso sem relógio ou apelido proibido', () => {
    const envio = perfeito('a1-c2-chapelaria-marsh')
    const r = relogio(envio)
    expect(conferirEnvio({ ...envio, entrega: { ...envio.entrega, tempoRestante: null } }, r)).toMatchObject({
      ok: false,
      status: 400,
    })
    expect(conferirEnvio({ ...envio, caso: 'a9-c9-nada' }, r)).toMatchObject({ ok: false, status: 404 })
    expect(conferirEnvio({ ...envio, apelido: 'merda' }, r)).toMatchObject({ ok: false, status: 422 })
    expect(conferirEnvio({ ...envio, jogador: 'qualquer' }, r)).toMatchObject({ ok: false, status: 400 })
    const tutorial = perfeito('a1-c1-confeitaria-ashby')
    expect(conferirEnvio(tutorial, relogio(tutorial))).toMatchObject({ ok: false, status: 422 })
  })
})

describe('ranking: o relógio do servidor', () => {
  const envio = { ...perfeito('a1-c2-chapelaria-marsh'), inicio: INICIO }
  const pontos = (r: Relogio, tempoRestante = 1) => {
    const c = conferirEnvio({ ...envio, entrega: { ...envio.entrega, tempoRestante } }, r)
    return c.ok ? c.nota!.pontos : null
  }

  it('não aceita relógio cheio de quem demorou: vale o menor dos dois relógios', () => {
    // O caso 2 tem 20 minutos; pelo servidor passaram 15. O navegador diz que sobrou tudo.
    const honesto = pontos(relogio(envio, 15 * 60_000), 0.25)
    expect(pontos(relogio(envio, 15 * 60_000), 1)).toBe(honesto)
    // O navegador para com a aba escondida: se ele diz que sobrou menos, vale o dele.
    expect(pontos(relogio(envio, 60_000), 0.25)).toBe(honesto)
  })

  it('recusa partida sem registro de início, de outro jogador ou de outro caso', () => {
    expect(conferirEnvio(envio, { inicio: null, agora: 0 })).toMatchObject({ ok: false, status: 422 })
    const r = relogio(envio)
    expect(conferirEnvio(envio, { ...r, inicio: { ...r.inicio!, jogador: 'outro' } })).toMatchObject({
      ok: false,
      status: 422,
    })
    expect(
      conferirEnvio(envio, { ...r, inicio: { ...r.inicio!, caso: 'a1-c3-joalheria-ferrand' } }),
    ).toMatchObject({ ok: false, status: 422 })
  })

  it('recusa relatório rápido demais e registro já usado', () => {
    expect(conferirEnvio(envio, relogio(envio, MINIMO_MS - 1))).toMatchObject({ ok: false, status: 422 })
    expect(conferirEnvio(envio, relogio(envio, 300_000, 1))).toMatchObject({ ok: false, status: 409 })
  })
})
