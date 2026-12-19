import { expect, test } from '@playwright/test'
import { semProblemasGraves } from './ajuda'

/** Ciclo 8: privacidade, créditos e apoio, no rodapé do menu. */

test.describe.configure({ timeout: 90_000 })

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
})

test('privacidade e créditos abrem já na primeira visita, sem problemas de acessibilidade', async ({
  page,
}) => {
  await page.getByRole('button', { name: 'Privacidade' }).click()
  const privacidade = page.getByRole('dialog', { name: 'Privacidade' })
  await expect(privacidade).toContainText('não tem cadastro, cookies, anúncios')
  await semProblemasGraves(page, 'privacidade')
  await page.keyboard.press('Escape')

  await page.getByRole('button', { name: 'Créditos' }).click()
  const creditos = page.getByRole('dialog', { name: 'Créditos' })
  await expect(creditos).toContainText('Special Elite')
  await semProblemasGraves(page, 'créditos')
  await page.keyboard.press('Escape')

  // Sem Pix nem Ko-fi configurados, o link de apoio não aparece.
  await expect(page.getByRole('button', { name: 'Apoiar o jogo' })).toHaveCount(0)
})

test('apaga os dados do ranking no servidor e tira o apelido', async ({ page }) => {
  const apagados: unknown[] = []
  await page.route('/api/ranking', (rota) => {
    if (rota.request().method() !== 'DELETE') return rota.fallback()
    apagados.push(rota.request().postDataJSON())
    return rota.fulfill({ json: { apagado: true } })
  })
  await page.evaluate(() => {
    localStorage.setItem('tinta-neblina:jogador', '7b0e3a52-6f7d-4c1e-9a43-0c2b5f1d8e90')
    localStorage.setItem(
      'tinta-neblina:opcoes',
      JSON.stringify({ state: { tratamento: 'examinadora', apelido: 'Lady Ada' }, version: 4 }),
    )
  })
  await page.reload()
  await page.getByRole('button', { name: 'Privacidade' }).click()
  await page.getByRole('button', { name: 'Apagar meus dados do ranking' }).click()
  await expect(page.getByRole('dialog', { name: 'Privacidade' })).toContainText('saíram do ranking')
  expect(apagados).toEqual([{ jogador: '7b0e3a52-6f7d-4c1e-9a43-0c2b5f1d8e90' }])
  const opcoes = await page.evaluate(() => JSON.parse(localStorage.getItem('tinta-neblina:opcoes')!))
  expect(opcoes.state.apelido).toBeNull()
})

test('apagar tudo pede confirmação e volta à primeira visita', async ({ page }) => {
  await page.route('/api/ranking', (rota) => rota.fulfill({ json: { apagado: true } }))
  await page.getByRole('button', { name: 'Entrar como examinadora' }).click()
  await page.getByRole('button', { name: 'Menu' }).click()
  await page.getByRole('button', { name: 'Privacidade' }).click()
  await page.getByRole('button', { name: 'Apagar tudo, também neste navegador' }).click()
  await page.getByRole('button', { name: 'Confirmar: apagar tudo e recomeçar' }).click()
  await expect(page.getByRole('heading', { name: 'Quem assume o gabinete?' })).toBeVisible()
})
