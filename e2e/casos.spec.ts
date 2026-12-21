import { expect, test } from '@playwright/test'
import {
  abrirCaso,
  abrirPasta,
  escolher,
  ligar,
  papel,
  recortar,
  semProblemasGraves,
  tirarTodos,
} from './ajuda'

/**
 * Ciclos 5, 6, 9, 10 e 11: casos 2 a 10, as referências de cada um, a passagem de um
 * caso para o seguinte e o menu inicial.
 */

const CASOS = [
  { id: 'a1-c1-confeitaria-ashby', titulo: 'O cofre da Confeitaria Ashby' },
  { id: 'a1-c2-chapelaria-marsh', titulo: 'As coroas de chumbo' },
  { id: 'a1-c3-joalheria-ferrand', titulo: 'O anel de vidro' },
  { id: 'a1-c4-rifa-associacao', titulo: 'O relógio da rifa' },
  { id: 'a1-c5-livro-de-cautelas', titulo: 'O livro de cautelas' },
  { id: 'a2-c6-cheque-fane', titulo: 'O cheque de cinco libras', papeis: 2 },
  { id: 'a2-c7-noivado-desfeito', titulo: 'O noivado desfeito', papeis: 2 },
  { id: 'a2-c8-prataria-belgrave', titulo: 'A prataria de Belgrave', papeis: 2 },
  { id: 'a2-c9-cartas-abertas', titulo: 'As cartas abertas', papeis: 2 },
  { id: 'a2-c10-preco-do-silencio', titulo: 'O preço do silêncio', papeis: 2 },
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

for (const [i, { id, titulo, papeis }] of CASOS.entries()) {
  test(`${titulo}: todo papel cabe no próprio tamanho`, async ({ page }) => {
    await abrirCaso(
      page,
      id,
      CASOS.slice(0, i).map((c) => c.id),
    )
    await abrirPasta(page, papeis)
    await tirarTodos(page)
    await page.getByRole('button', { name: 'Telegrama' }).click()
    await expect(page.getByRole('dialog', { name: 'Telegrama ao inspetor' })).toBeVisible()
    const mandar = page.getByRole('button', { name: 'Mandar telegrama' })
    if (await mandar.isVisible()) await mandar.click()
    else await page.keyboard.press('Escape')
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
  await expect(page.getByRole('button', { name: /^Caso nº 1 / })).toBeEnabled()
  await expect(page.getByRole('button', { name: /^Caso nº 2 / })).toBeDisabled()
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
  // O servidor anota o começo da partida quando a pasta abre; o registro volta junto com a nota.
  const INICIO = '9d8c7b6a-5f4e-4d3c-8b2a-190817263544'
  const inicios: unknown[] = []
  await page.route('/api/inicio', (rota) => {
    inicios.push(rota.request().postDataJSON())
    return rota.fulfill({ json: { inicio: INICIO } })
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
    inicio: INICIO,
  })
  expect(inicios).toEqual([{ jogador: expect.any(String), caso: CASOS[3].id }])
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
  // O caso 5 fecha o Arquivo 1; o próximo abre o Arquivo 2.
  await resultado.getByRole('button', { name: 'Próximo caso: O cheque de cinco libras' }).click()
  await expect(page.getByTestId('pasta')).toContainText('Caso nº 6')
})

test('caso 6: a lâmpada revela o raspado e o verso do comprovante mostra o bilhete de O. F.', async ({
  page,
}) => {
  test.slow()
  await abrirCaso(page, CASOS[5].id, anteriores(5))
  await abrirPasta(page, 2)
  const raspado = papel(page, 'doc-cheque').locator('[data-t="t-raspado"]')
  const corDoRaspado = () => raspado.evaluate((el) => getComputedStyle(el).color)

  // À luz do dia o “cinco” raspado não aparece; sob a lâmpada, sim.
  expect(await corDoRaspado()).toBe('rgba(0, 0, 0, 0)')
  await page.getByRole('button', { name: 'Acender a lâmpada de exame' }).click()
  await expect(page.getByTestId('lampada')).toHaveClass(/acesa/)
  expect(await corDoRaspado()).not.toBe('rgba(0, 0, 0, 0)')
  await semProblemasGraves(page, 'mesa sob a lâmpada')
  await page.keyboard.press('l')
  await expect(page.getByTestId('lampada')).not.toHaveClass(/acesa/)

  // O comprovante tem verso: clique direito vira, V desvira.
  await tirarTodos(page)
  const banco = papel(page, 'doc-banco')
  await expect(banco).toHaveAttribute('aria-label', /frente.*V ou clique direito para virar/)
  await banco.click({ button: 'right' })
  await expect(banco).toContainText('ao meu mensageiro. O. F.')
  await banco.press('v')
  await expect(banco).toContainText('envelope fechado')
  await expect(banco).not.toContainText('ao meu mensageiro')
  // No toque não há clique direito nem tecla: o canto dobrado é um botão que também vira o papel.
  // (Aqui outro papel cobre o canto, então o botão é usado pelo teclado.)
  const virar = page.getByRole('button', { name: 'Virar Comprovante do Banco Holloway' })
  await virar.press('Enter')
  await expect(banco).toContainText('ao meu mensageiro. O. F.')
  await virar.press('Enter')
  await expect(banco).toContainText('envelope fechado')

  // O fichário já traz Crewe preso e a ficha do grou trocou de título.
  await page.getByRole('button', { name: 'Fichário da delegacia: consultar' }).click()
  const fichario = page.getByRole('dialog', { name: 'Fichário da delegacia' })
  await expect(fichario).toContainText('Crewe, Hollis')
  await expect(fichario).toContainText('O grou: quem cobra depois de Crewe?')
  await page.keyboard.press('Escape')

  await page.getByRole('button', { name: 'Tabela de tintas: consultar' }).click()
  const tabela = page.getByRole('dialog', { name: 'Tabela de tintas' })
  await expect(tabela).toContainText('Anilina violeta')
  await semProblemasGraves(page, 'tabela de tintas')
  await page.keyboard.press('Escape')
})

test('resolve o caso 6 com o recibo, o cheque sob a lâmpada e o cartão do grou', async ({ page }) => {
  test.slow()
  await abrirCaso(page, CASOS[5].id, anteriores(5))
  await abrirPasta(page, 2)
  await tirarTodos(page)
  await page.keyboard.press('l')
  await recortar(page, 'doc-cheque', 't-quenta')
  await page.keyboard.press('l')
  await recortar(page, 'doc-recibo', 't-recibo')
  await recortar(page, 'doc-cartao', 't-juros')
  await recortar(page, 'doc-canhoto', 't-canhoto')
  await recortar(page, 'doc-banco', 't-envelope')

  await page.keyboard.press('q')
  await ligar(page, 'um cheque de £5', /^Álibi de Odile/, 'contradiz ✕')
  await ligar(page, /^£5 \(cinco libras\)/, /^Álibi de Harold/, 'confirma ✓')
  await ligar(page, 'envelope fechado', /^Álibi de Toby/, 'confirma ✓')
  await page.keyboard.press('Escape')

  await page.getByRole('button', { name: 'Fazer acusação' }).click()
  await escolher(page, 'Quem cometeu o crime?', 'Odile Fane', /um cheque de £5/)
  await escolher(page, 'Como foi feito?', 'Raspou “cinco”', /^quenta/)
  await escolher(page, 'Por quê?', 'Pagar os juros devidos ao grou', /Quarenta e cinco/)
  await page.getByRole('button', { name: 'Assinar e entregar' }).click()

  const resultado = page.getByRole('dialog', { name: 'Relatório aceito' })
  await expect(resultado).toContainText('✓ O recibo de Mme Fane contradiz o álibi dela')
  await expect(resultado).toContainText('✓ O canhoto confirma o álibi de Pike')
  await expect(resultado).toContainText('✓ O comprovante do banco confirma o álibi de Toby')
})

test('caso 7: a lâmpada revela as linhas lavadas da carta de amor', async ({ page }) => {
  test.slow()
  await abrirCaso(page, CASOS[6].id, anteriores(6))
  await abrirPasta(page, 2)
  const prima = papel(page, 'doc-carta').locator('[data-t="t-prima"]')
  const cor = () => prima.evaluate((el) => getComputedStyle(el).color)
  const selecionavel = () => prima.evaluate((el) => getComputedStyle(el).userSelect)

  // À luz do dia as linhas lavadas não aparecem nem se selecionam; sob a lâmpada, sim.
  expect(await cor()).toBe('rgba(0, 0, 0, 0)')
  expect(await selecionavel()).toBe('none')
  await page.keyboard.press('l')
  await expect(page.getByTestId('lampada')).toHaveClass(/acesa/)
  expect(await cor()).not.toBe('rgba(0, 0, 0, 0)')
  expect(await selecionavel()).not.toBe('none')
  await semProblemasGraves(page, 'carta lavada sob a lâmpada')
  await page.keyboard.press('l')

  await page.getByRole('button', { name: 'Tabela de tintas: consultar' }).click()
  await expect(page.getByRole('dialog', { name: 'Tabela de tintas' })).toContainText('Escrita lavada')
  await page.keyboard.press('Escape')
})

test('resolve o caso 7 com a carta lavada, o livro da governanta e a carta de Beatrice', async ({ page }) => {
  test.slow()
  await abrirCaso(page, CASOS[6].id, anteriores(6))
  await abrirPasta(page, 2)
  await tirarTodos(page)
  await page.keyboard.press('l')
  await recortar(page, 'doc-carta', 't-prima')
  await recortar(page, 'doc-carta', 't-lavada')
  await page.keyboard.press('l')
  await recortar(page, 'doc-chegadas', 't-durrant')
  await recortar(page, 'doc-governanta', 't-folga')
  await recortar(page, 'doc-amiga', 't-yorkshire')

  await page.keyboard.press('q')
  await ligar(page, 'Querida prima Bea', /^Álibi de Beatrice/, 'contradiz ✕')
  await ligar(page, 'Capitão M. Durrant', /^Álibi de Miles/, 'confirma ✓')
  await ligar(page, 'Mabel Ince, folga', /^Álibi de Mabel/, 'confirma ✓')
  await page.keyboard.press('Escape')

  await page.getByRole('button', { name: 'Fazer acusação' }).click()
  await escolher(page, 'Quem cometeu o crime?', 'Beatrice Ashcombe', /Querida prima Bea/)
  await escolher(page, 'Como foi feito?', 'Lavou uma carta verdadeira', /4 de setembro de 1888/)
  await escolher(page, 'Por quê?', 'Não ser mandada para Yorkshire', /Se a Clara casar/)
  await page.getByRole('button', { name: 'Assinar e entregar' }).click()

  const resultado = page.getByRole('dialog', { name: 'Relatório aceito' })
  await expect(resultado).toContainText('✓ A carta lavada contradiz o álibi de Beatrice')
  await expect(resultado).toContainText('✓ A lista de chegadas confirma o álibi de Durrant')
  await expect(resultado).toContainText('✓ O livro da governanta confirma o álibi de Mabel')
  await resultado.getByRole('button', { name: 'Próximo caso: A prataria de Belgrave' }).click()
  await expect(page.getByTestId('pasta')).toContainText('Caso nº 8')
})

test('resolve o caso 8 com a tinta invisível entre as linhas e mostra o P.S. do inspetor', async ({
  page,
}) => {
  test.slow()
  await abrirCaso(page, CASOS[7].id, anteriores(7))
  await abrirPasta(page, 2)
  const pecas = papel(page, 'doc-carta').locator('[data-t="t-pecas"]')
  expect(await pecas.evaluate((el) => getComputedStyle(el).color)).toBe('rgba(0, 0, 0, 0)')

  await tirarTodos(page)
  await page.keyboard.press('l')
  expect(await pecas.evaluate((el) => getComputedStyle(el).color)).not.toBe('rgba(0, 0, 0, 0)')
  await recortar(page, 'doc-carta', 't-pecas')
  await recortar(page, 'doc-carta', 't-instrucao')
  await page.keyboard.press('l')
  await recortar(page, 'doc-recados', 't-farmacia')
  await recortar(page, 'doc-banco', 't-coyle')
  await recortar(page, 'doc-sanatorio', 't-trinta')

  // A cautela da copeira tem verso: a pista falsa se desfaz nele.
  const cautela = papel(page, 'doc-cautela')
  await page.getByRole('button', { name: 'Virar Cautela de penhor de Ivy Sproule' }).press('Enter')
  await expect(cautela).toContainText('gravada E.S. 1841')

  await page.getByRole('button', { name: 'Abrir o quadro de conexões', exact: true }).click()
  await ligar(page, 'nº 14— a nº 17—', /^Álibi de Agatha/, 'contradiz ✕')
  await ligar(page, 'Farmácia Bell', /^Álibi de Ned/, 'confirma ✓')
  await ligar(page, 'depositado por L. Coyle', /^Álibi de Lucius/, 'confirma ✓')
  await page.keyboard.press('Escape')

  await page.getByRole('button', { name: 'Fazer acusação' }).click()
  await escolher(page, 'Quem cometeu o crime?', 'Sra. Agatha Thrale', /nº 14— a nº 17—/)
  await escolher(page, 'Como foi feito?', 'Escreveu as instruções', /porta da área/)
  await escolher(page, 'Por quê?', 'Pagar o sanatório do sobrinho', /atrasado em £30/)
  await page.getByRole('button', { name: 'Assinar e entregar' }).click()

  const resultado = page.getByRole('dialog', { name: 'Relatório aceito' })
  await expect(resultado).toContainText('✓ As linhas invisíveis contradizem o álibi da Sra. Thrale')
  await expect(resultado).toContainText('✓ O livro de recados confirma o álibi de Ned')
  await expect(resultado).toContainText('✓ O comprovante do banco confirma o álibi de Coyle')
  await expect(resultado.getByRole('note', { name: 'P.S. do inspetor' })).toContainText(
    'Desta vez pedem £200',
  )
})

test('caso 9: sob a lâmpada a cola nova brilha por cima do carimbo de chegada', async ({ page }) => {
  await abrirCaso(page, CASOS[8].id, anteriores(8))
  await abrirPasta(page, 2)
  const cola = papel(page, 'doc-fenwick').locator('.cola.fresca')
  const brilho = () => cola.evaluate((el) => getComputedStyle(el).boxShadow)
  expect(await brilho()).toBe('none')
  await page.keyboard.press('l')
  expect(await brilho()).not.toBe('none')
  // A cola fica numa camada acima do carimbo: foi passada depois de a carta chegar.
  const camadas = await papel(page, 'doc-fenwick').evaluate((p) => {
    const z = (sel: string) => Number(getComputedStyle(p.querySelector(sel)!).zIndex) || 0
    return { cola: z('.cola.fresca'), carimbo: z('.carimbo-postal.chegada') }
  })
  expect(camadas.cola).toBeGreaterThan(camadas.carimbo)
})

test('resolve o caso 9 com a cola, o livro do telégrafo e a cobrança', async ({ page }) => {
  test.slow()
  await abrirCaso(page, CASOS[8].id, anteriores(8))
  await abrirPasta(page, 2)
  await tirarTodos(page)
  await recortar(page, 'doc-fenwick', 't-chegada')
  await recortar(page, 'doc-restante', 't-restante')
  await recortar(page, 'doc-telegrafo', 't-alfie')
  await recortar(page, 'doc-horario', 't-sacos')
  await recortar(page, 'doc-cobranca', 't-dezoito')

  // O recibo das botas tem verso: a pista falsa se desfaz nele.
  await page.getByRole('button', { name: 'Virar Recibo das botas de Alfie' }).press('Enter')
  await expect(papel(page, 'doc-botas')).toContainText('gorjetas guardadas desde maio')

  await page.getByRole('button', { name: 'Abrir o quadro de conexões', exact: true }).click()
  await ligar(page, 'MAYFAIR 6.30 AM 30 JY 89', /^Álibi de Walter/, 'confirma ✓')
  await ligar(page, 'Posta-restante: fica no balcão', /^Álibi de Percy/, 'confirma ✓')
  await ligar(page, 'saída 6h35 · volta 7h05', /^Álibi de Harriet/, 'contradiz ✕')
  await page.keyboard.press('Escape')

  await page.getByRole('button', { name: 'Fazer acusação' }).click()
  await escolher(page, 'Quem cometeu o crime?', 'Sra. Harriet Moss', /saída 6h35/)
  await escolher(page, 'Como foi feito?', 'Abria as cartas na agência', /MAYFAIR 6.30 AM/)
  await escolher(page, 'Por quê?', 'Pagar a dívida da loja do marido', /£18 em atraso/)
  await page.getByRole('button', { name: 'Assinar e entregar' }).click()

  const resultado = page.getByRole('dialog', { name: 'Relatório aceito' })
  await expect(resultado).toContainText('✓ O livro do telégrafo contradiz o álibi da Sra. Moss')
  await expect(resultado).toContainText('✓ A carta de posta-restante nunca foi ao carteiro')
  await expect(resultado.getByRole('note', { name: 'P.S. do inspetor' })).toContainText(
    'aberta antes de ser postada',
  )
})

test('resolve o caso 10, fecha o Arquivo 2 e mostra o recorte de jornal', async ({ page }) => {
  test.slow()
  await abrirCaso(page, CASOS[9].id, anteriores(9))
  await abrirPasta(page, 2)
  const instrucoes = papel(page, 'doc-anonima').locator('[data-t="t-instrucoes"]')
  expect(await instrucoes.evaluate((el) => getComputedStyle(el).color)).toBe('rgba(0, 0, 0, 0)')

  await tirarTodos(page)
  await page.keyboard.press('l')
  await recortar(page, 'doc-anonima', 't-instrucoes')
  await page.keyboard.press('l')
  await recortar(page, 'doc-policial', 't-luvas')
  await recortar(page, 'doc-portaria', 't-portaria')
  await recortar(page, 'doc-clube', 't-clube')
  await recortar(page, 'doc-fianca', 't-fianca')
  await recortar(page, 'doc-vapores', 't-passagem')

  await page.getByRole('button', { name: 'Abrir o quadro de conexões', exact: true }).click()
  await ligar(page, 'Sr. Dunne não compareceu', /^Álibi de Ellery/, 'contradiz ✕')
  await ligar(page, 'Capitão M. Durrant, das 15h às 18h', /^Álibi de Miles/, 'confirma ✓')
  await ligar(page, 'assinou às 16h', /^Álibi de Odile/, 'confirma ✓')
  await page.keyboard.press('Escape')

  await page.getByRole('button', { name: 'Fazer acusação' }).click()
  await escolher(page, 'Quem cometeu o crime?', 'Ellery Dunne', /não compareceu/)
  await escolher(page, 'Como foi feito?', 'Escreveu as instruções em tinta invisível', /£200 em notas usadas/)
  await escolher(page, 'Por quê?', 'Pagar a passagem para Nova York', /Nova York/)
  await page.getByRole('button', { name: 'Assinar e entregar' }).click()

  const resultado = page.getByRole('dialog', { name: 'Relatório aceito' })
  await expect(resultado).toContainText('✓ O livro da portaria contradiz o álibi de Dunne')
  await expect(resultado.getByRole('note', { name: 'P.S. do inspetor' })).toContainText(
    'Perguntem a ela o que é o grou.',
  )
  await expect(resultado.getByRole('note', { name: 'Recorte de jornal' })).toContainText(
    'o vapor Gaivota parte de Wapping para Lisboa',
  )
  await semProblemasGraves(page, 'resultado do caso 10')
})
