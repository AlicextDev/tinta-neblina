import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ErroGeral } from './ErroGeral'

function Quebra(): never {
  throw new Error('quebrou')
}

describe('ErroGeral', () => {
  afterEach(() => vi.restoreAllMocks())

  it('mostra o aviso no lugar da tela em branco e volta ao menu', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const ir = vi.fn()
    vi.stubGlobal('location', { ...location, assign: ir })
    render(
      <ErroGeral>
        <Quebra />
      </ErroGeral>,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('A tinta borrou.')
    fireEvent.click(screen.getByRole('button', { name: 'Voltar ao menu' }))
    expect(ir).toHaveBeenCalledWith('/')
    vi.unstubAllGlobals()
  })

  it('recomeçar o caso apaga só a mesa salva', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.stubGlobal('location', { ...location, assign: vi.fn() })
    localStorage.setItem('tinta-neblina:mesa', '{}')
    localStorage.setItem('tinta-neblina:progresso', '{}')
    render(
      <ErroGeral>
        <Quebra />
      </ErroGeral>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Recomeçar o caso aberto' }))
    expect(localStorage.getItem('tinta-neblina:mesa')).toBeNull()
    expect(localStorage.getItem('tinta-neblina:progresso')).toBe('{}')
    vi.unstubAllGlobals()
  })

  it('sem erro, mostra o jogo', () => {
    render(
      <ErroGeral>
        <p>mesa</p>
      </ErroGeral>,
    )
    expect(screen.getByText('mesa')).toBeInTheDocument()
  })
})
