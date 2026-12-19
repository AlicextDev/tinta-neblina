import type { StateStorage } from 'zustand/middleware'

/**
 * Armazenamento que adia a gravação: o estado da mesa muda a cada segundo (o
 * relógio) e a cada gesto, e gravar o JSON inteiro em cada mudança custa à
 * toa. Aqui a última versão de cada chave vai para o localStorage depois de
 * `esperaMs` sem mudança, ou na hora em que a página é escondida ou fechada.
 */
export function armazenamentoAdiado(
  destino: Storage,
  esperaMs = 800,
): StateStorage & { gravarJa: () => void } {
  const pendentes = new Map<string, string>()
  let relogio: ReturnType<typeof setTimeout> | null = null

  const gravarJa = () => {
    if (relogio) clearTimeout(relogio)
    relogio = null
    for (const [chave, valor] of pendentes) {
      try {
        destino.setItem(chave, valor)
      } catch {
        // Armazenamento cheio ou bloqueado (navegação privada): o jogo segue sem salvar.
      }
    }
    pendentes.clear()
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', gravarJa)
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') gravarJa()
    })
  }

  return {
    // Uma leitura logo depois de uma mudança vê o valor novo, mesmo antes de gravar.
    getItem: (chave) => pendentes.get(chave) ?? destino.getItem(chave),
    setItem: (chave, valor) => {
      pendentes.set(chave, valor)
      if (relogio) clearTimeout(relogio)
      relogio = setTimeout(gravarJa, esperaMs)
    },
    removeItem: (chave) => {
      pendentes.delete(chave)
      destino.removeItem(chave)
    },
    gravarJa,
  }
}
