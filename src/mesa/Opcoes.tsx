import { LEITURA, useOpcoes, type Leitura } from '../estado/opcoes'

/** Opções de leitura e de ritmo (GDD 7, acessibilidade). */
export function Opcoes({ temRelogio, aoFechar }: { temRelogio: boolean; aoFechar: () => void }) {
  const { letraLegivel, leitura, relaxado, som, mudar } = useOpcoes()
  return (
    <div className="referencia opcoes" role="dialog" aria-modal="true" aria-labelledby="opcoes-titulo">
      <button type="button" className="fechar" aria-label="Fechar" onClick={aoFechar} autoFocus>
        ×
      </button>
      <h2 id="opcoes-titulo">Opções</h2>

      <label className="opcao">
        <input
          type="checkbox"
          checked={letraLegivel}
          onChange={(e) => mudar({ letraLegivel: e.target.checked })}
        />
        <span>
          <b>Letra legível</b>
          Troca a letra cursiva dos documentos e do caderno por uma letra feita para leitura fácil.
        </span>
      </label>

      <fieldset className="opcao">
        <legend>
          <b>Tamanho da leitura</b>
        </legend>
        <span className="explica">Quanto o documento cresce quando você o amplia para ler.</span>
        <div className="escolhas">
          {(Object.keys(LEITURA) as Leitura[]).map((l) => (
            <label key={l}>
              <input
                type="radio"
                name="leitura"
                value={l}
                checked={leitura === l}
                onChange={() => mudar({ leitura: l })}
              />
              {LEITURA[l].rotulo}
            </label>
          ))}
        </div>
      </fieldset>

      <label className="opcao">
        <input type="checkbox" checked={relaxado} onChange={(e) => mudar({ relaxado: e.target.checked })} />
        <span>
          <b>Modo relaxado</b>
          Sem relógio: o caso espera por você. A nota vale igual, mas o caso fica fora do ranking.
          {!temRelogio && ' O tutorial já não tem relógio.'}
        </span>
      </label>

      <fieldset className="opcao">
        <legend>
          <b>Som</b>
        </legend>
        <label className="linha">
          <input
            type="checkbox"
            checked={som.ligado}
            onChange={(e) => mudar({ som: { ...som, ligado: e.target.checked } })}
          />
          Som ligado
        </label>
        <label className="linha volume">
          Chuva, lareira e rua
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={som.ambiente}
            disabled={!som.ligado}
            onChange={(e) => mudar({ som: { ...som, ambiente: Number(e.target.value) } })}
          />
        </label>
        <label className="linha volume">
          Papel, carimbo e lacre
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={som.efeitos}
            disabled={!som.ligado}
            onChange={(e) => mudar({ som: { ...som, efeitos: Number(e.target.value) } })}
          />
        </label>
      </fieldset>

      <p className="rodape">
        Animações seguem a opção “reduzir movimento” do seu sistema: com ela ligada, papéis e neblina ficam
        parados.
      </p>
    </div>
  )
}
