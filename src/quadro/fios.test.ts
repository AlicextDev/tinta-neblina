import { describe, expect, it } from 'vitest'
import { avaliarDeducoes } from '../caso/pontuacao'
import { casoPorId } from '../caso/casos'
import type { Recorte } from '../caderno/recortes'
import { ligar, paraPontuacao, semRecorte, type Fio } from './fios'

const { solucao } = casoPorId('a1-c1-confeitaria-ashby')!

const recortes: Recorte[] = [
  { id: 'r1', texto: 'sábado, 9 de março de 1889', doc: 'doc-ingresso', trecho: 't-data-peca' },
  { id: 'r2', texto: '19h05', doc: 'doc-ponto', trecho: 't-saida-rose' },
  { id: 'r3', texto: 'Teatro Alcyone', doc: 'doc-ingresso', trecho: null },
]

describe('fios do quadro', () => {
  it('liga, troca o tipo de um fio que já existe e recusa ligar duas etiquetas', () => {
    let fios: Fio[] = []
    fios = ligar(fios, 'r1', 'alibi:julian', 'confirma')
    fios = ligar(fios, 'alibi:julian', 'r1', 'contradiz')
    expect(fios).toEqual([{ a: 'r1', b: 'alibi:julian', tipo: 'contradiz' }])
    expect(ligar(fios, 'alibi:rose', 'motivo:rose', 'explica')).toBe(fios)
    expect(ligar(fios, 'r1', 'r1', 'explica')).toBe(fios)
  })

  it('solta os fios de um recorte jogado fora', () => {
    const fios = ligar(ligar([], 'r1', 'r2', 'explica'), 'r2', 'alibi:rose', 'confirma')
    expect(semRecorte(fios, 'r2')).toEqual([])
  })

  it('vira ligações da pontuação pelo trecho de cada recorte', () => {
    const fios: Fio[] = [
      { a: 'alibi:julian', b: 'r1', tipo: 'contradiz' },
      { a: 'r2', b: 'alibi:rose', tipo: 'confirma' },
      { a: 'r3', b: 'alibi:thomas', tipo: 'confirma' },
      { a: 'r1', b: 'r2', tipo: 'explica' },
    ]
    const ligacoes = paraPontuacao(fios, recortes)
    expect(ligacoes[0]).toEqual({ de: 't-data-peca', para: 'alibi:julian', tipo: 'contradiz' })
    expect(avaliarDeducoes(solucao, ligacoes)).toEqual({
      encontradas: [true, true, false],
      erradas: 1,
      pontos: 75,
    })
  })
})
