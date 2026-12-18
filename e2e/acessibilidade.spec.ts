import { expect, test } from '@playwright/test'
import { recarregar, semProblemasGraves } from './ajuda'

/**
 * Revisão de acessibilidade (ciclo 3): o axe confere as telas principais e
 * não pode achar nenhum problema grave ou crítico.
 */

// O axe é lento: cada teste o roda em várias telas.
test.describe.configure({ timeout: 90_000 })

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await recarregar(page)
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

test('menu inicial, lista de casos e fichário', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await semProblemasGraves(page, 'menu da primeira visita')
  await page.getByRole('button', { name: 'Entrar como examinadora' }).click()
  await page.getByRole('button', { name: 'Menu' }).click()
  await semProblemasGraves(page, 'menu com a lista de casos')
  await page.getByRole('button', { name: 'Fichário da delegacia' }).click()
  await expect(page.getByRole('dialog', { name: 'Fichário da delegacia' })).toBeVisible()
  await semProblemasGraves(page, 'fichário no menu')
})
