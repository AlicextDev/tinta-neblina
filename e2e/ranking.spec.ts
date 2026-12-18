import { expect, test } from '@playwright/test'
import { semProblemasGraves } from './ajuda'

/** Ciclo 7: a janela do ranking no menu, com o servidor simulado. */

const LINHAS = [
  { apelido: 'Bia', pontos: 2410, detalhe: 3, voce: false },
  { apelido: 'Lady Ada', pontos: 1830, detalhe: 3, voce: true },
]

test('escolhe apelido, recusa palavrão e mostra o ranking do arquivo e de um caso', async ({ page }) => {
  const pedidos: string[] = []
  await page.route('/api/ranking?*', (rota) => {
    pedidos.push(rota.request().url())
    return rota.fulfill({ json: { linhas: LINHAS } })
  })
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.getByRole('button', { name: 'Entrar como examinadora' }).click()
  await page.getByRole('button', { name: 'Menu' }).click()
  await page.getByRole('button', { name: 'Ranking' }).click()

  const janela = page.getByRole('dialog', { name: 'Ranking' })
  await expect(janela).toContainText('Sem apelido, as notas ficam só neste navegador.')
  const apelido = janela.getByRole('textbox', { name: 'Apelido no ranking' })
  await apelido.fill('M3rda')
  await janela.getByRole('button', { name: 'Guardar' }).click()
  await expect(janela).toContainText('Este apelido não pode entrar no ranking.')
  await apelido.fill('  Lady   Ada ')
  await janela.getByRole('button', { name: 'Guardar' }).click()
  await expect(apelido).toHaveValue('Lady Ada')
  await expect(janela).toContainText('Apelido guardado.')

  const linhas = janela.getByRole('row')
  await expect(linhas).toHaveCount(3)
  await expect(linhas.nth(2)).toContainText('Lady Ada (você)')
  await semProblemasGraves(page, 'ranking')

  await janela
    .getByRole('combobox', { name: 'Mostrar' })
    .selectOption({ label: 'Caso nº 4, O relógio da rifa' })
  await expect(janela.getByRole('columnheader', { name: 'Lupas' })).toBeVisible()
  expect(pedidos.at(-1)).toContain('caso=a1-c4-rifa-associacao')
  // O apelido sobrevive a recarregar a página.
  await page.reload()
  await page.getByRole('button', { name: 'Ranking' }).click()
  await expect(page.getByRole('textbox', { name: 'Apelido no ranking' })).toHaveValue('Lady Ada')
})

test('avisa quando o ranking está fora do ar', async ({ page }) => {
  await page.route('/api/ranking?*', (rota) => rota.fulfill({ status: 503, json: { erro: 'fora' } }))
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.getByRole('button', { name: 'Entrar como examinador', exact: true }).click()
  await page.getByRole('button', { name: 'Menu' }).click()
  await page.getByRole('button', { name: 'Ranking' }).click()
  await expect(page.getByRole('dialog', { name: 'Ranking' })).toContainText('O ranking está fora do ar.')
})
