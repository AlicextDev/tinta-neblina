import { useState } from 'react'
import type { Caso, Referencia } from '../caso/schema'
import { ENVELOPES, rotuloCusto, type NivelDica } from '../caso/dicas'
import { NOME_REFERENCIA, restantes, type Gaveta } from './gavetas'

/** Desenho de cada objeto de referência dentro do escaninho. */
function ObjetoDeReferencia({ ref_ }: { ref_: Referencia }) {
  switch (ref_) {
    case 'almanaque-1889':
      return <span className="livro" data-texto="Almanaque 1889" />
    case 'horario-de-trens':
      return <span className="tabela-trens" />
    case 'tabela-de-moedas':
      return (
        <span className="moedas">
          <span className="moeda prata grande" />
          <span className="moeda ouro" />
          <span className="moeda bronze" />
        </span>
      )
    case 'guia-de-carimbos':
      return <span className="livro guia" data-texto="Carimbos" />
    case 'anuario-de-enderecos':
      return <span className="livro anuario" data-texto="Anuário 1889" />
    case 'mapa-do-bairro':
      return <span className="mapa-dobrado" />
    case 'fichario-da-delegacia':
      return (
        <span className="fichario">
          <span className="ficha-pontinha" />
          <span className="ficha-pontinha" />
          <span className="ficha-pontinha" />
        </span>
      )
    case 'tabela-de-tintas':
      return (
        <span className="vidros">
          <span className="vidro preto" />
          <span className="vidro violeta" />
          <span className="vidro claro" />
        </span>
      )
  }
}

interface Props {
  caso: Caso
  gavetas: Gaveta[]
  pastaAberta: boolean
  naMesa: (docId: string) => boolean
  dicasAbertas: NivelDica[]
  lupa: boolean
  /** Lâmpada de exame acesa; só existe nos casos que a têm em `ferramentas`. */
  lampada: boolean
  /** Escaninhos que brilham por causa de uma dica (documento ainda guardado). */
  brilham: Set<number>
  /** Escaninho que balança (lâmpada trancada, pasta fechada). */
  aoUsar: (i: number) => void
  balanca: number | null
}

const liberada = (props: Props) => props.caso.ferramentas.includes('lampada')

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
      return liberada(props)
        ? {
            titulo: 'Lâmpada de exame',
            texto: 'Clique para acender ou apagar. Também funciona com a tecla L.',
            aviso: 'Mostra o que foi raspado, lavado ou escrito com tinta invisível.',
          }
        : { titulo: 'Lâmpada de exame', texto: 'Revela tinta invisível. Chega no Arquivo 2.' }
    default:
      return { titulo: '', texto: '' }
  }
}

function etiquetaDocumentos(g: Extract<Gaveta, { tipo: 'documento' }>, props: Props): string {
  const numeros = restantes(g, props.naMesa).map((d) => props.caso.documentos.indexOf(d) + 1)
  if (numeros.length === 0) return 'Examinado'
  if (numeros.length === 1) return `Documento ${numeros[0]}`
  return `Documentos ${numeros.slice(0, -1).join(', ')} e ${numeros.at(-1)}`
}

/**
 * Nome lido pelo leitor de tela. Começa pelo texto da plaquinha, para quem
 * usa comando de voz poder dizer o que vê (WCAG 2.5.3).
 */
function rotulo(g: Gaveta, props: Props): string {
  switch (g.tipo) {
    case 'documento': {
      const [proximo] = restantes(g, props.naMesa)
      const placa = etiquetaDocumentos(g, props)
      if (!proximo) return `${placa}: ${g.docs.map((d) => d.nome).join(' e ')}: já está na mesa`
      return `${placa}: ${proximo.nome}: levar à mesa`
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
      return props.lupa ? 'Guardar a lupa, em uso' : 'Pegar a lupa'
    case 'lampada':
      if (!liberada(props)) return 'Lâmpada de exame, trancada até o Arquivo 2'
      return props.lampada ? 'Apagar a lâmpada de exame, acesa' : 'Acender a lâmpada de exame'
    default:
      return ''
  }
}

function Conteudo({ g, props }: { g: Gaveta; props: Props }) {
  switch (g.tipo) {
    case 'documento': {
      const sobra = restantes(g, props.naMesa)
      return (
        <>
          {sobra.length > 1 && <span className="envelope de-baixo" />}
          {sobra.length > 0 && <span className="envelope" />}
          <span className="etiqueta">{etiquetaDocumentos(g, props)}</span>
        </>
      )
    }
    case 'referencia':
      return (
        <>
          <ObjetoDeReferencia ref_={g.ref} />
          <span className="etiqueta">{NOME_REFERENCIA[g.ref].nome}</span>
        </>
      )
    case 'dica': {
      const aberta = props.dicasAbertas.includes(g.nivel)
      const e = ENVELOPES[g.nivel]
      return (
        <>
          <span className={`envelope-dica${aberta ? ' aberto' : ''}`}>
            <span className="lacre" data-texto={g.nivel} />
          </span>
          <span className={`etiqueta${aberta ? ' apagada' : ''}`}>
            {aberta ? `${e.nome}, usada` : `${e.nome}, ${rotuloCusto(g.nivel, props.caso.dicasGratis)}`}
          </span>
        </>
      )
    }
    case 'lupa':
      return (
        <>
          <span className={`lupa-guardada${props.lupa ? ' em-uso' : ''}`} />
          <span className="etiqueta">{props.lupa ? 'Em uso' : 'Lupa'}</span>
        </>
      )
    case 'lampada':
      return liberada(props) ? (
        <>
          <span className={`lampada-guardada${props.lampada ? ' acesa' : ''}`} />
          <span className="etiqueta">{props.lampada ? 'Acesa' : 'Lâmpada'}</span>
        </>
      ) : (
        <>
          <span className="cadeado" />
          <span className="etiqueta trancada">Arquivo 2</span>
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
            g.tipo === 'lampada' && !liberada(props) && 'trancado',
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
