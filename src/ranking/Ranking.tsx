import { useEffect, useId, useState, type FormEvent } from 'react'
import { casos } from '../caso/casos'
import { useOpcoes } from '../estado/opcoes'
import { APELIDO_MAX, conferirApelido } from './apelido'
import { buscarRanking } from './cliente'
import type { LinhaRanking } from './servidor'
import './ranking.css'

type Lista = { estado: 'carregando' } | { estado: 'pronta'; linhas: LinhaRanking[] } | { estado: 'fora' }

/** Janela do ranking no menu: apelido, os dez melhores do arquivo e de cada caso. */
export function Ranking() {
  const apelido = useOpcoes((o) => o.apelido)
  const mudar = useOpcoes((o) => o.mudar)
  const [rascunho, setRascunho] = useState(apelido ?? '')
  const [aviso, setAviso] = useState<string | null>(null)
  const [caso, setCaso] = useState<string>('')
  const [lista, setLista] = useState<Lista>({ estado: 'carregando' })
  const idApelido = useId()
  const idAviso = useId()

  useEffect(() => {
    let vivo = true
    buscarRanking(caso || null)
      .then((linhas) => vivo && setLista({ estado: 'pronta', linhas }))
      .catch(() => vivo && setLista({ estado: 'fora' }))
    return () => {
      vivo = false
    }
  }, [caso])

  const guardar = (e: FormEvent) => {
    e.preventDefault()
    const c = conferirApelido(rascunho)
    if (!c.ok) return setAviso(c.motivo)
    mudar({ apelido: c.apelido })
    setRascunho(c.apelido)
    setAviso('Apelido guardado. As próximas notas vão com ele.')
  }

  const casosComRelogio = casos.filter((c) => c.caso.tempoLimiteMin !== null)
  const ranqueado = !useOpcoes((o) => o.relaxado)

  return (
    <div className="ranking-conteudo">
      <form className="ranking-apelido" onSubmit={guardar}>
        <label htmlFor={idApelido}>Apelido no ranking</label>
        <div>
          <input
            id={idApelido}
            value={rascunho}
            maxLength={APELIDO_MAX}
            autoComplete="nickname"
            spellCheck={false}
            aria-describedby={idAviso}
            onChange={(e) => {
              setRascunho(e.target.value)
              setAviso(null)
            }}
          />
          <button type="submit" className="menu-botao">
            Guardar
          </button>
        </div>
        <p id={idAviso} className="menu-nota" role="status">
          {aviso ??
            (apelido
              ? `Suas notas entram no ranking como “${apelido}”.`
              : 'Sem apelido, as notas ficam só neste navegador.')}
        </p>
      </form>
      {!ranqueado && (
        <p className="menu-nota">
          O modo relaxado está ligado nas opções: os casos jogados assim não entram.
        </p>
      )}

      <label className="ranking-escolha">
        Mostrar
        <select value={caso} onChange={(e) => setCaso(e.target.value)}>
          <option value="">Arquivo 1 inteiro (soma das melhores notas)</option>
          {casosComRelogio.map(({ caso: c }) => (
            <option key={c.id} value={c.id}>
              Caso nº {c.numero}, {c.titulo}
            </option>
          ))}
        </select>
      </label>

      {lista.estado === 'carregando' && <p className="menu-nota">Consultando o ranking…</p>}
      {lista.estado === 'fora' && <p className="menu-nota">O ranking está fora do ar. Tente mais tarde.</p>}
      {lista.estado === 'pronta' &&
        (lista.linhas.length === 0 ? (
          <p className="menu-nota">Ninguém entrou neste ranking ainda.</p>
        ) : (
          <table className="ranking-tabela">
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">Apelido</th>
                <th scope="col">Pontos</th>
                <th scope="col">{caso ? 'Lupas' : 'Casos'}</th>
              </tr>
            </thead>
            <tbody>
              {lista.linhas.map((l, i) => (
                <tr key={i} className={l.voce ? 'voce' : undefined}>
                  <td>{i + 1}º</td>
                  <th scope="row">
                    {l.apelido}
                    {l.voce && <span className="voce-marca"> (você)</span>}
                  </th>
                  <td>{l.pontos}</td>
                  <td>{l.detalhe}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ))}
    </div>
  )
}
