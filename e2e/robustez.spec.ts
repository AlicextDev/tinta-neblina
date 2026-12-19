import { expect, test } from '@playwright/test'
import { abrirCaso } from './ajuda'

/** Rodada 1 de melhorias: cabeçalhos de segurança e celular em pé. */

test('o site manda a CSP e os outros cabeçalhos de segurança', async ({ page }) => {
  const resposta = await page.goto('/')
  const cabecalhos = resposta!.headers()
  expect(cabecalhos['content-security-policy']).toContain("script-src 'self'")
  expect(cabecalhos['content-security-policy']).toContain("frame-ancestors 'none'")
  expect(cabecalhos['x-content-type-options']).toBe('nosniff')
  expect(cabecalhos['referrer-policy']).toBe('strict-origin-when-cross-origin')
})

test('a neblina do PixiJS funciona com a CSP, sem eval', async ({ page }) => {
  const erros: string[] = []
  page.on('console', (m) => {
    if (m.type() === 'error') erros.push(m.text())
  })
  await abrirCaso(page, 'a1-c1-confeitaria-ashby', [])
  await page.getByTestId('pasta').click()
  await expect(page.locator('.atmosfera canvas')).toHaveCount(1)
  expect(erros.filter((e) => /Content Security Policy|unsafe-eval/i.test(e))).toEqual([])
})

test('no celular em pé, a mesa pede para virar o aparelho', async ({ page }) => {
  await abrirCaso(page, 'a1-c1-confeitaria-ashby', [])
  await page.setViewportSize({ width: 390, height: 844 })
  const aviso = page.getByRole('note', { name: 'Vire o aparelho' })
  await expect(aviso).toBeVisible()
  await expect(page.getByTestId('palco')).toBeHidden()
  await page.setViewportSize({ width: 844, height: 390 })
  await expect(aviso).toBeHidden()
  await expect(page.getByTestId('palco')).toBeVisible()
})
