import { useState } from 'react'
import type { Caso } from '../caso/schema'
import { MESES, resumoDoMes, semanasDoMes } from '../referencias/almanaque'
import { LINHAS } from '../referencias/trens'

type Ref = Caso['referencias'][number]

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

export function Referencia({ qual, caso, aoFechar }: { qual: Ref; caso: Caso; aoFechar: () => void }) {
  const ano = Number(caso.data.slice(0, 4))
  const mes = Number(caso.data.slice(5, 7))
  return (
    <div className="referencia" role="dialog" aria-modal="true" aria-labelledby="ref-titulo">
      <button type="button" className="fechar" aria-label="Fechar" onClick={aoFechar} autoFocus>
        ×
      </button>
      {qual === 'almanaque-1889' ? <Almanaque ano={ano} mesInicial={mes} /> : <Trens />}
    </div>
  )
}
