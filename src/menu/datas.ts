/** Datas dos casos escritas por extenso, como nos papéis da época. */

const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']
const MESES = [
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
]

/** “sábado, 27 de abril de 1889”, a partir de AAAA-MM-DD. */
export function dataPorExtenso(iso: string) {
  const [a, m, d] = iso.split('-').map(Number)
  const dia = new Date(Date.UTC(a, m - 1, d)).getUTCDay()
  return `${DIAS[dia]}, ${d} de ${MESES[m - 1]} de ${a}`
}
