import { Component, type ErrorInfo, type ReactNode } from 'react'
import { useMesa } from './estado/mesa'

interface Estado {
  erro: boolean
}

/**
 * Se algo quebrar durante o jogo, mostra um aviso no lugar da tela em branco.
 * O progresso fica salvo no navegador; só a mesa do caso aberto pode ser
 * descartada, caso o erro venha dela.
 */
export class ErroGeral extends Component<{ children: ReactNode }, Estado> {
  state: Estado = { erro: false }

  static getDerivedStateFromError(): Estado {
    return { erro: true }
  }

  componentDidCatch(erro: unknown, info: ErrorInfo) {
    console.error('Tinta & Neblina: erro inesperado', erro, info.componentStack)
  }

  render() {
    if (!this.state.erro) return this.props.children
    return (
      <main className="erro-geral">
        <section role="alert" aria-labelledby="erro-titulo">
          <h1 id="erro-titulo">A tinta borrou.</h1>
          <p>
            Algo deu errado no gabinete. Seus casos resolvidos e suas opções continuam salvos neste navegador.
          </p>
          <div className="botoes">
            <button type="button" onClick={() => location.assign('/')}>
              Voltar ao menu
            </button>
            <button
              type="button"
              onClick={() => {
                // A mesa do caso aberto é o estado que mais muda; os casos resolvidos ficam.
                // clearStorage apaga também o que a gravação adiada ainda não escreveu.
                useMesa.persist.clearStorage()
                localStorage.removeItem('tinta-neblina:mesa')
                location.assign('/')
              }}
            >
              Recomeçar o caso aberto
            </button>
          </div>
        </section>
      </main>
    )
  }
}
