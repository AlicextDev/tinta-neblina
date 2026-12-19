import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Apoiar } from './Apoiar'
import { APOIO, temApoio } from './apoio'
import { codigoPix } from './pix'

const PIX = { chave: '123e4567-e12b-12d1-a456-426655440000', nome: 'Fulano de Tal', cidade: 'Brasilia' }

describe('apoio ao jogo', () => {
  it('fica escondido enquanto não houver Pix nem Ko-fi configurados', () => {
    expect(temApoio({ pix: null, kofi: null })).toBe(false)
    expect(temApoio({ pix: PIX, kofi: null })).toBe(true)
    // No repositório os dados reais ainda não entraram.
    expect(temApoio(APOIO)).toBe(APOIO.pix !== null || APOIO.kofi !== null)
  })

  it('mostra o QR code do Pix e copia o código', async () => {
    const escrever = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: escrever }, configurable: true })
    render(<Apoiar apoio={{ pix: PIX, kofi: null }} />)
    expect(await screen.findByRole('img', { name: 'QR code do Pix' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Copiar código Pix' }))
    expect(escrever).toHaveBeenCalledWith(codigoPix(PIX))
    expect(await screen.findByText(/Código copiado/)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Ko-fi/ })).toBeNull()
  })

  it('mostra só o Ko-fi quando não há Pix', () => {
    render(<Apoiar apoio={{ pix: null, kofi: 'https://ko-fi.com/exemplo' }} />)
    expect(screen.getByRole('link', { name: 'Abrir a página no Ko-fi' })).toHaveAttribute(
      'href',
      'https://ko-fi.com/exemplo',
    )
    expect(screen.queryByRole('button', { name: 'Copiar código Pix' })).toBeNull()
  })
})
