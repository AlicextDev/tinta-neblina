import type { Caso } from '../caso/schema'

/**
 * Telegrama ao inspetor (GDD 4.10): uma vez por caso, pede um documento a
 * mais. Custa tempo no relógio, não pontos.
 */
export function Telegrama({
  caso,
  mandado,
  custoMin,
  aoMandar,
  aoFechar,
}: {
  caso: Caso
  mandado: boolean
  /** Minutos que o telegrama tira do relógio; null quando não há relógio. */
  custoMin: number | null
  aoMandar: () => void
  aoFechar: () => void
}) {
  const pedido = caso.telegrama?.pedido
  return (
    <div className="referencia telegrama" role="dialog" aria-modal="true" aria-labelledby="telegrama-titulo">
      <button type="button" className="fechar" aria-label="Fechar" onClick={aoFechar} autoFocus>
        ×
      </button>
      <h2 id="telegrama-titulo">Telegrama ao inspetor</h2>
      <p className="sub2">Uma vez por caso, você pode pedir ao inspetor um documento a mais.</p>
      {!pedido ? (
        <p>Neste caso, o inspetor não tem nada a acrescentar.</p>
      ) : mandado ? (
        <p>Telegrama mandado. A resposta já está na mesa.</p>
      ) : (
        <>
          <div className="formulario">
            <span className="para">Ao inspetor H.</span>
            {pedido}
          </div>
          <p className="custo">
            {custoMin === null
              ? 'Sem relógio neste caso: o telegrama não custa nada.'
              : `A resposta demora: o telegrama tira ${custoMin} minutos do relógio, mas nenhum ponto.`}
          </p>
          <button type="button" className="mandar" onClick={aoMandar}>
            Mandar telegrama
          </button>
        </>
      )}
    </div>
  )
}
