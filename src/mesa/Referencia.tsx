import { useState } from 'react'
import type { Caso, Referencia as Ref } from '../caso/schema'
import { MESES, resumoDoMes, semanasDoMes } from '../referencias/almanaque'
import { buscar } from '../referencias/anuario'
import { DISTRITOS, EXEMPLOS, MESES_CARIMBO, REGRAS } from '../referencias/carimbos'
import { MOEDAS, NOTAS_MOEDAS, PRECOS } from '../referencias/moedas'
import { LINHAS } from '../referencias/trens'
import { fichasAte } from '../referencias/fichario'
import { LUGARES, RUAS, lugar, minutosAPe } from '../referencias/mapa'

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

function Mapa() {
  const [de, setDe] = useState('mercado')
  const origem = lugar(de)
  return (
    <>
      <h2 id="ref-titulo">Mapa do bairro</h2>
      <div className="sub2">Londres, 1889 · tempo a pé de 5 em 5 minutos, em passo de quem tem pressa</div>
      <svg className="mapa" viewBox="0 0 620 360" role="img" aria-label="Mapa das ruas do bairro">
        <path className="rio" d="M0 345 C150 320 300 350 620 330 L620 360 L0 360 Z" />
        {RUAS.map(([a, b]) => {
          const p = lugar(a)
          const q = lugar(b)
          return <line key={`${a}-${b}`} className="rua" x1={p.x} y1={p.y} x2={q.x} y2={q.y} />
        })}
        {LUGARES.map((l) => (
          <g key={l.id} className={l.id === de ? 'lugar escolhido' : 'lugar'}>
            <circle cx={l.x} cy={l.y} r={l.id === 'victoria' ? 9 : 6} />
            <text x={l.x} y={l.y - 12} textAnchor="middle">
              {l.nome}
            </text>
          </g>
        ))}
      </svg>
      <label className="busca">
        Tempo a pé saindo de
        <select value={de} onChange={(e) => setDe(e.target.value)}>
          {LUGARES.map((l) => (
            <option key={l.id} value={l.id}>
              {l.nome}
            </option>
          ))}
        </select>
      </label>
      <table className="tempos">
        <caption>De {origem.nome}, a pé</caption>
        <tbody>
          {LUGARES.filter((l) => l.id !== de).map((l) => (
            <tr key={l.id}>
              <th scope="row">{l.nome}</th>
              <td>{minutosAPe(de, l.id)} min</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}

export function Fichario({ numero }: { numero: number }) {
  const { fichas, crane, depoisDeCrewe } = fichasAte(numero)
  return (
    <>
      <h2 id="ref-titulo">Fichário da delegacia</h2>
      <div className="sub2">Gabinete de Exame de Papéis · fichas dos casos já fechados</div>
      {fichas.length === 0 && <p>Ainda não há fichas: nenhum caso foi fechado.</p>}
      <div className="fichas">
        {fichas.map((f) => (
          <section key={f.nome} className="ficha-policia">
            <h3>{f.nome}</h3>
            <div className="situacao">
              Caso nº {f.caso} · {f.situacao}
            </div>
            <ul>
              {f.notas.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </section>
        ))}
        {crane.length > 0 && (
          <section className="ficha-policia crane">
            {depoisDeCrewe ? (
              <>
                <h3>O grou: quem cobra depois de Crewe?</h3>
                <div className="situacao">
                  “H. Crane” era Hollis Crewe, preso em maio. O lacre do grou continua aparecendo.
                </div>
              </>
            ) : (
              <>
                <h3>Crane, H. — paradeiro desconhecido</h3>
                <div className="situacao">
                  “Empréstimos.” Não consta no anuário. Lacre de cera com um grou.
                </div>
              </>
            )}
            <ul>
              {crane.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  )
}

/** Tabela de tintas (GDD 9.2): como cada tinta e cada cola aparecem à luz do dia e sob a lâmpada. */
const TINTAS: Array<{ nome: string; uso: string; dia: string; lampada: string; amostra: string }> = [
  {
    nome: 'Tinta ferrogálica',
    uso: 'a tinta preta comum, de escrever e de assinar',
    dia: 'preta, puxando para o castanho com o tempo',
    lampada: 'fica escura; não brilha',
    amostra: 'ferrogalica',
  },
  {
    nome: 'Anilina violeta',
    uso: 'tinta de ateliê, de copiar e de carimbo',
    dia: 'violeta; em traço fino, quase preta',
    lampada: 'brilha em violeta forte',
    amostra: 'anilina',
  },
  {
    nome: 'Leite ou suco de limão',
    uso: 'a tinta invisível dos bilhetes escondidos',
    dia: 'não aparece',
    lampada: 'aparece em azul pálido',
    amostra: 'uv',
  },
  {
    nome: 'Escrita raspada',
    uso: 'letras tiradas com lâmina para escrever outra coisa por cima',
    dia: 'some; o papel fica fosco e áspero',
    lampada: 'o traço antigo volta em lilás fraco',
    amostra: 'raspado',
  },
  {
    nome: 'Escrita lavada',
    uso: 'texto tirado com água e sabão para escrever outro no mesmo papel',
    dia: 'some; o papel fica um pouco ondulado',
    lampada: 'as linhas antigas voltam em amarelo-esverdeado',
    amostra: 'lavado',
  },
  {
    nome: 'Cola fresca',
    uso: 'goma de envelope aplicada há poucos dias',
    dia: 'transparente',
    lampada: 'brilha bem mais que a cola velha',
    amostra: 'cola-fresca',
  },
  {
    nome: 'Cola velha',
    uso: 'goma de fábrica ou de meses atrás',
    dia: 'amarelada',
    lampada: 'brilho fraco, opaco',
    amostra: 'cola-velha',
  },
]

function TabelaDeTintas() {
  return (
    <>
      <h2 id="ref-titulo">Tabela de tintas</h2>
      <div className="sub2">Laboratório da Polícia · para uso com a lâmpada de exame</div>
      <table className="tintas">
        <thead>
          <tr>
            <th scope="col">Tinta ou cola</th>
            <th scope="col">À luz do dia</th>
            <th scope="col">Sob a lâmpada</th>
          </tr>
        </thead>
        <tbody>
          {TINTAS.map((t) => (
            <tr key={t.nome}>
              <th scope="row">
                {t.nome}
                <small>{t.uso}</small>
              </th>
              <td>
                <span className={`amostra dia ${t.amostra}`} aria-hidden="true">
                  Abc
                </span>
                {t.dia}
              </td>
              <td>
                <span className={`amostra noite ${t.amostra}`} aria-hidden="true">
                  Abc
                </span>
                {t.lampada}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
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
    case 'mapa-do-bairro':
      return <Mapa />
    case 'fichario-da-delegacia':
      return <Fichario numero={caso.numero} />
    case 'tabela-de-tintas':
      return <TabelaDeTintas />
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
