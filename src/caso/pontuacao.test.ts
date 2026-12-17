import { describe, expect, it } from 'vitest'
import { avaliarDeducoes, lupas, pontuar, type Entrega } from './pontuacao'
import type { Solucao } from './schema'

const solucao: Solucao = {
  caso: 'a1-c1-confeitaria-ashby',
  respostas: {
    quem: { resposta: 'julian', provas: ['t-assinatura-taverna', 't-hora-taverna'] },
    como: { resposta: 'chave', provas: ['t-copia-chave'] },
    porque: { resposta: 'divida', provas: ['t-divida'] },
  },
  deducoes: [
    { de: 't-data-peca', para: 'alibi:julian', tipo: 'contradiz' },
    { de: 't-saida-rose', para: 'alibi:rose', tipo: 'confirma' },
    { de: 't-cobertura', para: 'motivo:thomas', tipo: 'contradiz' },
  ],
}

const certas = (): Entrega => ({
  respostas: {
    quem: { escolha: 'julian', prova: 't-assinatura-taverna' },
    como: { escolha: 'chave', prova: 't-copia-chave' },
    porque: { escolha: 'divida', prova: 't-divida' },
  },
  ligacoes: [
    { de: 't-data-peca', para: 'alibi:julian', tipo: 'contradiz' },
    { de: 't-saida-rose', para: 'alibi:rose', tipo: 'confirma' },
    { de: 't-cobertura', para: 'motivo:thomas', tipo: 'contradiz' },
  ],
  dicas: [],
  dicasGratis: true,
  tempoRestante: null,
  tentativa: 1,
})

describe('pontuar', () => {
  it('dá 1.000 pontos e 5 lupas a um relatório perfeito no tutorial', () => {
    const r = pontuar(solucao, certas())
    expect(r.resolvido).toBe(true)
    expect(r.total).toBe(1000)
    expect(r.lupas).toBe(5)
  })

  it('reproduz o teste do protótipo: 3 deduções e 1 ligação errada dão 975', () => {
    const e = certas()
    e.ligacoes.push({ de: 't-janela', para: 'alibi:thomas', tipo: 'confirma' })
    const r = pontuar(solucao, e)
    expect(r.deducoes).toEqual({ encontradas: [true, true, true], erradas: 1, pontos: 125 })
    expect(r.total).toBe(975)
  })

  it('dá metade dos pontos quando a prova não sustenta a resposta', () => {
    const e = certas()
    e.respostas.quem.prova = 't-janela'
    e.respostas.como.prova = null
    const r = pontuar(solucao, e)
    expect(r.linhas.map((l) => l.pontos)).toEqual([150, 100, 200])
    expect(r.total).toBe(1000 - 150 - 100)
  })

  it('ligações entre dois recortes não valem nem tiram pontos', () => {
    expect(avaliarDeducoes(solucao, [{ de: 't-janela', para: 'r3', tipo: 'explica' }])).toEqual({
      encontradas: [false, false, false],
      erradas: 0,
      pontos: 0,
    })
  })

  it('não deixa as deduções ficarem negativas', () => {
    const r = avaliarDeducoes(solucao, [
      { de: 't-janela', para: 'alibi:rose', tipo: 'contradiz' },
      { de: 't-divida', para: 'motivo:thomas', tipo: 'explica' },
    ])
    expect(r.pontos).toBe(0)
    expect(r.erradas).toBe(2)
  })

  it('desconta as dicas sobre o total, contando cada dica uma vez', () => {
    const e = { ...certas(), dicasGratis: false, dicas: [1, 3, 3] as Array<1 | 2 | 3> }
    expect(pontuar(solucao, e).descontoDicas).toBe(25)
    expect(pontuar(solucao, e).total).toBe(750)
  })

  it('dá bônus de tempo proporcional quando há relógio', () => {
    expect(pontuar(solucao, { ...certas(), tempoRestante: 0.5 }).bonusTempo).toBe(75)
    expect(pontuar(solucao, { ...certas(), tempoRestante: 0 }).bonusTempo).toBe(0)
  })

  it('tira 25% na segunda tentativa', () => {
    expect(pontuar(solucao, { ...certas(), tentativa: 2 }).total).toBe(750)
  })

  it('devolve o relatório na primeira tentativa errada e encerra na segunda', () => {
    const e = certas()
    e.respostas.quem.escolha = 'rose'
    expect(pontuar(solucao, e)).toMatchObject({ resolvido: false, devolvido: true, total: 0 })
    expect(pontuar(solucao, { ...e, tentativa: 2 })).toMatchObject({ resolvido: false, devolvido: false })
  })
})

describe('lupas', () => {
  it.each([
    [1000, 5],
    [900, 5],
    [899, 4],
    [750, 4],
    [600, 3],
    [400, 2],
    [100, 1],
  ])('%i pontos valem %i lupas', (pontos, nota) => {
    expect(lupas(pontos)).toBe(nota)
  })
})
