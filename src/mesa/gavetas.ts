import type { Caso, Documento } from '../caso/schema'
import type { NivelDica } from '../caso/dicas'

/**
 * Os 12 escaninhos da escrivaninha (GDD 4.8): documentos do caso, as
 * referências, os três envelopes de dica e as ferramentas. O que sobra é
 * decoração (tinteiro e cartas velhas).
 */
export type Gaveta =
  | { tipo: 'documento'; doc: Documento }
  | { tipo: 'referencia'; ref: Caso['referencias'][number] }
  | { tipo: 'dica'; nivel: NivelDica }
  | { tipo: 'lupa' }
  | { tipo: 'lampada' }
  | { tipo: 'decoracao'; enfeite: 'tinteiro' | 'cartas' }

export const ESCANINHOS = 12

export function montarGavetas(caso: Caso): Gaveta[] {
  const gavetas: Gaveta[] = [
    ...caso.documentos
      .filter((d) => d.local === 'escaninho')
      .map((doc) => ({ tipo: 'documento' as const, doc })),
    ...caso.referencias.map((ref) => ({ tipo: 'referencia' as const, ref })),
    ...([1, 2, 3] as const).map((nivel) => ({ tipo: 'dica' as const, nivel })),
    { tipo: 'lupa' },
    // A lâmpada de exame fica trancada até o Arquivo 2.
    { tipo: 'lampada' },
  ]
  if (gavetas.length > ESCANINHOS)
    throw new Error(`${caso.id}: ${gavetas.length} escaninhos ocupados; a escrivaninha tem ${ESCANINHOS}`)
  const enfeites = ['tinteiro', 'cartas'] as const
  for (let i = 0; gavetas.length < ESCANINHOS; i++)
    gavetas.push({ tipo: 'decoracao', enfeite: enfeites[i % 2] })
  return gavetas
}

export const NOME_REFERENCIA: Record<
  Caso['referencias'][number],
  { nome: string; etiqueta: string; ficha: string }
> = {
  'almanaque-1889': {
    nome: 'Almanaque de 1889',
    etiqueta: 'Almanaque 1889',
    ficha: 'Calendário, pôr do sol, lua e feriados. Clique para consultar.',
  },
  'horario-de-trens': {
    nome: 'Horário de trens',
    etiqueta: 'Horário de trens',
    ficha: 'Partidas e chegadas entre Londres e outras cidades. Clique para consultar.',
  },
}
