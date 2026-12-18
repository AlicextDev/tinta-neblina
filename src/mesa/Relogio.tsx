import { formatarRelogio, relogioPorExtenso } from '../caso/relogio'

/**
 * Relógio de bolso do caso (GDD 4.6 e 8): o ponteiro dá uma volta no prazo
 * inteiro, e a plaquinha mostra o que sobra. No último minuto ele fica
 * vermelho; esgotado, ainda dá para acusar, sem bônus de tempo.
 */
export function Relogio({ prazo, restante }: { prazo: number; restante: number }) {
  const angulo = (1 - restante / prazo) * 360
  const estado = restante <= 0 ? ' esgotado' : restante <= 60_000 ? ' ultimo-minuto' : ''
  return (
    <div
      className={`relogio${estado}`}
      role="timer"
      aria-label={`Relógio do caso: ${relogioPorExtenso(restante)}${restante > 0 ? ' até o prazo' : ''}`}
      data-testid="relogio"
    >
      <svg viewBox="-50 -58 100 108" width="96" height="104" aria-hidden="true">
        <circle cx="0" cy="-52" r="5" className="argola" />
        <rect x="-5" y="-50" width="10" height="7" rx="2" className="coroa" />
        <circle r="44" className="caixa" />
        <circle r="38" className="mostrador" />
        {Array.from({ length: 12 }, (_, i) => (
          <line
            key={i}
            y1={-35}
            y2={i % 3 ? -31 : -28}
            transform={`rotate(${i * 30})`}
            className="marca-hora"
          />
        ))}
        {/* Fatia do tempo que já passou. */}
        {restante < prazo && (
          <path
            className="passado"
            d={
              angulo >= 359.9
                ? 'M0 -26 A26 26 0 1 1 -0.01 -26 Z'
                : `M0 0 L0 -26 A26 26 0 ${angulo > 180 ? 1 : 0} 1 ${26 * Math.sin((angulo * Math.PI) / 180)} ${-26 * Math.cos((angulo * Math.PI) / 180)} Z`
            }
          />
        )}
        <line y2={-30} transform={`rotate(${angulo})`} className="ponteiro" />
        <circle r="3" className="eixo" />
      </svg>
      <span className="placa">{formatarRelogio(restante)}</span>
    </div>
  )
}
