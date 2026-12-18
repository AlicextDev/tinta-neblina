/**
 * Almanaque de 1889 (GDD 4.10): calendário real, pôr do sol em Londres,
 * lua cheia e feriados. Tudo é calculado, para que os casos nunca errem o
 * dia da semana: 1889 não teve horário de verão, então as horas são GMT.
 */

export const MESES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
] as const

export const DIAS_DA_SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'] as const

/** Dia da semana (0 = domingo) no calendário gregoriano, que a Inglaterra usa desde 1752. */
export function diaDaSemana(ano: number, mes: number, dia: number): number {
  return new Date(Date.UTC(ano, mes - 1, dia)).getUTCDay()
}

export function diasNoMes(ano: number, mes: number): number {
  return new Date(Date.UTC(ano, mes, 0)).getUTCDate()
}

/** Semanas do mês, de domingo a sábado; null nas casas fora do mês. */
export function semanasDoMes(ano: number, mes: number): Array<Array<number | null>> {
  const casas: Array<number | null> = Array(diaDaSemana(ano, mes, 1)).fill(null)
  for (let d = 1; d <= diasNoMes(ano, mes); d++) casas.push(d)
  while (casas.length % 7) casas.push(null)
  const semanas = []
  for (let i = 0; i < casas.length; i += 7) semanas.push(casas.slice(i, i + 7))
  return semanas
}

/** Domingo de Páscoa (algoritmo anônimo gregoriano). Devolve [mês, dia]. */
export function pascoa(ano: number): [number, number] {
  const a = ano % 19
  const b = Math.floor(ano / 100)
  const c = ano % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const mes = Math.floor((h + l - 7 * m + 114) / 31)
  const dia = ((h + l - 7 * m + 114) % 31) + 1
  return [mes, dia]
}

export interface Feriado {
  mes: number
  dia: number
  nome: string
}

function somarDias(ano: number, mes: number, dia: number, n: number): [number, number] {
  const t = new Date(Date.UTC(ano, mes - 1, dia + n))
  return [t.getUTCMonth() + 1, t.getUTCDate()]
}

/** Feriados bancários da Inglaterra (lei de 1871), mais Sexta-Feira Santa e Natal. */
export function feriados(ano: number): Feriado[] {
  const [pm, pd] = pascoa(ano)
  const em = (n: number, nome: string): Feriado => {
    const [mes, dia] = somarDias(ano, pm, pd, n)
    return { mes, dia, nome }
  }
  const primeiraSegundaDeAgosto = ((8 - diaDaSemana(ano, 8, 1)) % 7) + 1
  return [
    em(-2, 'Sexta-Feira Santa'),
    em(0, 'Domingo de Páscoa'),
    em(1, 'Segunda-feira de Páscoa'),
    em(50, 'Segunda-feira de Pentecostes'),
    { mes: 8, dia: primeiraSegundaDeAgosto, nome: 'Feriado bancário de agosto' },
    { mes: 12, dia: 25, nome: 'Natal' },
    { mes: 12, dia: 26, nome: 'Dia de Santo Estêvão' },
  ]
}

const LATITUDE_LONDRES = 51.5074
const LONGITUDE_LONDRES = -0.1278
const rad = Math.PI / 180

/** Pôr do sol em Londres, em minutos depois da meia-noite (GMT). Erro de 1 a 2 minutos. */
export function porDoSol(ano: number, mes: number, dia: number): number {
  const inicio = Date.UTC(ano, 0, 1)
  const n = (Date.UTC(ano, mes - 1, dia) - inicio) / 86_400_000
  const g = ((2 * Math.PI) / 365) * n
  const equacaoDoTempo =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(g) -
      0.032077 * Math.sin(g) -
      0.014615 * Math.cos(2 * g) -
      0.040849 * Math.sin(2 * g))
  const declinacao =
    0.006918 -
    0.399912 * Math.cos(g) +
    0.070257 * Math.sin(g) -
    0.006758 * Math.cos(2 * g) +
    0.000907 * Math.sin(2 * g) -
    0.002697 * Math.cos(3 * g) +
    0.00148 * Math.sin(3 * g)
  const lat = LATITUDE_LONDRES * rad
  const angulo = Math.acos(
    Math.cos(90.833 * rad) / (Math.cos(lat) * Math.cos(declinacao)) - Math.tan(lat) * Math.tan(declinacao),
  )
  return Math.round(720 - 4 * (LONGITUDE_LONDRES - angulo / rad) - equacaoDoTempo)
}

export function formatarHora(minutos: number): string {
  const h = Math.floor(minutos / 60)
  const m = minutos % 60
  return `${h}h${String(m).padStart(2, '0')}`
}

/** Lua nova de referência: 6 de janeiro de 2000, 18h14 GMT. */
const LUA_NOVA_REFERENCIA = Date.UTC(2000, 0, 6, 18, 14)
const MES_LUNAR = 29.530588853

/** Dias do mês em que a lua está cheia (idade lunar mais perto de meio ciclo). */
export function luasCheias(ano: number, mes: number): number[] {
  const idade = (dia: number) => {
    const dias = (Date.UTC(ano, mes - 1, dia, 12) - LUA_NOVA_REFERENCIA) / 86_400_000
    return (((dias % MES_LUNAR) + MES_LUNAR) % MES_LUNAR) / MES_LUNAR
  }
  const cheias = []
  for (let d = 1; d <= diasNoMes(ano, mes); d++) {
    const dist = Math.abs(idade(d) - 0.5)
    const antes = d > 1 ? Math.abs(idade(d - 1) - 0.5) : Infinity
    const depois = d < diasNoMes(ano, mes) ? Math.abs(idade(d + 1) - 0.5) : Infinity
    if (dist < 0.04 && dist <= antes && dist < depois) cheias.push(d)
  }
  return cheias
}

/** Linha de rodapé do almanaque para um mês. */
export function resumoDoMes(
  ano: number,
  mes: number,
): { porDoSol: string; lua: string; feriados: Feriado[] } {
  const ultimo = diasNoMes(ano, mes)
  const sol = [1, 15, ultimo].map((d) => `dia ${d}, ${formatarHora(porDoSol(ano, mes, d))}`).join(' · ')
  const cheias = luasCheias(ano, mes)
  return {
    porDoSol: `Pôr do sol em Londres: ${sol}.`,
    lua: cheias.length ? `Lua cheia no dia ${cheias.join(' e no dia ')}.` : 'Nenhuma lua cheia neste mês.',
    feriados: feriados(ano).filter((f) => f.mes === mes),
  }
}
