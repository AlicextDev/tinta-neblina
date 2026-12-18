/**
 * Horário de trens (GDD 4.10). Linhas fictícias entre Londres e as cidades dos
 * casos; os tempos de viagem seguem a ordem de grandeza da época.
 */

export interface Partida {
  sai: string
  saiAs: string
  chega: string
  chegaAs: string
  dias: string
}

export interface Linha {
  titulo: string
  partidas: Partida[]
  nota: string
}

export const LINHAS: Linha[] = [
  {
    titulo: 'Londres (Victoria) ⇄ Brighton',
    nota: 'Viagem de cerca de 1h15. Não há trem de Brighton para Londres depois das 23h10.',
    partidas: [
      { sai: 'Londres', saiAs: '16h00', chega: 'Brighton', chegaAs: '17h15', dias: 'Todos os dias' },
      { sai: 'Londres', saiAs: '17h45', chega: 'Brighton', chegaAs: '19h00', dias: 'Todos os dias' },
      { sai: 'Brighton', saiAs: '21h50', chega: 'Londres', chegaAs: '23h05', dias: 'Segunda a sábado' },
      { sai: 'Brighton', saiAs: '23h10', chega: 'Londres', chegaAs: '0h30', dias: 'Só sábado' },
    ],
  },
]
