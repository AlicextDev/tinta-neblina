/**
 * Apelido do ranking (GDD 10): de 3 a 16 letras, números, espaço, ponto, hífen ou
 * sublinhado, começando por letra ou número, e sem palavrão. A mesma função
 * roda no navegador (para avisar quem joga) e no servidor (que é quem decide).
 */

export const APELIDO_MIN = 3
export const APELIDO_MAX = 16

const FORMATO = /^[\p{L}\p{N}][\p{L}\p{N} ._-]*$/u

/** Raízes proibidas, já sem acento e em minúsculas. Basta aparecer dentro do apelido. */
const PROIBIDAS = [
  // português
  'porra',
  'caralh',
  'merda',
  'puta',
  'viado',
  'buceta',
  'foda',
  'fdp',
  'bosta',
  'piroca',
  'cacete',
  'arrombad',
  'vagabund',
  'xota',
  'xoxota',
  'babaca',
  'otario',
  'corno',
  'punheta',
  'retardad',
  // inglês
  'fuck',
  'shit',
  'bitch',
  'cunt',
  'nigg',
  'whore',
  'slut',
  'asshole',
  'retard',
  'faggot',
  // nomes que não cabem num ranking
  'nazi',
  'hitler',
]

const LEET: Record<string, string> = {
  '0': 'o',
  '1': 'i',
  '3': 'e',
  '4': 'a',
  '5': 's',
  '7': 't',
  '@': 'a',
  $: 's',
}

/** Forma comparável: sem acento, minúsculas, números trocados pelas letras que imitam e só letras. */
export function achatar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[0-9@$]/g, (c) => LEET[c] ?? c)
    .replace(/[^a-z]/g, '')
}

/** Palavras comuns que contêm uma raiz proibida (“computador”, “enviado”) e não devem ser barradas. */
const INOCENTES = [
  'computa',
  'disputa',
  'reputa',
  'imputa',
  'amputa',
  'deputad',
  'enviad',
  'desviad',
  'notario',
  'scunthorpe',
]

export type Conferencia = { ok: true; apelido: string } | { ok: false; motivo: string }

export function conferirApelido(bruto: string): Conferencia {
  const apelido = bruto.normalize('NFC').trim().replace(/\s+/g, ' ')
  const tamanho = [...apelido].length
  if (tamanho < APELIDO_MIN) return { ok: false, motivo: `Use pelo menos ${APELIDO_MIN} caracteres.` }
  if (tamanho > APELIDO_MAX) return { ok: false, motivo: `Use no máximo ${APELIDO_MAX} caracteres.` }
  if (!FORMATO.test(apelido))
    return {
      ok: false,
      motivo: 'Use letras, números, espaço, ponto ou hífen, começando por letra ou número.',
    }
  const plano = INOCENTES.reduce((t, palavra) => t.replaceAll(palavra, '-'), achatar(apelido))
  if (PROIBIDAS.some((p) => plano.includes(p)))
    return { ok: false, motivo: 'Este apelido não pode entrar no ranking. Escolha outro.' }
  return { ok: true, apelido }
}
