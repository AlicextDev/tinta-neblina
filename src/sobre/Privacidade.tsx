import { useState } from 'react'
import { useMesa } from '../estado/mesa'
import { apagarMeusDados } from '../ranking/cliente'
import { useOpcoes } from '../estado/opcoes'

export const VERSAO_PRIVACIDADE = '18 de dezembro de 2026'

/** Política de privacidade (LGPD), com os botões para apagar os dados. */
export function Privacidade() {
  const [servidor, setServidor] = useState<null | 'apagando' | 'apagado' | 'falhou'>(null)
  const [confirmando, setConfirmando] = useState(false)

  const apagarRanking = async () => {
    setServidor('apagando')
    const ok = await apagarMeusDados()
    if (ok) useOpcoes.getState().mudar({ apelido: null })
    setServidor(ok ? 'apagado' : 'falhou')
  }

  const apagarTudo = async () => {
    await apagarMeusDados()
    // A mesa grava com atraso: limpa também o que ainda não foi gravado.
    useMesa.persist.clearStorage()
    localStorage.clear()
    location.reload()
  }

  return (
    <div className="sobre-texto">
      <p className="sobre-data">Versão de {VERSAO_PRIVACIDADE}</p>
      <p>
        Tinta &amp; Neblina é um jogo gratuito feito como projeto pessoal. Ele guarda o mínimo de dados e não
        tem cadastro, cookies, anúncios nem medição de audiência.
      </p>

      <h3>O que fica no seu navegador</h3>
      <p>
        O progresso nos casos, a mesa de cada caso, as opções, o apelido e um identificador sorteado na
        primeira visita ficam guardados no próprio navegador (armazenamento local). Esses dados não saem dele,
        a não ser no ranking, descrito abaixo.
      </p>

      <h3>O que vai para o ranking</h3>
      <p>
        Só se você escolher um apelido. Ao abrir a pasta de um caso com relógio, o jogo avisa o servidor, que
        anota o identificador, o caso e a hora, para conferir o tempo depois. Ao resolver o caso, o jogo envia
        o identificador, o apelido, o caso, as respostas do relatório e o tempo. O servidor confere a nota e
        guarda o identificador, o apelido, o caso, os pontos, as lupas e a data. Esses dados servem só para
        mostrar o ranking, ficam no banco de dados da Cloudflare (que pode estar fora do Brasil) e são
        guardados até você pedir para apagar. A base legal é o seu consentimento, dado ao escolher o apelido.
        Não use seu nome completo nem dados pessoais no apelido.
      </p>

      <h3>Hospedagem</h3>
      <p>
        O site está na Cloudflare, que registra dados técnicos de cada acesso, como o endereço IP e o
        navegador, para segurança e funcionamento, conforme a política de privacidade dela. As fontes e todo o
        resto do jogo vêm do próprio site. Para barrar abusos, o ranking conta quantos pedidos cada endereço
        faz por hora: guarda só um resumo irreversível do IP, que é apagado na hora seguinte.
      </p>

      <h3>Apoio ao jogo</h3>
      <p>Quem apoia por Pix paga diretamente pelo banco. O jogo não recebe nem guarda dados de pagamento.</p>

      <h3>Idade</h3>
      <p>O jogo é indicado a partir de 12 anos. Ninguém precisa informar idade, nome ou e-mail para jogar.</p>

      <h3>Seus direitos</h3>
      <p>
        Pela LGPD, você pode ver, corrigir e apagar seus dados. Os dados do navegador você vê e muda no
        próprio jogo; o apelido troca na janela Ranking. Para apagar:
      </p>
      <div className="sobre-botoes">
        <button
          type="button"
          className="menu-botao"
          onClick={apagarRanking}
          disabled={servidor === 'apagando'}
        >
          Apagar meus dados do ranking
        </button>
        {confirmando ? (
          <button type="button" className="menu-botao perigo" onClick={apagarTudo}>
            Confirmar: apagar tudo e recomeçar
          </button>
        ) : (
          <button type="button" className="menu-botao" onClick={() => setConfirmando(true)}>
            Apagar tudo, também neste navegador
          </button>
        )}
      </div>
      <p className="menu-nota" role="status">
        {servidor === 'apagando' && 'Apagando…'}
        {servidor === 'apagado' && 'Pronto: suas notas e seu apelido saíram do ranking.'}
        {servidor === 'falhou' && 'Não deu para falar com o servidor agora. Tente mais tarde.'}
        {confirmando && !servidor && 'Isso apaga também o progresso nos casos e não tem volta.'}
      </p>

      <h3>Contato</h3>
      <p>
        Dúvidas e pedidos sobre dados:{' '}
        <a href="https://github.com/AlicextDev/tinta-neblina/issues" target="_blank" rel="noreferrer">
          página de avisos do projeto no GitHub
        </a>
        .
      </p>
    </div>
  )
}
