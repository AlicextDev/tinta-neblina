import { useEffect, useState } from 'react'
import { PIX, type DadosPix } from './apoio'
import { codigoPix } from './pix'

/** Apoio ao jogo (GDD 5.5): Pix com QR code estático. */
export function Apoiar({ pix = PIX }: { pix?: DadosPix | null }) {
  const codigo = pix ? codigoPix(pix) : null
  const [svg, setSvg] = useState<string | null>(null)
  const [copiado, setCopiado] = useState(false)

  useEffect(() => {
    if (!codigo) return
    let vivo = true
    // O gerador de QR só é baixado quando a janela de apoio abre.
    void import('qrcode')
      .then(({ default: QRCode }) =>
        QRCode.toString(codigo, { type: 'svg', margin: 1, color: { dark: '#2a1a0e', light: '#fbf6e6' } }),
      )
      .then((s) => vivo && setSvg(s))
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
      {codigo && (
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
    </div>
  )
}
