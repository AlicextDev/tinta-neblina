import { expect, test } from '@playwright/test'
import { abrirCaso, abrirPasta, escolher, ligar, recortar, semProblemasGraves, tirarTodos } from './ajuda'

/**
 * Ciclo 5: casos 2 e 3, com a tabela de moedas, o guia de carimbos e o
 * anuário de endereços, e a passagem de um caso para o seguinte.
 */

const CASOS = [
  { id: 'a1-c1-confeitaria-ashby', titulo: 'O cofre da Confeitaria Ashby' },
  { id: 'a1-c2-chapelaria-marsh', titulo: 'As coroas de chumbo' },
  { id: 'a1-c3-joalheria-ferrand', titulo: 'O anel de vidro' },
]

test('o caso 2 só abre depois de resolver o caso 1', async ({ page }) => {
  await abrirCaso(page, CASOS[1].id, [])
  await expect(page.getByTestId('pasta')).toContainText('Caso nº 1')
  await abrirCaso(page, CASOS[1].id, [CASOS[0].id])
  await expect(page.getByTestId('pasta')).toContainText('Caso nº 2')
})

for (const [i, { id, titulo }] of CASOS.entries()) {
  test(`${titulo}: todo papel cabe no próprio tamanho`, async ({ page }) => {
    await abrirCaso(
      page,
      id,
      CASOS.slice(0, i).map((c) => c.id),
    )
    await abrirPasta(page)
    await tirarTodos(page)
    await page.getByRole('button', { name: 'Telegrama' }).click()
    await page.getByRole('button', { name: 'Mandar telegrama' }).click()
    const estouros = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('[data-doc] .pg > div')]
        .filter((d) => d.scrollHeight > d.clientHeight + 1 || d.scrollWidth > d.clientWidth + 1)
        .map(
          (d) => `${d.closest<HTMLElement>('[data-doc]')!.dataset.doc}: ${d.scrollWidth}×${d.scrollHeight}`,
        ),
    )
    expect(estouros).toEqual([])
  })
}

test('caso 2: a tabela de moedas mostra que não houve coroa em 1883', async ({ page }) => {
  await abrirCaso(page, CASOS[1].id, [CASOS[0].id])
  await page.getByRole('button', { name: 'Tabela de moedas: consultar' }).click()
  const janela = page.getByRole('dialog', { name: 'Tabela de moedas' })
  await expect(janela.getByRole('row', { name: /Coroa 5s prata/ })).toContainText('nenhuma de 1848 a 1886')
  await semProblemasGraves(page, 'tabela de moedas')
})

test('caso 3: o anuário acha o número 4 da Rua das Tílias e o guia lê o carimbo', async ({ page }) => {
  await abrirCaso(page, CASOS[2].id, [CASOS[0].id, CASOS[1].id])
  await page.getByRole('button', { name: 'Anuário de endereços: consultar' }).click()
  const anuario = page.getByRole('dialog', { name: 'Anuário de endereços' })
  await anuario.getByRole('searchbox', { name: 'Procurar nome, rua ou ofício' }).fill('tilias')
  await expect(anuario.getByRole('listitem').filter({ hasText: /^4/ })).toContainText('Voss, Madame C.')
  await semProblemasGraves(page, 'anuário')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Guia de carimbos postais: consultar' }).click()
  const guia = page.getByRole('dialog', { name: 'Guia de carimbos postais' })
  await expect(guia).toContainText('O carimbo diz de onde ela saiu')
  await semProblemasGraves(page, 'guia de carimbos')
})

test('resolve o caso 2 com o relógio correndo e passa ao caso 3', async ({ page }) => {
  test.slow()
  await abrirCaso(page, CASOS[1].id, [CASOS[0].id])
  await abrirPasta(page)
  await expect(page.getByTestId('relogio')).toBeVisible()
  await tirarTodos(page)
  await recortar(page, 'doc-cautela', 't-penhorante')
  await recortar(page, 'doc-cautela', 't-cautela-sallow')
  await recortar(page, 'doc-banco', 't-ano-1883')
  await recortar(page, 'doc-bilhete-hc', 't-moeda-boa')
  await recortar(page, 'doc-bath', 't-ficou-bath')

  await page.keyboard.press('q')
  await ligar(page, '1 cartola Marsh', /^Álibi de Victor/, 'contradiz ✕')
  await ligar(page, 'estou aqui para as águas', /^Álibi de Ambrose/, 'confirma ✓')
  await page.keyboard.press('Escape')

  await page.getByRole('button', { name: 'Fazer acusação' }).click()
  await escolher(page, 'Quem cometeu o crime?', 'Victor Sallow', /^V\. Sallow/)
  await escolher(page, 'Como foi feito?', 'Pagou com moedas falsas usando o nome de outro cliente', /1883/)
  await escolher(page, 'Por quê?', 'Trocar moeda falsa por dinheiro de verdade', /moeda boa/)
  await page.getByRole('button', { name: 'Assinar e entregar' }).click()

  const resultado = page.getByRole('dialog', { name: 'Relatório aceito' })
  await expect(resultado).toContainText('✓ A cautela da Wexley contradiz o álibi de Sallow')
  await expect(resultado).toContainText('✗ A nota na margem do livro confirma o álibi de Nell')
  // Com o relógio quase cheio, o bônus de tempo fica perto de 150.
  await expect(resultado.getByRole('row', { name: /Bônus de tempo/ })).toContainText(/14\d|150/)
  await resultado.getByRole('button', { name: 'Próximo caso: O anel de vidro' }).click()
  await expect(page.getByTestId('pasta')).toContainText('Caso nº 3')
})
