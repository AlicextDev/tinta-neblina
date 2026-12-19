import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Apoiar } from './Apoiar'
import { temApoio } from './apoio'
import { codigoPix } from './pix'

const PIX = { chave: '123e4567-e12b-12d1-a456-426655440000', nome: 'Fulano de Tal', cidade: 'Brasilia' }

describe('apoio ao jogo', () => {
  it('fica escondido enquanto o Pix não estiver configurado', () => {
    expect(temApoio(null)).toBe(false)
    expect(temApoio(PIX)).toBe(true)
  })

  it('mostra o QR code do Pix e copia o código', async () => {
    const escrever = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: escrever }, configurable: true })
    render(<Apoiar pix={PIX} />)
    expect(await screen.findByRole('img', { name: 'QR code do Pix' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Copiar código Pix' }))
    expect(escrever).toHaveBeenCalledWith(codigoPix(PIX))
    expect(await screen.findByText(/Código copiado/)).toBeInTheDocument()
  })
})
