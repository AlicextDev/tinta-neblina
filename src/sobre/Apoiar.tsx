import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { APOIO } from './apoio'
import { codigoPix } from './pix'

/** Apoio ao jogo (GDD 5.5): Pix com QR code estático e Ko-fi. Só mostra o que estiver configurado. */
export function Apoiar({ apoio = APOIO }: { apoio?: typeof APOIO }) {
  const codigo = apoio.pix ? codigoPix(apoio.pix) : null
  const [svg, setSvg] = useState<string | null>(null)
  const [copiado, setCopiado] = useState(false)

  useEffect(() => {
    if (!codigo) return
    let vivo = true
    QRCode.toString(codigo, { type: 'svg', margin: 1, color: { dark: '#2a1a0e', light: '#fbf6e6' } }).then(
      (s) => vivo && setSvg(s),
    )
    return () => {
      vivo = false
    }
  }, [codigo])

  const copiar = async () => {
    if (!codigo) return
    await navigator.clipboard.writeText(codigo)
    setCopiado(true)
  }

  return (
    <div className="sobre-texto">
      <p>
        O jogo é gratuito e vai continuar assim, sem nada que dê vantagem nos casos. Se quiser ajudar a pagar
        os retratos, a música e os próximos arquivos, qualquer valor ajuda.
      </p>
      {apoio.pix && codigo && (
        <section className="apoio-pix" aria-labelledby="apoio-pix-titulo">
          <h3 id="apoio-pix-titulo">Pix</h3>
          {svg && (
            <div
              className="apoio-qr"
              role="img"
              aria-label="QR code do Pix"
              dangerouslySetInnerHTML={{ __html: svg }}
            />
          )}
          <p>Aponte a câmera do aplicativo do banco ou copie o código.</p>
          <button type="button" className="menu-botao" onClick={copiar}>
            Copiar código Pix
          </button>
          <p className="menu-nota" role="status">
            {copiado && 'Código copiado. É só colar no Pix “copia e cola” do banco.'}
          </p>
        </section>
      )}
      {apoio.kofi && (
        <section aria-labelledby="apoio-kofi-titulo">
          <h3 id="apoio-kofi-titulo">Ko-fi</h3>
          <p>Para quem paga de fora do Brasil, com cartão ou PayPal.</p>
          <a className="menu-botao" href={apoio.kofi} target="_blank" rel="noreferrer">
            Abrir a página no Ko-fi
          </a>
        </section>
      )}
      <p className="menu-nota">Quem apoiar pode pedir para ter o nome nos créditos.</p>
    </div>
  )
}
