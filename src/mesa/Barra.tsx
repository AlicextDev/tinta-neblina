import { useTela } from '../estado/tela'

/** A barra de baixo da mesa: lembrete dos atalhos, placar do relatório e botões. */
interface Props {
  temLampada: boolean
  /** Texto do placar: “Dicas grátis” ou o quanto o relatório ainda vale. */
  placar: string
  pastaAberta: boolean
  temResultado: boolean
  aoAcusar: () => void
  aoTelegrafar: () => void
  aoArrumar: () => void
  aoRecomecar: () => void
  aoAbrirOpcoes: () => void
}

export function Barra(p: Props) {
  return (
    <div className="hud">
      <span>
        Clique duplo lê · <kbd>Shift</kbd> lupa
        {p.temLampada && (
          <>
            {' '}
            · <kbd>L</kbd> lâmpada
          </>
        )}{' '}
        · <kbd>C</kbd> caderno · <kbd>Q</kbd> quadro
      </span>
      <span className="placar" data-testid="placar">
        {p.placar}
      </span>
      <button type="button" className="acusar" onClick={p.aoAcusar} disabled={!p.pastaAberta}>
        {p.temResultado ? 'Ver resultado' : 'Fazer acusação'}
      </button>
      <button type="button" onClick={p.aoTelegrafar} disabled={!p.pastaAberta}>
        Telegrama
      </button>
      <button type="button" onClick={p.aoArrumar} disabled={!p.pastaAberta}>
        Arrumar
      </button>
      <button type="button" onClick={p.aoRecomecar}>
        Recomeçar
      </button>
      <button type="button" onClick={p.aoAbrirOpcoes}>
        Opções
      </button>
      <button type="button" onClick={() => useTela.getState().ir('menu')}>
        Menu
      </button>
    </div>
  )
}

/** Só aparece em tela estreita e em pé (CSS): a mesa de 1280 × 720 fica ilegível assim. */
export function AvisoGire() {
  return (
    <div className="gire" role="note" aria-label="Vire o aparelho">
      <span className="gire-icone" aria-hidden="true" />
      <p>Vire o aparelho de lado para ver a mesa inteira.</p>
      <button type="button" onClick={() => useTela.getState().ir('menu')}>
        Voltar ao menu
      </button>
    </div>
  )
}
