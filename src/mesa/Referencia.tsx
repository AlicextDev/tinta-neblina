import { useState } from 'react'
import type { Caso, Referencia as Ref } from '../caso/schema'
import { MESES, resumoDoMes, semanasDoMes } from '../referencias/almanaque'
import { buscar } from '../referencias/anuario'
import { DISTRITOS, EXEMPLOS, MESES_CARIMBO, REGRAS } from '../referencias/carimbos'
import { MOEDAS, NOTAS_MOEDAS, PRECOS } from '../referencias/moedas'
import { LINHAS } from '../referencias/trens'

const CABECALHO = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

function Almanaque({ mesInicial, ano }: { mesInicial: number; ano: number }) {
  const [mes, setMes] = useState(mesInicial)
  const resumo = resumoDoMes(ano, mes)
  const feriados = new Map(resumo.feriados.map((f) => [f.dia, f.nome]))
  return (
    <>
      <h2 id="ref-titulo">Almanaque de {ano}</h2>
      <div className="mes">
        <button type="button" onClick={() => setMes(mes - 1)} disabled={mes === 1} aria-label="Mês anterior">
          ‹
        </button>
        <span className="sub2" aria-live="polite">
          {MESES[mes - 1][0].toUpperCase() + MESES[mes - 1].slice(1)}
        </span>
        <button type="button" onClick={() => setMes(mes + 1)} disabled={mes === 12} aria-label="Mês seguinte">
          ›
        </button>
      </div>
      <table className="calendario">
        <thead>
          <tr>
            {CABECALHO.map((d) => (
              <th key={d}>{d}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {semanasDoMes(ano, mes).map((semana, i) => (
            <tr key={i}>
              {semana.map((d, k) => (
                <td
                  key={k}
                  className={d && feriados.has(d) ? 'feriado' : undefined}
                  title={d ? feriados.get(d) : undefined}
                >
                  {d ?? ''}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="rodape">
        {resumo.porDoSol} {resumo.lua}
        {resumo.feriados.length > 0 && (
          <> Feriados: {resumo.feriados.map((f) => `${f.dia}, ${f.nome}`).join('; ')}.</>
        )}
      </div>
    </>
  )
}

function Trens() {
  return (
    <>
      <h2 id="ref-titulo">Horário de trens</h2>
      {LINHAS.map((l) => (
        <section key={l.titulo}>
          <div className="sub2">{l.titulo} · 1889</div>
          <table className="trens">
            <thead>
              <tr>
                <th>Partida</th>
                <th>Chegada</th>
                <th>Dias</th>
              </tr>
            </thead>
            <tbody>
              {l.partidas.map((p, i) => (
                <tr key={i}>
                  <td>
                    {p.sai} {p.saiAs}
                  </td>
                  <td>
                    {p.chega} {p.chegaAs}
                  </td>
                  <td>{p.dias}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="rodape">{l.nota}</div>
        </section>
      ))}
    </>
  )
}

function Moedas() {
  return (
    <>
      <h2 id="ref-titulo">Tabela de moedas</h2>
      <div className="sub2">Moedas do reino em circulação · 1889</div>
      <table className="moedas-tabela">
        <thead>
          <tr>
            <th>Moeda</th>
            <th>Valor</th>
            <th>Metal</th>
            <th>Cunhada nos anos</th>
          </tr>
        </thead>
        <tbody>
          {MOEDAS.map((m) => (
            <tr key={m.nome}>
              <td>{m.nome}</td>
              <td>{m.valor}</td>
              <td>{m.metal}</td>
              <td>{m.anos}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {NOTAS_MOEDAS.map((n) => (
        <p key={n} className="rodape">
          {n}
        </p>
      ))}
      <h3>Quanto custa</h3>
      <ul className="precos">
        {PRECOS.map(([o, v]) => (
          <li key={o}>
            <span>{o}</span>
            <span>{v}</span>
          </li>
        ))}
      </ul>
    </>
  )
}

function Carimbos() {
  return (
    <>
      <h2 id="ref-titulo">Guia de carimbos postais</h2>
      <div className="sub2">Para ler um envelope · Correio Geral, 1889</div>
      <div className="carimbos" aria-label="Exemplos de carimbo" role="list">
        {EXEMPLOS.map((c) => (
          <div
            key={c.cidade}
            className="carimbo"
            role="listitem"
            aria-label={`${c.cidade}, ${c.data}, ${c.rodape}`}
          >
            <span className="cidade">{c.cidade}</span>
            <span className="data">{c.data}</span>
            <span className="hora">{c.rodape}</span>
          </div>
        ))}
      </div>
      <ul className="regras">
        {REGRAS.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
      <div className="colunas">
        <section>
          <h3>Distritos de Londres</h3>
          <dl>
            {DISTRITOS.map(([s, d]) => (
              <div key={s}>
                <dt>{s}</dt>
                <dd>{d}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section>
          <h3>Meses</h3>
          <dl className="meses">
            {MESES_CARIMBO.map(([s, d]) => (
              <div key={s}>
                <dt>{s}</dt>
                <dd>{d}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </>
  )
}

function Anuario() {
  const [busca, setBusca] = useState('')
  const ruas = buscar(busca)
  return (
    <>
      <h2 id="ref-titulo">Anuário de endereços</h2>
      <div className="sub2">Londres, 1889 · ruas do bairro, por ordem de rua</div>
      <label className="busca">
        Procurar nome, rua ou ofício
        <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} />
      </label>
      <div className="anuario" aria-live="polite">
        {ruas.length === 0 && <p>Ninguém com esse nome no bairro.</p>}
        {ruas.map((r) => (
          <section key={r.rua}>
            <h3>{r.rua}</h3>
            <ul>
              {r.moradores.map((m) => (
                <li key={m.numero}>
                  <span className="numero">{m.numero}</span>
                  <span>
                    <b>{m.nome}</b>, {m.ocupacao}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  )
}

function conteudo(qual: Ref, caso: Caso) {
  const ano = Number(caso.data.slice(0, 4))
  const mes = Number(caso.data.slice(5, 7))
  switch (qual) {
    case 'almanaque-1889':
      return <Almanaque ano={ano} mesInicial={mes} />
    case 'horario-de-trens':
      return <Trens />
    case 'tabela-de-moedas':
      return <Moedas />
    case 'guia-de-carimbos':
      return <Carimbos />
    case 'anuario-de-enderecos':
      return <Anuario />
  }
}

export function Referencia({ qual, caso, aoFechar }: { qual: Ref; caso: Caso; aoFechar: () => void }) {
  return (
    <div className={`referencia ref-${qual}`} role="dialog" aria-modal="true" aria-labelledby="ref-titulo">
      <button type="button" className="fechar" aria-label="Fechar" onClick={aoFechar} autoFocus>
        ×
      </button>
      {conteudo(qual, caso)}
    </div>
  )
}
