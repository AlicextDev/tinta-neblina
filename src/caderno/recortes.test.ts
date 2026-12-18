import { describe, expect, it } from 'vitest'
import { recortar, trechoNaSelecao, type Recorte } from './recortes'

const base: Recorte[] = [{ id: 'r1', texto: '19h05', doc: 'doc-ponto', trecho: 't-saida-rose' }]

describe('recortar', () => {
  it('cria um recorte novo com o próximo número e o texto limpo', () => {
    const r = recortar(base, 1, {
      texto: '  as £30 vencem\n na segunda-feira ',
      doc: 'doc-cobranca',
      trecho: 't-divida',
    })
    expect(r).toEqual({
      tipo: 'novo',
      recorte: { id: 'r2', texto: 'as £30 vencem na segunda-feira', doc: 'doc-cobranca', trecho: 't-divida' },
    })
  })

  it('recusa seleções longas demais ou vazias', () => {
    expect(recortar([], 0, { texto: 'x'.repeat(141), doc: 'd', trecho: null }).tipo).toBe('longo')
    expect(recortar([], 0, { texto: ' a ', doc: 'd', trecho: null }).tipo).toBe('curto')
  })

  it('não recorta duas vezes o mesmo trecho', () => {
    expect(recortar(base, 1, { texto: '19h05', doc: 'doc-ponto', trecho: 't-saida-rose' })).toEqual({
      tipo: 'repetido',
      id: 'r1',
    })
    expect(recortar(base, 1, { texto: 'Rose Hale 19h05', doc: 'doc-ponto', trecho: 't-saida-rose' })).toEqual(
      {
        tipo: 'repetido',
        id: 'r1',
      },
    )
    expect(recortar(base, 1, { texto: '19h05', doc: 'doc-outro', trecho: null }).tipo).toBe('novo')
  })
})

describe('trechoNaSelecao', () => {
  it('acha o trecho marcado que a seleção alcança', () => {
    const div = document.createElement('div')
    div.innerHTML = '<p>Saiu às <span data-t="t-saida">19h05</span> da loja.</p>'
    document.body.append(div)
    const range = document.createRange()
    range.setStart(div.querySelector('p')!.firstChild!, 5)
    range.setEnd(div.querySelector('span')!.firstChild!, 2)
    expect(trechoNaSelecao(range, div)).toBe('t-saida')
    range.setStart(div.querySelector('p')!.firstChild!, 0)
    range.setEnd(div.querySelector('p')!.firstChild!, 4)
    expect(trechoNaSelecao(range, div)).toBeNull()
    div.remove()
  })
})
