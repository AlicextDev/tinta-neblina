import { useState } from 'react'
import type { Caso } from '../caso/schema'
import { ENVELOPES, rotuloCusto, type NivelDica } from '../caso/dicas'
import { NOME_REFERENCIA, restantes, type Gaveta } from './gavetas'

interface Props {
  caso: Caso
  gavetas: Gaveta[]
  pastaAberta: boolean
  naMesa: (docId: string) => boolean
  dicasAbertas: NivelDica[]
  lupa: boolean
  /** Escaninhos que brilham por causa de uma dica (documento ainda guardado). */
  brilham: Set<number>
  /** Escaninho que balança (lâmpada trancada, pasta fechada). */
  aoUsar: (i: number) => void
  balanca: number | null
}

function ficha(g: Gaveta, props: Props): { titulo: string; texto: string; aviso?: string } {
  switch (g.tipo) {
    case 'documento':
      return restantes(g, props.naMesa).length === 0
        ? { titulo: 'Escaninho vazio', texto: 'Este documento já está na mesa.' }
        : { titulo: 'Documento do caso', texto: 'Ainda não examinado. Clique para levá-lo à mesa.' }
    case 'referencia':
      return { titulo: NOME_REFERENCIA[g.ref].nome, texto: NOME_REFERENCIA[g.ref].ficha }
    case 'dica': {
      const e = ENVELOPES[g.nivel]
      const aberta = props.dicasAbertas.includes(g.nivel)
      return {
        titulo: `Dica ${g.nivel} · ${e.nome}`,
        texto: e.descricao,
        aviso: aberta
          ? 'Já usada.'
          : props.caso.dicasGratis
            ? 'No tutorial, quebrar o lacre não custa nada.'
            : `Quebrar o lacre custa ${rotuloCusto(g.nivel, false).slice(1)} do relatório.`,
      }
    }
    case 'lupa':
      return { titulo: 'Lupa', texto: 'Clique para pegar ou guardar. Também funciona segurando Shift.' }
    case 'lampada':
      return { titulo: 'Lâmpada de exame', texto: 'Revela tinta invisível. Chega no Arquivo 2.' }
    default:
      return { titulo: '', texto: '' }
  }
}

function rotulo(g: Gaveta, props: Props): string {
  switch (g.tipo) {
    case 'documento': {
      const [proximo] = restantes(g, props.naMesa)
      if (!proximo) return `${g.docs.map((d) => d.nome).join(' e ')}: já está na mesa`
      return `${proximo.nome}: levar à mesa`
    }
    case 'referencia':
      return `${NOME_REFERENCIA[g.ref].nome}: consultar`
    case 'dica': {
      const e = ENVELOPES[g.nivel]
      return props.dicasAbertas.includes(g.nivel)
        ? `Dica ${g.nivel}, ${e.nome}, usada`
        : `Dica ${g.nivel}, ${e.nome}, ${rotuloCusto(g.nivel, props.caso.dicasGratis)}`
    }
    case 'lupa':
      return props.lupa ? 'Guardar a lupa' : 'Pegar a lupa'
    case 'lampada':
      return 'Lâmpada de exame, trancada até o Arquivo 2'
    default:
      return ''
  }
}

function Conteudo({ g, props }: { g: Gaveta; props: Props }) {
  switch (g.tipo) {
    case 'documento': {
      const sobra = restantes(g, props.naMesa)
      const numeros = sobra.map((d) => props.caso.documentos.indexOf(d) + 1)
      const etiqueta =
        numeros.length === 0
          ? 'Examinado'
          : numeros.length === 1
            ? `Documento ${numeros[0]}`
            : `Documentos ${numeros.slice(0, -1).join(', ')} e ${numeros.at(-1)}`
      return (
        <>
          {sobra.length > 1 && <span className="envelope de-baixo" />}
          {sobra.length > 0 && <span className="envelope" />}
          <span className="etiqueta">{etiqueta}</span>
        </>
      )
    }
    case 'referencia':
      return (
        <>
          {g.ref === 'almanaque-1889' ? (
            <span className="livro">Almanaque 1889</span>
          ) : (
            <span className="tabela-trens" />
          )}
          <span className="etiqueta">{g.ref === 'almanaque-1889' ? 'Referência' : 'Horário de trens'}</span>
        </>
      )
    case 'dica': {
      const aberta = props.dicasAbertas.includes(g.nivel)
      const e = ENVELOPES[g.nivel]
      return (
        <>
          <span className={`envelope-dica${aberta ? ' aberto' : ''}`}>
            <span className="lacre">{g.nivel}</span>
          </span>
          <span className={`etiqueta${aberta ? ' apagada' : ''}`}>
            {aberta ? `${e.nome} · usada` : `${e.nome} · ${rotuloCusto(g.nivel, props.caso.dicasGratis)}`}
          </span>
        </>
      )
    }
    case 'lupa':
      return (
        <>
          <span className={`lupa-guardada${props.lupa ? ' em-uso' : ''}`} />
          <span className="etiqueta">{props.lupa ? 'Lupa · em uso' : 'Lupa'}</span>
        </>
      )
    case 'lampada':
      return (
        <>
          <span className="cadeado" />
          <span className="etiqueta trancada">Lâmpada · Arquivo 2</span>
        </>
      )
    case 'decoracao':
      return <span className={`enfeite ${g.enfeite}`} />
  }
}

export function Escrivaninha(props: Props) {
  const { gavetas, brilham, balanca, aoUsar } = props
  const [focado, setFocado] = useState<number | null>(null)
  const dica = focado === null ? null : ficha(gavetas[focado], props)

  return (
    <div className="escrivaninha" aria-label="Escrivaninha com escaninhos">
      <div className="topo" />
      <div className="grade">
        {gavetas.map((g, i) => {
          if (g.tipo === 'decoracao')
            return (
              <div key={i} className="escaninho decoracao" aria-hidden="true">
                <Conteudo g={g} props={props} />
              </div>
            )
          const vazio = g.tipo === 'documento' && restantes(g, props.naMesa).length === 0
          const classes = [
            'escaninho',
            vazio && 'vazio',
            g.tipo === 'lampada' && 'trancado',
            brilham.has(i) && 'brilha',
            balanca === i && 'balanca',
          ]
          return (
            <button
              key={i}
              type="button"
              data-gaveta={g.tipo === 'dica' ? `dica-${g.nivel}` : g.tipo}
              className={classes.filter(Boolean).join(' ')}
              onClick={() => aoUsar(i)}
              onPointerEnter={() => setFocado(i)}
              onPointerLeave={() => setFocado(null)}
              onFocus={() => setFocado(i)}
              onBlur={() => setFocado(null)}
              aria-label={rotulo(g, props)}
            >
              <Conteudo g={g} props={props} />
            </button>
          )
        })}
      </div>
      {dica && focado !== null && (
        <div
          className="ficha"
          role="tooltip"
          style={{ left: Math.max(-192, Math.min(832, ((focado % 6) + 0.5) * (880 / 6) - 120)) }}
        >
          <b>{dica.titulo}</b>
          {dica.texto}
          {dica.aviso && <em>{dica.aviso}</em>}
        </div>
      )}
    </div>
  )
}
