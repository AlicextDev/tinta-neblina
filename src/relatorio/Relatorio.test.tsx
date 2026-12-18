import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { casoPorId } from '../caso/casos'
import { pontuar } from '../caso/pontuacao'
import type { Recorte } from '../caderno/recortes'
import { Relatorio } from './Relatorio'
import { montarEntrega, type Escolhas } from './entrega'

const { caso, solucao } = casoPorId('a1-c1-confeitaria-ashby')!
const recortes: Recorte[] = [
  { id: 'r1', texto: 'J. Ashby', doc: 'doc-taverna', trecho: 't-assinatura-taverna' },
]

function montar(escolhas: Escolhas, extra: Partial<Parameters<typeof Relatorio>[0]> = {}) {
  const props = {
    caso,
    solucao,
    recortes,
    escolhas,
    tentativas: 0 as const,
    resultado: null,
    nomeDoc: () => 'Conta da taverna',
    aoEscolher: vi.fn(),
    aoEntregar: vi.fn(),
    aoFechar: vi.fn(),
    aoRecomecar: vi.fn(),
    ...extra,
  }
  render(<Relatorio {...props} />)
  return props
}

describe('<Relatorio>', () => {
  it('só libera a assinatura com as três respostas e as três provas', () => {
    montar({ quem: { opcao: 'julian', recorte: 'r1' } })
    expect(screen.getByRole('button', { name: 'Assinar e entregar' })).toBeDisabled()
  })

  it('escolhe a opção e o recorte de prova', () => {
    const props = montar({})
    fireEvent.click(screen.getByRole('button', { name: /Julian Ashby/ }))
    expect(props.aoEscolher).toHaveBeenCalledWith('quem', { opcao: 'julian' })
    fireEvent.click(screen.getByRole('button', { name: 'Escolher a prova de “Quem cometeu o crime?”' }))
    fireEvent.click(screen.getByRole('button', { name: /J\. Ashby/ }))
    expect(props.aoEscolher).toHaveBeenCalledWith('quem', { recorte: 'r1' })
  })

  it('mostra as lupas e a solução comentada depois da entrega', () => {
    const escolhas: Escolhas = {
      quem: { opcao: 'julian', recorte: 'r1' },
      como: { opcao: 'chave', recorte: 'r1' },
      porque: { opcao: 'divida', recorte: 'r1' },
    }
    const resultado = pontuar(solucao, montarEntrega(caso, { escolhas, recortes, fios: [], dicas: [] }, 1))
    montar(escolhas, { resultado, tentativas: 1 })
    expect(screen.getByRole('heading', { name: 'Relatório aceito' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: `Nota: ${resultado.lupas} de 5 lupas` })).toBeInTheDocument()
    expect(screen.getByText('O álibi de Julian é falso:')).toBeInTheDocument()
  })
})
