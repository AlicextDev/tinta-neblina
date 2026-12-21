import { useState } from 'react'
import { BONUS_TEMPO_MAX, type Resultado } from '../caso/pontuacao'
import { Pergunta, type Caso, type Solucao } from '../caso/schema'
import type { Recorte } from '../caderno/recortes'
import { PERGUNTAS, comentarioDoInspetor, prontoParaEntregar, type Escolha, type Escolhas } from './entrega'
import { useOpcoes } from '../estado/opcoes'
import { useEnvio } from '../ranking/cliente'
import { Apoiar } from '../sobre/Apoiar'
import { temApoio } from '../sobre/apoio'
import './relatorio.css'

interface Props {
  caso: Caso
  solucao: Solucao
  recortes: Recorte[]
  escolhas: Escolhas
  tentativas: 0 | 1 | 2
  resultado: Resultado | null
  nomeDoc: (id: string) => string
  aoEscolher: (p: Pergunta, e: Escolha) => void
  aoEntregar: () => void
  aoFechar: () => void
  aoRecomecar: () => void
  /** Caso seguinte, liberado quando este é resolvido. */
  proximo?: Caso
  aoProximo?: () => void
}

const AVISO_DEVOLVIDO =
  'O inspetor devolveu o relatório: alguma resposta não fecha. Esta é a última tentativa e vale 25% a menos.'

function Lupinha({ cheia }: { cheia: boolean }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <circle
        cx="20"
        cy="20"
        r="14"
        fill={cheia ? 'rgba(190,215,220,.5)' : 'none'}
        stroke={cheia ? '#b8903e' : '#c9b99a'}
        strokeWidth="5"
      />
      <path d="M30 30l12 12" stroke={cheia ? '#5a3418' : '#c9b99a'} strokeWidth="7" strokeLinecap="round" />
    </svg>
  )
}

/** Negrito com **asteriscos**, o único destaque usado na solução comentada. */
function ComNegrito({ texto }: { texto: string }) {
  return <>{texto.split(/\*\*(.+?)\*\*/g).map((parte, i) => (i % 2 ? <b key={i}>{parte}</b> : parte))}</>
}

const TEXTO_ENVIO = {
  enviando: () => 'Enviando a nota ao ranking…',
  gravada: (p: number) => `Nota de ${p} pontos conferida e enviada ao ranking.`,
  'sem-apelido': () => 'Esta nota não foi ao ranking: escolha um apelido em “Ranking”, no menu.',
  relaxado: () => 'Fora do ranking: o modo relaxado foi usado neste caso.',
  'sem-relogio': () => 'Este caso não tem relógio e fica fora do ranking.',
}

/** Link fixo de apoio na tela de resultado (GDD 5.5), que abre o Pix ali mesmo. */
function ApoioNoResultado() {
  const [aberto, setAberto] = useState(false)
  return (
    <div className="apoio-resultado">
      <button type="button" className="menu-link" aria-expanded={aberto} onClick={() => setAberto(!aberto)}>
        Gostou? Apoie o jogo
      </button>
      {aberto && <Apoiar />}
    </div>
  )
}

/** Uma linha sob o resultado dizendo o que aconteceu com a nota no ranking. */
function NotaNoRanking({ casoId }: { casoId: string }) {
  const { casoId: doEnvio, situacao } = useEnvio()
  if (!situacao || doEnvio !== casoId) return null
  const texto =
    situacao.estado === 'gravada'
      ? TEXTO_ENVIO.gravada(situacao.pontos)
      : situacao.estado === 'fora'
        ? TEXTO_ENVIO[situacao.motivo]()
        : situacao.estado === 'falhou'
          ? `A nota não foi ao ranking: ${situacao.mensagem}`
          : TEXTO_ENVIO[situacao.estado]()
  return (
    <p className={`nota-ranking ${situacao.estado}`} role="status">
      {texto}
    </p>
  )
}

export function Relatorio(props: Props) {
  return (
    <div className="relatorio" role="dialog" aria-modal="true" aria-labelledby="relatorio-titulo">
      <button type="button" className="fechar" aria-label="Fechar" onClick={props.aoFechar}>
        ×
      </button>
      {props.resultado ? <TelaResultado {...props} resultado={props.resultado} /> : <Formulario {...props} />}
    </div>
  )
}

function Formulario(props: Props) {
  const { caso, recortes, escolhas } = props
  const [lista, setLista] = useState<Pergunta | null>(null)
  const pronto = prontoParaEntregar(escolhas, recortes)
  const relacao = (id: string) => caso.suspeitos.find((s) => s.id === id)?.relacao

  return (
    <>
      <h2 id="relatorio-titulo">Relatório ao inspetor</h2>
      <div className="sub2">
        Caso nº {caso.numero} — {caso.titulo} · tentativa {props.tentativas + 1} de 2
      </div>
      {Pergunta.options.map((p) => {
        const e = escolhas[p]
        const prova = recortes.find((r) => r.id === e?.recorte)
        return (
          <div key={p} className="pergunta">
            <h3>{PERGUNTAS[p]}</h3>
            <div className="opcoes" role="group" aria-label={PERGUNTAS[p]}>
              {caso.acusacao[p].map((o) => (
                <button
                  key={o.id}
                  type="button"
                  className="opcao"
                  aria-pressed={e?.opcao === o.id}
                  onClick={() => props.aoEscolher(p, { opcao: o.id })}
                >
                  {o.texto}
                  {p === 'quem' && relacao(o.id) && <small>{relacao(o.id)}</small>}
                </button>
              ))}
            </div>
            <div className="prova">
              <span>Prova:</span>
              <button
                type="button"
                className={`espaco-prova${prova ? ' cheio' : ''}`}
                data-prova={p}
                aria-expanded={lista === p}
                aria-label={
                  prova
                    ? `${prova.texto} ↗ ${props.nomeDoc(prova.doc)}: prova de “${PERGUNTAS[p]}”, clique para trocar`
                    : `Escolher a prova de “${PERGUNTAS[p]}”`
                }
                onClick={() => setLista(lista === p ? null : p)}
              >
                {prova ? (
                  <span>
                    {prova.texto}
                    <small>↗ {props.nomeDoc(prova.doc)}</small>
                  </span>
                ) : (
                  'Escolher a prova'
                )}
              </button>
              {!prova && <small className="como-anexar">ou arraste um recorte do caderno até aqui</small>}
            </div>
            {lista === p && (
              <div
                className="lista-provas"
                role="group"
                aria-label={`Escolher recorte para: ${PERGUNTAS[p]}`}
              >
                {recortes.length ? (
                  recortes.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      className="opcao"
                      aria-pressed={e?.recorte === r.id}
                      onClick={() => {
                        props.aoEscolher(p, { recorte: r.id })
                        setLista(null)
                      }}
                    >
                      {r.texto}
                      <small>↗ {props.nomeDoc(r.doc)}</small>
                    </button>
                  ))
                ) : (
                  <p className="vazio">Ainda não há recortes. Leia os papéis e recorte frases.</p>
                )}
              </div>
            )}
          </div>
        )
      })}
      <p className="quem-assina">
        Assina {useOpcoes.getState().tratamento === 'examinadora' ? 'a examinadora' : 'o examinador'} do
        Gabinete de Exame de Papéis.
      </p>
      <div className="rodape-relatorio">
        <span className="aviso" role="status">
          {props.tentativas === 1 ? AVISO_DEVOLVIDO : ''}
        </span>
        <button type="button" className="assinar" disabled={!pronto} onClick={props.aoEntregar}>
          Assinar e entregar
        </button>
      </div>
    </>
  )
}

function TelaResultado(props: Props & { resultado: Resultado }) {
  const { resultado: r, solucao, caso } = props
  const solucaoComentada = (
    <div>
      <h3>Solução comentada</h3>
      <ol>
        {solucao.explicacao.map((t, i) => (
          <li key={i}>
            <ComNegrito texto={t} />
          </li>
        ))}
        <li>
          <b>Quadro:</b>{' '}
          {solucao.deducoes.map((d) => d.texto.charAt(0).toLowerCase() + d.texto.slice(1)).join('; ')}.
        </li>
      </ol>
    </div>
  )

  if (!r.resolvido)
    return (
      <>
        <h2 id="relatorio-titulo">Caso não resolvido</h2>
        <div className="sub2">As duas tentativas foram usadas.</div>
        <div className="resultado">
          <p className="comentario">“{comentarioDoInspetor(0)}” — O Inspetor</p>
          {solucaoComentada}
        </div>
        <div className="rodape-relatorio">
          <span />
          <button type="button" className="assinar alt" onClick={props.aoRecomecar}>
            Recomeçar o caso
          </button>
        </div>
      </>
    )

  const achadas = r.deducoes.encontradas.filter(Boolean).length
  return (
    <>
      <div className="carimbo-resolvido">RESOLVIDO</div>
      <h2 id="relatorio-titulo">Relatório aceito</h2>
      <div className="sub2">
        Caso nº {caso.numero} — {caso.titulo}
      </div>
      <div className="lupas" role="img" aria-label={`Nota: ${r.lupas} de 5 lupas`}>
        {[1, 2, 3, 4, 5].map((i) => (
          <Lupinha key={i} cheia={i <= r.lupas} />
        ))}
      </div>
      <div className="resultado">
        <div>
          <table>
            <tbody>
              {r.linhas.map((l) => (
                <tr key={l.pergunta}>
                  <td>
                    {PERGUNTAS[l.pergunta].replace('?', '')}{' '}
                    <small>({l.provaCerta ? 'prova certa' : 'prova fraca: metade'})</small>
                  </td>
                  <td>{l.pontos}</td>
                </tr>
              ))}
              <tr>
                <td>
                  Deduções no quadro{' '}
                  <small>
                    ({achadas} de {r.deducoes.encontradas.length}
                    {r.deducoes.erradas > 0 &&
                      `, ${r.deducoes.erradas} ${r.deducoes.erradas > 1 ? 'ligações erradas' : 'ligação errada'}`}
                    )
                  </small>
                </td>
                <td>{r.deducoes.pontos}</td>
              </tr>
              <tr>
                <td>
                  Bônus de tempo {caso.tempoLimiteMin === null && <small>(tutorial sem relógio)</small>}
                </td>
                <td>{r.bonusTempo}</td>
              </tr>
              {r.descontoDicas > 0 && (
                <tr>
                  <td>Dicas usadas</td>
                  <td>−{r.descontoDicas}%</td>
                </tr>
              )}
              {props.tentativas === 2 && (
                <tr>
                  <td>Segunda tentativa</td>
                  <td>−25%</td>
                </tr>
              )}
              <tr className="total">
                <td>Total</td>
                <td data-testid="total">
                  {r.total} / {700 + solucao.deducoes.length * 50 + BONUS_TEMPO_MAX}
                </td>
              </tr>
            </tbody>
          </table>
          <p className="comentario">“{comentarioDoInspetor(r.lupas)}” — O Inspetor</p>
          <h3>Quadro de conexões</h3>
          <ul className="deducoes">
            {solucao.deducoes.map((d, i) => (
              <li key={i}>
                {r.deducoes.encontradas[i] ? '✓' : '✗'} {d.texto}
              </li>
            ))}
          </ul>
        </div>
        {solucaoComentada}
      </div>
      {solucao.gancho && (
        <div className="gancho" role="note" aria-label="Envelope do inspetor">
          <span className="lacre-grou" aria-hidden="true" />
          <p>{solucao.gancho}</p>
        </div>
      )}
      {solucao.ps && (
        <div className="gancho ps" role="note" aria-label="P.S. do inspetor">
          <p>
            <b>P.S.</b> {solucao.ps}
          </p>
        </div>
      )}
      {solucao.recorte && (
        <div className="gancho recorte" role="note" aria-label="Recorte de jornal">
          <p>
            <small>Gazeta do Bairro · coluna do porto</small>
            {solucao.recorte}
          </p>
        </div>
      )}
      <NotaNoRanking casoId={caso.id} />
      {temApoio() && <ApoioNoResultado />}
      <div className="rodape-relatorio">
        <button type="button" className="assinar alt" onClick={props.aoRecomecar}>
          Jogar de novo
        </button>
        {props.proximo && props.aoProximo && (
          <button type="button" className="assinar" onClick={props.aoProximo}>
            Próximo caso: {props.proximo.titulo}
          </button>
        )}
      </div>
    </>
  )
}
