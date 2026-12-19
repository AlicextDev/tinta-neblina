/**
 * Código “Pix copia e cola” estático (BR Code, padrão EMV do Banco Central):
 * só a chave, sem valor, para cada pessoa escolher quanto mandar.
 */

const campo = (id: string, valor: string) => `${id}${String(valor.length).padStart(2, '0')}${valor}`

/** CRC16-CCITT (polinômio 0x1021, início 0xFFFF), como pede o manual do BR Code. */
export function crc16(texto: string): string {
  let crc = 0xffff
  for (const byte of new TextEncoder().encode(texto)) {
    crc ^= byte << 8
    for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

/** Nome e cidade vão sem acento, em maiúsculas e no tamanho máximo do padrão. */
const limpar = (texto: string, maximo: number) =>
  texto
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^A-Za-z0-9 ]/g, '')
    .toUpperCase()
    .trim()
    .slice(0, maximo)

export function codigoPix({ chave, nome, cidade }: { chave: string; nome: string; cidade: string }) {
  const conta = campo('00', 'br.gov.bcb.pix') + campo('01', chave.trim())
  const corpo =
    campo('00', '01') +
    campo('26', conta) +
    campo('52', '0000') +
    campo('53', '986') +
    campo('58', 'BR') +
    campo('59', limpar(nome, 25)) +
    campo('60', limpar(cidade, 15)) +
    campo('62', campo('05', '***')) +
    '6304'
  return corpo + crc16(corpo)
}
