import { describe, expect, it } from 'vitest'
import { casoPorId } from '../caso/casos'
import { pontuar } from '../caso/pontuacao'
import type { Recorte } from '../caderno/recortes'
import type { Fio } from '../quadro/fios'
import { montarEntrega, prontoParaEntregar, type Escolhas } from './entrega'

const { caso, solucao } = casoPorId('a1-c1-confeitaria-ashby')!

const recortes: Recorte[] = [
  { id: 'r1', texto: 'J. Ashby', doc: 'doc-taverna', trecho: 't-assinatura-taverna' },
  { id: 'r2', texto: 'Cópia de chave de cofre', doc: 'doc-serralheiro', trecho: 't-copia-chave' },
  { id: 'r3', texto: 'as £30 vencem na segunda-feira, 11 de março', doc: 'doc-cobranca', trecho: 't-divida' },
  { id: 'r4', texto: 'sábado, 9 de março de 1889', doc: 'doc-ingresso', trecho: 't-data-peca' },
  { id: 'r5', texto: 'Teatro Alcyone', doc: 'doc-ingresso', trecho: null },
]
const fios: Fio[] = [{ a: 'r4', b: 'alibi:julian', tipo: 'contradiz' }]

const certas: Escolhas = {
  quem: { opcao: 'julian', recorte: 'r1' },
  como: { opcao: 'chave', recorte: 'r2' },
  porque: { opcao: 'divida', recorte: 'r3' },
}

describe('relatório de acusação', () => {
  it('só fica pronto com as três respostas e as três provas', () => {
    expect(prontoParaEntregar({}, recortes)).toBe(false)
    expect(prontoParaEntregar({ ...certas, porque: { opcao: 'divida' } }, recortes)).toBe(false)
    expect(prontoParaEntregar({ ...certas, porque: { opcao: 'divida', recorte: 'r9' } }, recortes)).toBe(
      false,
    )
    expect(prontoParaEntregar(certas, recortes)).toBe(true)
  })

  it('entrega as provas pelo trecho do recorte e pontua como a seção 5.1', () => {
    const entrega = montarEntrega(caso, { escolhas: certas, recortes, fios, dicas: [1] }, 1)
    expect(entrega.respostas.quem).toEqual({ escolha: 'julian', prova: 't-assinatura-taverna' })
    expect(entrega.ligacoes).toEqual([{ de: 't-data-peca', para: 'alibi:julian', tipo: 'contradiz' }])
    const r = pontuar(solucao, entrega)
    // 700 das respostas + 50 de uma dedução + 150 de bônus; dica grátis no tutorial.
    expect(r.total).toBe(900)
    expect(r.lupas).toBe(5)
  })

  it('uma prova sem trecho marcado vale metade', () => {
    const escolhas = { ...certas, quem: { opcao: 'julian', recorte: 'r5' } }
    const r = pontuar(solucao, montarEntrega(caso, { escolhas, recortes, fios: [], dicas: [] }, 1))
    expect(r.linhas[0]).toEqual({ pergunta: 'quem', pontos: 150, provaCerta: false })
  })

  it('leva ao relatório o tempo que sobrou no relógio', () => {
    const metade = pontuar(
      solucao,
      montarEntrega(caso, { escolhas: certas, recortes, fios, dicas: [] }, 1, 0.5),
    )
    expect(metade.bonusTempo).toBe(75)
    const esgotado = pontuar(
      solucao,
      montarEntrega(caso, { escolhas: certas, recortes, fios, dicas: [] }, 1, 0),
    )
    expect(esgotado.bonusTempo).toBe(0)
    expect(esgotado.resolvido).toBe(true)
  })

  it('devolve o primeiro relatório errado e fecha o caso no segundo', () => {
    const erradas = { ...certas, quem: { opcao: 'rose', recorte: 'r1' } }
    const primeira = pontuar(
      solucao,
      montarEntrega(caso, { escolhas: erradas, recortes, fios, dicas: [] }, 1),
    )
    expect(primeira).toMatchObject({ resolvido: false, devolvido: true })
    const segunda = pontuar(solucao, montarEntrega(caso, { escolhas: certas, recortes, fios, dicas: [] }, 2))
    expect(segunda).toMatchObject({ resolvido: true, total: Math.round(900 * 0.75) })
  })
})
