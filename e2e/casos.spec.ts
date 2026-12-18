import { expect, test } from '@playwright/test'
import { abrirCaso, abrirPasta, escolher, ligar, recortar, semProblemasGraves, tirarTodos } from './ajuda'

/**
 * Ciclos 5 e 6: casos 2 a 5, as referências de cada um, a passagem de um
 * caso para o seguinte e o menu inicial.
 */

const CASOS = [
  { id: 'a1-c1-confeitaria-ashby', titulo: 'O cofre da Confeitaria Ashby' },
  { id: 'a1-c2-chapelaria-marsh', titulo: 'As coroas de chumbo' },
  { id: 'a1-c3-joalheria-ferrand', titulo: 'O anel de vidro' },
  { id: 'a1-c4-rifa-associacao', titulo: 'O relógio da rifa' },
  { id: 'a1-c5-livro-de-cautelas', titulo: 'O livro de cautelas' },
]

const anteriores = (i: number) => CASOS.slice(0, i).map((c) => c.id)

test('o caso 2 só abre depois de resolver o caso 1', async ({ page }) => {
  // Sem o caso 1 resolvido, o atalho ?caso= é ignorado e o jogo abre no menu.
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.goto(`/?caso=${CASOS[1].id}`)
  await expect(page.getByRole('heading', { name: 'Quem assume o gabinete?' })).toBeVisible()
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

test('primeira visita: escolhe examinadora, entra no caso 1 e volta ao menu', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Quem assume o gabinete?' })).toBeVisible()
  await page.getByRole('button', { name: 'Entrar como examinadora' }).click()
  await expect(page.getByTestId('pasta')).toContainText('Caso nº 1')
  await page.getByRole('button', { name: 'Menu' }).click()
  await expect(page.getByRole('heading', { name: /Bem-vinda de volta/ })).toBeVisible()
  // Só o primeiro caso está aberto; os outros esperam o anterior ser resolvido.
  await expect(page.getByRole('button', { name: /^Caso nº 1/ })).toBeEnabled()
  await expect(page.getByRole('button', { name: /^Caso nº 2/ })).toBeDisabled()
  await page.getByRole('button', { name: 'Trocar para examinador' }).click()
  await expect(page.getByRole('heading', { name: /Bem-vindo de volta/ })).toBeVisible()
})

test('caso 4: o mapa dá 25 minutos da Praça do Mercado à Estação Victoria', async ({ page }) => {
  await abrirCaso(page, CASOS[3].id, anteriores(3))
  await page.getByRole('button', { name: 'Mapa do bairro: consultar' }).click()
  const mapa = page.getByRole('dialog', { name: 'Mapa do bairro' })
  await mapa
    .getByRole('combobox', { name: 'Tempo a pé saindo de' })
    .selectOption({ label: 'Praça do Mercado' })
  await expect(mapa.getByRole('row', { name: /Estação Victoria/ })).toContainText('25 min')
  await semProblemasGraves(page, 'mapa do bairro')
})

test('resolve o caso 4 com o canhoto, a rasura e a carta do senhorio', async ({ page }) => {
  test.slow()
  // O servidor do ranking é simulado: guarda o que o jogo mandou e responde com a nota.
  const enviados: unknown[] = []
  await page.route('/api/ranking', (rota) => {
    enviados.push(rota.request().postDataJSON())
    return rota.fulfill({ json: { pontos: 777, lupas: 4, gravada: true } })
  })
  await abrirCaso(page, CASOS[3].id, anteriores(3), 'Lady Ada')
  await abrirPasta(page)
  await tirarTodos(page)
  await recortar(page, 'doc-canhoto', 't-canhoto-pratt')
  await recortar(page, 'doc-pratt', 't-rasura')
  await recortar(page, 'doc-senhorio', 't-despejo')
  await recortar(page, 'doc-passagem', 't-passagem-bell')

  await page.keyboard.press('q')
  await ligar(page, '331 · Sr. Pratt', /^Álibi de Gideon/, 'contradiz ✕')
  await ligar(page, 'Brighton, 16h00', /^Álibi de Martha/, 'confirma ✓')
  await ligar(page, 'despejo se não pagar', /^Motivo de Gideon/, 'explica →')
  await page.keyboard.press('Escape')

  await page.getByRole('button', { name: 'Fazer acusação' }).click()
  await escolher(page, 'Quem cometeu o crime?', 'Gideon Pratt', /331 · Sr\. Pratt/)
  await escolher(page, 'Como foi feito?', 'Rasurou o número do próprio bilhete', /^381/)
  await escolher(page, 'Por quê?', 'Aluguel atrasado', /despejo/)
  await page.getByRole('button', { name: 'Assinar e entregar' }).click()

  const resultado = page.getByRole('dialog', { name: 'Relatório aceito' })
  await expect(resultado).toContainText('✓ O canhoto contradiz o álibi de Pratt')
  await expect(resultado).toContainText('✓ A passagem de trem confirma o álibi da Sra. Bell')
  await expect(resultado).toContainText('✓ A carta do senhorio explica o motivo de Pratt')
  // A nota que vale no ranking é a que o servidor recalcula a partir das respostas.
  await expect(resultado.getByRole('status')).toHaveText('Nota de 777 pontos conferida e enviada ao ranking.')
  expect(enviados).toHaveLength(1)
  expect(enviados[0]).toMatchObject({
    apelido: 'Lady Ada',
    caso: CASOS[3].id,
    entrega: { respostas: { quem: { escolha: 'pratt', prova: 't-canhoto-pratt' } }, tentativa: 1 },
  })
  expect(enviados[0]).not.toHaveProperty('pontos')
  await resultado.getByRole('button', { name: 'Próximo caso: O livro de cautelas' }).click()
  await expect(page.getByTestId('pasta')).toContainText('Caso nº 5')
})

test('caso 5: o fichário traz quatro fichas, e resolver o caso abre o envelope do grou', async ({ page }) => {
  test.slow()
  await abrirCaso(page, CASOS[4].id, anteriores(4))
  await page.getByRole('button', { name: 'Fichário da delegacia: consultar' }).click()
  const fichario = page.getByRole('dialog', { name: 'Fichário da delegacia' })
  await expect(fichario.getByRole('heading', { level: 3 })).toHaveCount(5)
  await expect(fichario).toContainText('Pratt, Gideon')
  await semProblemasGraves(page, 'fichário da delegacia')
  await page.keyboard.press('Escape')

  await abrirPasta(page)
  await tirarTodos(page)
  await recortar(page, 'doc-cabrioles', 't-cabriole')
  await recortar(page, 'doc-vigia', 't-vigia-chave')
  await recortar(page, 'doc-pagina', 't-contas-crane')
  await page.getByRole('button', { name: 'Fazer acusação' }).click()
  await escolher(page, 'Quem cometeu o crime?', 'Hollis Crewe', /22h05/)
  await escolher(page, 'Como foi feito?', 'Entrou com a cópia da chave do senhorio', /22h30/)
  await escolher(page, 'Por quê?', 'Esconder que era o agiota H. Crane', /Contas de H\. Crane/)
  await page.getByRole('button', { name: 'Assinar e entregar' }).click()

  const resultado = page.getByRole('dialog', { name: 'Relatório aceito' })
  await expect(resultado.getByRole('note', { name: 'Envelope do inspetor' })).toContainText(
    'o grou é outra pessoa',
  )
  // O caso 5 fecha o arquivo: não há próximo caso.
  await expect(resultado.getByRole('button', { name: /^Próximo caso/ })).toHaveCount(0)
})
