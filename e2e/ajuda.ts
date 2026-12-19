import AxeBuilder from '@axe-core/playwright'
import { expect, type Page } from '@playwright/test'

/** Ajudantes dos testes de ponta a ponta: jogar um caso como uma pessoa joga. */

export const papel = (page: Page, id: string) => page.locator(`[data-doc="${id}"]`)

export async function abrirPasta(page: Page, papeis = 3) {
  await page.getByTestId('pasta').click()
  await expect(page.locator('.papel')).toHaveCount(papeis)
}

export async function tirar(page: Page, nome: string) {
  await page.getByRole('button', { name: `${nome}: levar à mesa` }).click()
}

/** Amplia o papel, seleciona o trecho marcado e o recorta para o caderno. */
export async function recortar(page: Page, doc: string, trecho: string) {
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
export async function ligar(page: Page, texto: string | RegExp, etiqueta: RegExp, tipo: string) {
  await page.locator('.cartao', { hasText: texto }).click()
  await page.getByRole('button', { name: etiqueta }).click()
  await page.getByRole('menuitem', { name: tipo }).click()
}

/** Passa pelo menu inicial: na primeira visita escolhe “examinadora”; depois, “Continuar”. */
export async function entrar(page: Page) {
  await page.getByRole('button', { name: /^(Entrar como examinadora|Continuar:)/ }).click()
  await page.locator('[data-atalhos="prontos"]').waitFor()
}

/** Recarrega, passa pelo menu e espera os atalhos de teclado ficarem prontos. */
export async function recarregar(page: Page) {
  await page.reload()
  await entrar(page)
}

export async function escolher(page: Page, pergunta: string, opcao: string, prova: string) {
  const relatorio = page.getByRole('dialog', { name: 'Relatório ao inspetor' })
  await relatorio.getByRole('group', { name: pergunta }).getByRole('button', { name: opcao }).click()
  await relatorio.getByRole('button', { name: `Escolher a prova de “${pergunta}”` }).click()
  await relatorio
    .getByRole('group', { name: `Escolher recorte para: ${pergunta}` })
    .getByRole('button', { name: prova })
    .click()
}

/** Libera os casos (como se os anteriores estivessem resolvidos) e abre este. */
export async function abrirCaso(page: Page, id: string, anteriores: string[], apelido?: string) {
  await page.goto('/')
  await page.evaluate(
    ({ resolvidos, apelido }) => {
      localStorage.clear()
      const estado = Object.fromEntries(resolvidos.map((c) => [c, { total: 700, lupas: 3 }]))
      localStorage.setItem(
        'tinta-neblina:progresso',
        JSON.stringify({ state: { resolvidos: estado }, version: 1 }),
      )
      if (apelido)
        localStorage.setItem('tinta-neblina:opcoes', JSON.stringify({ state: { apelido }, version: 4 }))
    },
    { resolvidos: anteriores, apelido },
  )
  await page.goto(`/?caso=${id}`)
  await page.locator('[data-atalhos="prontos"]').waitFor()
}

/** Tira da escrivaninha todos os documentos que ainda estão nos escaninhos. */
export async function tirarTodos(page: Page) {
  const botoes = page.getByRole('button', { name: /: levar à mesa$/ })
  while ((await botoes.count()) > 0) {
    const antes = await page.locator('.papel').count()
    await botoes.first().click()
    await expect(page.locator('.papel')).toHaveCount(antes + 1)
  }
}

export async function semProblemasGraves(page: Page, tela: string) {
  const { violations } = await new AxeBuilder({ page }).analyze()
  const graves = violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).join(', ')})`)
  expect(graves, `problemas na tela ${tela}`).toEqual([])
}
