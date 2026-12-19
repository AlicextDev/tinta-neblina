import { useEffect, useState } from 'react'
import { casos } from '../caso/casos'
import { useMesa } from '../estado/mesa'
import { useOpcoes, type Tratamento } from '../estado/opcoes'
import { liberados, useProgresso } from '../estado/progresso'
import { useTela } from '../estado/tela'
import { Opcoes } from '../mesa/Opcoes'
import { Fichario } from '../mesa/Referencia'
import { Ranking } from '../ranking/Ranking'
import { Apoiar } from '../sobre/Apoiar'
import { temApoio } from '../sobre/apoio'
import { Creditos } from '../sobre/Creditos'
import { Privacidade } from '../sobre/Privacidade'
import '../sobre/sobre.css'
import { dataPorExtenso } from './datas'
import './menu.css'

const ordem = casos.map((c) => c.caso.id)

const SAUDACAO: Record<Tratamento, string> = {
  examinador: 'Bem-vindo de volta ao gabinete, examinador.',
  examinadora: 'Bem-vinda de volta ao gabinete, examinadora.',
}

/** Menu inicial (GDD 6): escolha de tratamento, continuar, seleção de casos e opções. */
/** Arquivos da temporada 1 (GDD 9), com os meses de cada um. */
const ARQUIVOS = [
  { numero: 1, titulo: 'Primeiros papéis (março a maio de 1889)' },
  { numero: 2, titulo: 'Tinta invisível (junho a agosto de 1889)' },
].filter((a) => casos.some((c) => c.caso.arquivo === a.numero))

/** Janelas de texto do menu, abertas pelo botão de mesmo nome. */
const JANELAS = {
  ranking: { titulo: 'Ranking', conteudo: () => <Ranking /> },
  apoiar: { titulo: 'Apoiar o jogo', conteudo: () => <Apoiar /> },
  creditos: { titulo: 'Créditos', conteudo: () => <Creditos /> },
  privacidade: { titulo: 'Privacidade', conteudo: () => <Privacidade /> },
}
type JanelaTexto = keyof typeof JANELAS

export function Menu() {
  const tratamento = useOpcoes((o) => o.tratamento)
  const mudar = useOpcoes((o) => o.mudar)
  const resolvidos = useProgresso((s) => s.resolvidos)
  const casoId = useMesa((s) => s.casoId)
  const ir = useTela((s) => s.ir)
  const [janela, setJanela] = useState<null | 'opcoes' | 'fichario' | JanelaTexto>(null)
  const abertos = liberados(ordem, resolvidos)

  // Esc fecha a janela aberta, como na mesa.
  useEffect(() => {
    if (!janela) return
    const aoTeclar = (e: KeyboardEvent) => e.key === 'Escape' && setJanela(null)
    addEventListener('keydown', aoTeclar)
    return () => removeEventListener('keydown', aoTeclar)
  }, [janela])

  // O caso da mesa, se ainda não foi resolvido; senão, o primeiro liberado ainda sem resolver.
  const naMesa = casos.find((c) => c.caso.id === casoId && abertos.has(c.caso.id))
  const atual =
    (naMesa && !resolvidos[naMesa.caso.id] ? naMesa : undefined) ??
    casos.find((c) => abertos.has(c.caso.id) && !resolvidos[c.caso.id]) ??
    naMesa ??
    casos[0]
  // O fichário traz as fichas dos casos já resolvidos, em ordem.
  const fichasAteCaso = casos.find((c) => !resolvidos[c.caso.id])?.caso.numero ?? 99

  const jogar = (id: string) => {
    useMesa.getState().iniciarCaso(id)
    ir('mesa')
  }

  const entrar = (t: Tratamento) => {
    mudar({ tratamento: t })
    jogar(atual.caso.id)
  }

  return (
    <main className="menu">
      <div className="menu-neblina" aria-hidden="true" />
      <header>
        <h1>Tinta &amp; Neblina</h1>
        <p className="lema">Londres, 1889 · Gabinete de Exame de Papéis da Polícia</p>
      </header>

      {tratamento === null ? (
        <section className="menu-cartao" aria-labelledby="quem-titulo">
          <h2 id="quem-titulo">Quem assume o gabinete?</h2>
          <p>O inspetor manda os papéis de cada caso para a sua mesa. Como devemos tratá-lo, ou tratá-la?</p>
          <div className="menu-escolha">
            <button type="button" className="menu-botao" onClick={() => entrar('examinador')}>
              Entrar como examinador
            </button>
            <button type="button" className="menu-botao" onClick={() => entrar('examinadora')}>
              Entrar como examinadora
            </button>
          </div>
          <p className="menu-nota">Dá para trocar depois, aqui no menu.</p>
        </section>
      ) : (
        <>
          <section className="menu-cartao" aria-labelledby="continuar-titulo">
            <h2 id="continuar-titulo">{SAUDACAO[tratamento]}</h2>
            <button
              type="button"
              className="menu-botao principal"
              onClick={() => jogar(atual.caso.id)}
              autoFocus
            >
              Continuar: caso nº {atual.caso.numero}, {atual.caso.titulo}
            </button>
            <div className="menu-linha">
              <button type="button" className="menu-link" onClick={() => setJanela('fichario')}>
                Fichário da delegacia
              </button>
              <button type="button" className="menu-link" onClick={() => setJanela('ranking')}>
                Ranking
              </button>
              <button type="button" className="menu-link" onClick={() => setJanela('opcoes')}>
                Opções
              </button>
              <button
                type="button"
                className="menu-link"
                onClick={() =>
                  mudar({ tratamento: tratamento === 'examinador' ? 'examinadora' : 'examinador' })
                }
              >
                Trocar para {tratamento === 'examinador' ? 'examinadora' : 'examinador'}
              </button>
            </div>
          </section>

          {ARQUIVOS.map((arquivo) => (
            <section
              key={arquivo.numero}
              className="menu-casos"
              aria-labelledby={`casos-titulo-${arquivo.numero}`}
            >
              <h2 id={`casos-titulo-${arquivo.numero}`}>
                Arquivo {arquivo.numero} · {arquivo.titulo}
              </h2>
              <ol>
                {casos
                  .filter(({ caso }) => caso.arquivo === arquivo.numero)
                  .map(({ caso }) => {
                    const feito = resolvidos[caso.id]
                    const aberto = abertos.has(caso.id)
                    return (
                      <li key={caso.id} className={feito ? 'feito' : aberto ? 'aberto' : 'trancado'}>
                        <button type="button" disabled={!aberto} onClick={() => jogar(caso.id)}>
                          <span className="numero">Caso nº {caso.numero}</span>
                          <span className="titulo">{caso.titulo}</span>
                          <span className="data">{dataPorExtenso(caso.data)}</span>
                          <span className="estado">
                            {feito
                              ? `Resolvido · ${feito.lupas} de 5 lupas · ${feito.total} pontos`
                              : aberto
                                ? caso.id === casoId
                                  ? 'Em andamento'
                                  : 'Liberado'
                                : 'Trancado: resolva o caso anterior'}
                          </span>
                        </button>
                      </li>
                    )
                  })}
              </ol>
            </section>
          ))}
          <p className="menu-nota">
            Abrir outro caso recomeça a mesa dele. Os casos resolvidos guardam a melhor nota.
          </p>
        </>
      )}

      {janela && <div className="fundo janela" onPointerDown={() => setJanela(null)} />}
      {janela === 'opcoes' && <Opcoes temRelogio aoFechar={() => setJanela(null)} />}
      {janela === 'fichario' && (
        <div
          className="referencia ref-fichario-da-delegacia"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ref-titulo"
        >
          <button
            type="button"
            className="fechar"
            aria-label="Fechar"
            onClick={() => setJanela(null)}
            autoFocus
          >
            ×
          </button>
          <Fichario numero={fichasAteCaso} />
        </div>
      )}
      {janela && janela in JANELAS && (
        <div
          className={`referencia ref-${janela}`}
          role="dialog"
          aria-modal="true"
          aria-labelledby="janela-titulo"
        >
          <button type="button" className="fechar" aria-label="Fechar" onClick={() => setJanela(null)}>
            ×
          </button>
          <h2 id="janela-titulo">{JANELAS[janela as JanelaTexto].titulo}</h2>
          {JANELAS[janela as JanelaTexto].conteudo()}
        </div>
      )}
      <footer className="menu-rodape">
        {temApoio() && (
          <button type="button" className="menu-link" onClick={() => setJanela('apoiar')}>
            Apoiar o jogo
          </button>
        )}
        <button type="button" className="menu-link" onClick={() => setJanela('creditos')}>
          Créditos
        </button>
        <button type="button" className="menu-link" onClick={() => setJanela('privacidade')}>
          Privacidade
        </button>
      </footer>
    </main>
  )
}
