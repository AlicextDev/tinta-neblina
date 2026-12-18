import { expect, test, type Page } from '@playwright/test'

/**
 * Ciclos 1 a 3 do cronograma: lupa, dicas, referências, caderno, recortes,
 * quadro de conexões e relatório, jogando o caso 1 de ponta a ponta.
 */

const papel = (page: Page, id: string) => page.locator(`[data-doc="${id}"]`)

async function abrirPasta(page: Page) {
  await page.getByTestId('pasta').click()
  await expect(page.locator('.papel')).toHaveCount(3)
}

async function tirar(page: Page, nome: string) {
  await page.getByRole('button', { name: `${nome}: levar à mesa` }).click()
}

/** Amplia o papel, seleciona o trecho marcado e o recorta para o caderno. */
async function recortar(page: Page, doc: string, trecho: string) {
  const p = papel(page, doc)
  await p.focus()
  await p.press('Enter')
  await expect(p).toHaveClass(/ampliado/)
  await page.evaluate(
    ([doc, trecho]) => {
      const el = document.querySelector(`[data-doc="${doc}"] [data-t="${trecho}"]`)!
      const range = document.createRange()
      range.selectNodeContents(el)
      getSelection()!.removeAllRanges()
      getSelection()!.addRange(range)
      document.dispatchEvent(new PointerEvent('pointerup'))
    },
    [doc, trecho],
  )
  await page.getByRole('button', { name: '✂ Recortar para o caderno' }).click()
  await page.keyboard.press('Escape')
  await expect(p).not.toHaveClass(/ampliado/)
}

/** Liga, no quadro, o recorte com este texto a uma etiqueta de álibi ou motivo. */
async function ligar(page: Page, texto: string, etiqueta: RegExp, tipo: string) {
  await page.locator('.cartao', { hasText: texto }).click()
  await page.getByRole('button', { name: etiqueta }).click()
  await page.getByRole('menuitem', { name: tipo }).click()
}

/** Recarrega e espera os atalhos de teclado ficarem prontos. */
async function recarregar(page: Page) {
  await page.reload()
  await page.locator('[data-atalhos="prontos"]').waitFor()
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await recarregar(page)
})

test('a lupa aparece com Shift e aumenta o texto miúdo do ingresso', async ({ page }) => {
  await abrirPasta(page)
  await page.waitForTimeout(900)
  const caixa = (await papel(page, 'doc-ingresso').boundingBox())!
  await page.mouse.move(caixa.x + caixa.width / 2, caixa.y + caixa.height / 2)
  await page.keyboard.down('Shift')
  await page.mouse.move(caixa.x + caixa.width / 2 + 4, caixa.y + caixa.height / 2 + 4)
  const lupa = page.getByTestId('lupa')
  await expect(lupa).toHaveClass(/ligada/)
  await expect(lupa).toHaveCSS('width', '280px')
  await expect(lupa.locator('.mundo')).toContainText('sábado, 9 de março de 1889')
  await page.keyboard.up('Shift')
  await expect(lupa).not.toHaveClass(/ligada/)

  // Também dá para pegar a lupa no escaninho e deixá-la ligada.
  await page.getByRole('button', { name: 'Pegar a lupa' }).click()
  await page.mouse.move(caixa.x + 20, caixa.y + 20)
  await expect(lupa).toHaveClass(/ligada/)
  await page.getByRole('button', { name: 'Guardar a lupa' }).click()
  await expect(lupa).not.toHaveClass(/ligada/)
})

test('os envelopes de dica apontam o ingresso, marcam a data e trazem a pergunta', async ({ page }) => {
  await abrirPasta(page)
  await expect(page.getByTestId('placar')).toHaveText('Dicas grátis')
  await page.getByRole('button', { name: 'Dica 1, Olhar, grátis' }).click()
  await expect(papel(page, 'doc-ingresso')).toHaveClass(/brilha/)
  await expect(page.getByRole('button', { name: 'Dica 1, Olhar, usada' })).toBeVisible()

  await page.getByRole('button', { name: 'Dica 2, Foco, grátis' }).click()
  await expect(papel(page, 'doc-ingresso').locator('[data-t="t-data-peca"]')).toHaveClass(/marca/)

  await page.getByRole('button', { name: 'Dica 3, Pergunta, grátis' }).click()
  await expect(papel(page, 'doc-cartao-pergunta')).toContainText('Em que dia foi mesmo a peça?')

  // As dicas abertas sobrevivem a recarregar a página.
  await recarregar(page)
  await expect(papel(page, 'doc-ingresso').locator('[data-t="t-data-peca"]')).toHaveClass(/marca/)
  await expect(papel(page, 'doc-cartao-pergunta')).toBeVisible()
})

test('o almanaque abre em março de 1889 e o horário mostra os trens de Brighton', async ({ page }) => {
  await page.getByRole('button', { name: 'Almanaque de 1889: consultar' }).click()
  const janela = page.getByRole('dialog', { name: 'Almanaque de 1889' })
  await expect(janela).toContainText('Março')
  await expect(janela.locator('tbody tr').first()).toHaveText(/^\s*12$/)
  await expect(janela).toContainText('Lua cheia no dia 17')
  await janela.getByRole('button', { name: 'Mês seguinte' }).click()
  await expect(janela).toContainText('Abril')
  await expect(janela).toContainText('19, Sexta-Feira Santa')
  await page.keyboard.press('Escape')
  await expect(janela).toBeHidden()

  await page.getByRole('button', { name: 'Horário de trens: consultar' }).click()
  await expect(page.getByRole('dialog', { name: 'Horário de trens' })).toContainText('Brighton 21h50')
})

test('o caderno abre e fecha com C, mostra os suspeitos e guarda as notas', async ({ page }) => {
  const caderno = page.getByRole('complementary', { name: 'Caderno' })
  await expect(caderno).not.toHaveClass(/fechado/)
  await page.keyboard.press('c')
  await expect(caderno).toHaveClass(/fechado/)
  await page.keyboard.press('c')
  await caderno.getByRole('tab', { name: 'Suspeitos' }).click()
  await expect(caderno).toContainText('Estava em Brighton, assistindo a uma peça de teatro')
  await caderno.getByRole('tab', { name: 'Notas' }).click()
  await caderno.getByRole('textbox', { name: 'Notas do caderno' }).fill('O ingresso é de sábado!')
  await recarregar(page)
  await expect(caderno.getByRole('textbox', { name: 'Notas do caderno' })).toHaveValue(
    'O ingresso é de sábado!',
  )
})

test('recorta um trecho, não repete e liga o recorte ao álibi no quadro', async ({ page }) => {
  await abrirPasta(page)
  await recortar(page, 'doc-ingresso', 't-data-peca')
  const caderno = page.getByRole('complementary', { name: 'Caderno' })
  await expect(caderno.getByRole('tab', { name: 'Recortes · 1' })).toBeVisible()
  await expect(caderno.locator('.recorte')).toContainText('sábado, 9 de março de 1889')

  await recortar(page, 'doc-ingresso', 't-data-peca')
  await expect(page.getByRole('status').filter({ hasText: 'já está no caderno' })).toBeVisible()
  await expect(caderno.locator('.recorte')).toHaveCount(1)

  await page.keyboard.press('q')
  const quadro = page.getByRole('dialog', { name: 'Quadro de conexões' })
  await expect(quadro).toBeVisible()
  await ligar(page, 'sábado, 9 de março', /^Álibi de Julian/, 'contradiz ✕')
  await expect(quadro).toContainText('Conexões: 1')
  await expect(quadro.getByRole('button', { name: /contradiz o álibi de Julian/ })).toBeVisible()

  await recarregar(page)
  await page.keyboard.press('q')
  await expect(page.getByRole('dialog', { name: 'Quadro de conexões' })).toContainText('Conexões: 1')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog', { name: 'Quadro de conexões' })).toBeHidden()
})

async function escolher(page: Page, pergunta: string, opcao: string, prova: string) {
  const relatorio = page.getByRole('dialog', { name: 'Relatório ao inspetor' })
  await relatorio.getByRole('group', { name: pergunta }).getByRole('button', { name: opcao }).click()
  await relatorio.getByRole('button', { name: `Escolher a prova de “${pergunta}”` }).click()
  await relatorio
    .getByRole('group', { name: `Escolher recorte para: ${pergunta}` })
    .getByRole('button', { name: prova })
    .click()
}

test('resolve o caso 1 com provas e deduções e recebe 5 lupas', async ({ page }) => {
  test.slow()
  await abrirPasta(page)
  for (const nome of ['Conta da taverna', 'Recibo do serralheiro', 'Carta de cobrança', 'Apólice de seguro'])
    await tirar(page, nome)
  await recortar(page, 'doc-taverna', 't-assinatura-taverna')
  await recortar(page, 'doc-serralheiro', 't-copia-chave')
  await recortar(page, 'doc-cobranca', 't-divida')
  await recortar(page, 'doc-ingresso', 't-data-peca')
  await recortar(page, 'doc-ponto', 't-saida-rose')
  await recortar(page, 'doc-apolice', 't-cobertura')

  await page.keyboard.press('q')
  await ligar(page, 'sábado, 9 de março', /^Álibi de Julian/, 'contradiz ✕')
  await ligar(page, '19h05', /^Álibi de Rose/, 'confirma ✓')
  await ligar(page, 'no máximo £20', /^Motivo de Thomas/, 'contradiz ✕')
  await page.keyboard.press('Escape')

  await page.getByRole('button', { name: 'Fazer acusação' }).click()
  const assinar = page.getByRole('button', { name: 'Assinar e entregar' })
  await expect(assinar).toBeDisabled()
  await escolher(page, 'Quem cometeu o crime?', 'Julian Ashby', /J\. Ashby/)
  await escolher(page, 'Como foi feito?', 'Chave copiada', /Cópia de chave de cofre/)
  await escolher(page, 'Por quê?', 'Dívida', /as £30 vencem/)
  await assinar.click()

  const resultado = page.getByRole('dialog', { name: 'Relatório aceito' })
  await expect(resultado).toBeVisible()
  await expect(resultado.getByTestId('total')).toHaveText('1000 / 1000')
  await expect(resultado.getByRole('img', { name: 'Nota: 5 de 5 lupas' })).toBeVisible()
  await expect(resultado).toContainText('✓ O ingresso contradiz o álibi de Julian')

  // O resultado fica salvo; “Jogar de novo” recomeça o caso.
  await recarregar(page)
  await page.getByRole('button', { name: 'Ver resultado' }).click()
  await page.getByRole('button', { name: 'Jogar de novo' }).click()
  await expect(page.getByTestId('pasta')).toBeVisible()
})

test('o primeiro relatório errado volta; o segundo errado fecha o caso', async ({ page }) => {
  await abrirPasta(page)
  await recortar(page, 'doc-ponto', 't-saida-rose')
  await page.getByRole('button', { name: 'Fazer acusação' }).click()
  for (const [pergunta, opcao] of [
    ['Quem cometeu o crime?', 'Rose Hale'],
    ['Como foi feito?', 'Arrombamento'],
    ['Por quê?', 'Vingança'],
  ])
    await escolher(page, pergunta, opcao, /19h05/)
  await page.getByRole('button', { name: 'Assinar e entregar' }).click()
  const relatorio = page.getByRole('dialog', { name: 'Relatório ao inspetor' })
  await expect(relatorio).toContainText('O inspetor devolveu o relatório')
  await expect(relatorio).toContainText('tentativa 2 de 2')

  await page.getByRole('button', { name: 'Assinar e entregar' }).click()
  const fim = page.getByRole('dialog', { name: 'Caso não resolvido' })
  await expect(fim).toBeVisible()
  await expect(fim).toContainText('O álibi de Julian é falso')
})

test('o telegrama ao inspetor traz um documento a mais, uma vez só', async ({ page }) => {
  await abrirPasta(page)
  await page.getByRole('button', { name: 'Telegrama' }).click()
  const janela = page.getByRole('dialog', { name: 'Telegrama ao inspetor' })
  await expect(janela).toContainText('Teatro Alcyone')
  await expect(janela).toContainText('não custa nada')
  await janela.getByRole('button', { name: 'Mandar telegrama' }).click()
  await expect(janela).toBeHidden()
  await expect(papel(page, 'doc-telegrama')).toBeVisible()
  await expect(papel(page, 'doc-telegrama')).toContainText('CASA FECHADA PARA ENSAIO GERAL')
  await page.getByRole('button', { name: 'Telegrama' }).click()
  await expect(janela).toContainText('Telegrama mandado')
  await expect(janela.getByRole('button', { name: 'Mandar telegrama' })).toHaveCount(0)
  // O tutorial não tem relógio.
  await expect(page.getByTestId('relogio')).toHaveCount(0)
})
