/** Créditos (GDD 8): quem fez, fontes e bibliotecas. */

const FONTES = [
  ['IM Fell English', 'Igino Marini', 'SIL Open Font License 1.1'],
  ['Cormorant Garamond', 'Christian Thalmann', 'SIL Open Font License 1.1'],
  ['Special Elite', 'Astigmatic', 'Apache License 2.0'],
  ['Kalam', 'Indian Type Foundry', 'SIL Open Font License 1.1'],
  ['Caveat', 'Impallari Type', 'SIL Open Font License 1.1'],
  ['Atkinson Hyperlegible', 'Braille Institute', 'SIL Open Font License 1.1'],
]

const BIBLIOTECAS = ['React', 'Vite', 'PixiJS', 'Zustand', 'Zod', 'node-qrcode']

export function Creditos() {
  return (
    <div className="sobre-texto">
      <h3>Criação</h3>
      <p>Roteiro, design e programação: Alice Xavier</p>
      <p>
        Personagens, lugares, casos e documentos são originais. Londres de 1889 é cenário; as pessoas e as
        lojas do jogo não existiram.
      </p>

      <h3>Som</h3>
      <p>O som ambiente e os efeitos são sintetizados no próprio navegador, sem gravações.</p>

      <h3>Fontes</h3>
      <ul className="sobre-lista">
        {FONTES.map(([nome, autor, licenca]) => (
          <li key={nome}>
            <b>{nome}</b>, de {autor} · {licenca}
          </li>
        ))}
      </ul>

      <h3>Bibliotecas</h3>
      <p>{BIBLIOTECAS.join(', ')}, todas com licença MIT.</p>
    </div>
  )
}
