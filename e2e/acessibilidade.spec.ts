import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

/**
 * Revisão de acessibilidade (ciclo 3): o axe confere as telas principais e
 * não pode achar nenhum problema grave ou crítico.
 */

async function semProblemasGraves(page: Page, tela: string) {
  const { violations } = await new AxeBuilder({ page }).analyze()
  const graves = violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).join(', ')})`)
  expect(graves, `problemas na tela ${tela}`).toEqual([])
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.locator('[data-atalhos="prontos"]').waitFor()
})

test('mesa, pasta aberta e documento ampliado', async ({ page }) => {
  await semProblemasGraves(page, 'mesa fechada')
  await page.getByTestId('pasta').click()
  await expect(page.locator('.papel')).toHaveCount(3)
  await semProblemasGraves(page, 'mesa aberta')
  const papel = page.locator('.papel').first()
  await papel.focus()
  await papel.press('Enter')
  await expect(papel).toHaveClass(/ampliado/)
  await semProblemasGraves(page, 'documento ampliado')
})

test('referências, quadro, relatório e opções', async ({ page }) => {
  await page.getByTestId('pasta').click()
  await page.getByRole('button', { name: 'Almanaque de 1889: consultar' }).click()
  await semProblemasGraves(page, 'almanaque')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Horário de trens: consultar' }).click()
  await semProblemasGraves(page, 'horário de trens')
  await page.keyboard.press('Escape')
  await page.keyboard.press('q')
  await expect(page.getByRole('dialog', { name: 'Quadro de conexões' })).toBeVisible()
  await semProblemasGraves(page, 'quadro')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Fazer acusação' }).click()
  await semProblemasGraves(page, 'relatório')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Opções' }).click()
  await semProblemasGraves(page, 'opções')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Telegrama' }).click()
  await semProblemasGraves(page, 'telegrama')
})
