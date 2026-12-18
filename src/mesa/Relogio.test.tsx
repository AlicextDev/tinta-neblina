import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Relogio } from './Relogio'

describe('Relogio', () => {
  it('mostra o que sobra do prazo e diz por extenso', () => {
    render(<Relogio prazo={1_200_000} restante={754_000} />)
    const relogio = screen.getByRole('timer')
    expect(relogio).toHaveAccessibleName('Relógio do caso: 12 minutos e 34 segundos até o prazo')
    expect(relogio).toHaveTextContent('12:34')
    expect(relogio).not.toHaveClass('ultimo-minuto')
  })

  it('fica vermelho no último minuto e avisa quando o prazo acaba', () => {
    const { rerender } = render(<Relogio prazo={1_200_000} restante={42_000} />)
    expect(screen.getByRole('timer')).toHaveClass('ultimo-minuto')
    rerender(<Relogio prazo={1_200_000} restante={0} />)
    expect(screen.getByRole('timer')).toHaveClass('esgotado')
    expect(screen.getByRole('timer')).toHaveAccessibleName('Relógio do caso: prazo esgotado')
    expect(screen.getByRole('timer')).toHaveTextContent('00:00')
  })
})
