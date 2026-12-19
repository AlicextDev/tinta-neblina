import { afterEach, describe, expect, it, vi } from 'vitest'
import { armazenamentoAdiado } from './armazenamento'

describe('armazenamento adiado', () => {
  afterEach(() => {
    vi.useRealTimers()
    localStorage.clear()
  })

  it('grava só a última versão, depois de um tempo sem mudança', () => {
    vi.useFakeTimers()
    const gravar = vi.spyOn(Storage.prototype, 'setItem')
    const a = armazenamentoAdiado(localStorage, 500)
    for (let i = 1; i <= 5; i++) a.setItem('chave', `v${i}`)
    expect(gravar).not.toHaveBeenCalled()
    // Lida antes de gravar, a chave já mostra o valor novo.
    expect(a.getItem('chave')).toBe('v5')
    vi.advanceTimersByTime(500)
    expect(gravar).toHaveBeenCalledTimes(1)
    expect(localStorage.getItem('chave')).toBe('v5')
    gravar.mockRestore()
  })

  it('grava na hora quando a página é escondida ou fechada', () => {
    vi.useFakeTimers()
    const a = armazenamentoAdiado(localStorage, 10_000)
    a.setItem('chave', 'agora')
    window.dispatchEvent(new Event('pagehide'))
    expect(localStorage.getItem('chave')).toBe('agora')
  })

  it('apagar tira também o que ainda não foi gravado', () => {
    const a = armazenamentoAdiado(localStorage, 10_000)
    a.setItem('chave', 'x')
    a.removeItem('chave')
    a.gravarJa()
    expect(localStorage.getItem('chave')).toBeNull()
  })
})
