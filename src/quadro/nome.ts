/** Tratamentos que ficam de fora da etiqueta: “Sra. Agatha Thrale” vira “Agatha”. */
const TRATAMENTOS = new Set(['Sr.', 'Sra.', 'Srta.', 'Dr.', 'Mme', 'Lady', 'Sir', 'Capitão'])

/** Primeiro nome de um suspeito, sem o tratamento, para as etiquetas do quadro. */
export function nomeCurto(nome: string) {
  const palavras = nome.split(' ')
  return palavras.find((p) => !TRATAMENTOS.has(p)) ?? palavras[0]
}
