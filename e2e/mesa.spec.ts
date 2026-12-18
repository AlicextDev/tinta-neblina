import { expect, test, type Page } from '@playwright/test'

const papel = (page: Page, id: string) => page.locator(`[data-doc="${id}"]`)

/** Centro de um papel na tela, para arrastar como um jogador. */
async function centro(page: Page, id: string) {
  const caixa = await papel(page, id).boundingBox()
  if (!caixa) throw new Error(`${id} não está visível`)
  return { x: caixa.x + caixa.width / 2, y: caixa.y + caixa.height / 2 }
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

test('abre a pasta e espalha os três primeiros documentos na mesa', async ({ page }) => {
  await expect(page.getByTestId('pasta')).toContainText('O cofre da Confeitaria Ashby')
  await page.getByTestId('pasta').click()
  await expect(page.locator('.papel')).toHaveCount(3)
  await expect(papel(page, 'doc-bilhete')).toContainText('Sumiram £32')
  await expect(papel(page, 'doc-ingresso')).toContainText('Teatro Alcyone')
})

test('tira um documento do escaninho', async ({ page }) => {
  await page.getByTestId('pasta').click()
  await page.getByRole('button', { name: 'Conta da taverna: levar à mesa' }).click()
  await expect(papel(page, 'doc-taverna')).toContainText('J. Ashby')
  await expect(page.getByRole('button', { name: 'Conta da taverna: já está na mesa' })).toBeVisible()
})

test('arrasta um papel, e a posição sobrevive a recarregar a página', async ({ page }) => {
  await page.getByTestId('pasta').click()
  await page.waitForTimeout(900)
  const antes = await centro(page, 'doc-ponto')
  await page.mouse.move(antes.x, antes.y)
  await page.mouse.down()
  await page.mouse.move(antes.x - 150, antes.y + 120, { steps: 12 })
  await page.mouse.up()
  await page.waitForTimeout(900)
  const depois = await centro(page, 'doc-ponto')
  expect(depois.x).toBeLessThan(antes.x - 120)
  expect(depois.y).toBeGreaterThan(antes.y + 90)

  await recarregar(page)
  await page.waitForTimeout(300)
  const recarregado = await centro(page, 'doc-ponto')
  expect(Math.abs(recarregado.x - depois.x)).toBeLessThan(4)
  expect(Math.abs(recarregado.y - depois.y)).toBeLessThan(4)
})

test('clique duplo amplia o documento e Esc fecha', async ({ page }) => {
  await page.getByTestId('pasta').click()
  await page.waitForTimeout(900)
  const p = await centro(page, 'doc-bilhete')
  await page.mouse.dblclick(p.x, p.y)
  await expect(papel(page, 'doc-bilhete')).toHaveClass(/ampliado/)
  await page.waitForTimeout(900)
  const caixa = await papel(page, 'doc-bilhete').boundingBox()
  expect(caixa!.height).toBeGreaterThan(450)
  await page.keyboard.press('Escape')
  await expect(papel(page, 'doc-bilhete')).not.toHaveClass(/ampliado/)
})
