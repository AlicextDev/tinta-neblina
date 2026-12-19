import { describe, expect, it } from 'vitest'
import { codigoPix, crc16 } from './pix'

describe('Pix copia e cola', () => {
  it('calcula o CRC16-CCITT do padrão', () => {
    expect(crc16('123456789')).toBe('29B1')
  })

  it('bate com o exemplo de código estático do manual do BR Code', () => {
    const exemplo =
      '00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-426655440000' +
      '5204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***6304'
    expect(crc16(exemplo)).toBe('1D3D')
  })

  it('monta o código estático com chave, nome e cidade limpos', () => {
    const codigo = codigoPix({
      chave: '123e4567-e12b-12d1-a456-426655440000',
      nome: 'Maria José da Conceição',
      cidade: 'São Paulo',
    })
    const corpo =
      '00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-426655440000' +
      '5204000053039865802BR5923MARIA JOSE DA CONCEICAO6009SAO PAULO62070503***6304'
    expect(codigo).toBe(corpo + crc16(corpo))
  })

  it('corta nome e cidade no tamanho máximo', () => {
    const codigo = codigoPix({ chave: 'x', nome: 'A'.repeat(40), cidade: 'B'.repeat(30) })
    expect(codigo).toContain(`5925${'A'.repeat(25)}6015${'B'.repeat(15)}`)
  })
})
