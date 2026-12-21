# Tinta & Neblina

Jogo de investigação para navegador. Londres, 1889: o jogador é o examinador (ou a examinadora) de documentos da polícia e resolve cada caso lendo papéis sobre uma mesa, recortando trechos, ligando pistas num quadro e acusando quem, como e por quê.

- **Jogar:** https://tinta-neblina.pages.dev
- **Game Design Document (versão 1.10):** https://claude.ai/artifact/Mb54GU2tWjo5LAkUBgdtYs
- **Protótipo jogável (HTML único):** [`prototipos/prototipo-jogavel.html`](prototipos/prototipo-jogavel.html)

## Estado

Fase 2 do roadmap (MVP jogável) fechada e fase 3 em andamento: ciclos 1 a 3 prontos, a parte de código do ciclo 4 feita e os ciclos 5 e 6 fechados: os cinco casos do Arquivo 1 são jogáveis do começo ao fim, a partir de um menu inicial. O ciclo 7 trouxe o ranking (Cloudflare Pages Functions e D1), o ciclo 8, a privacidade, os créditos e o apoio ao jogo, o ciclo 9 abriu o Arquivo 2 com a lâmpada de exame, o verso dos papéis e o caso 6, o ciclo 10 trouxe os casos 7 e 8, com a escrita lavada e a tinta invisível entre as linhas, e o ciclo 11 fechou o Arquivo 2 com os casos 9 e 10 e deixou o quadro pronto para os retratos encomendados.

- [x] Projeto com Vite, React e TypeScript, lint, formatação, testes e CI
- [x] Formato do caso em Zod e caso 1 (Confeitaria Ashby) em JSON, com os documentos em HTML
- [x] Pontuação da seção 5.1 do GDD como função pura, com testes
- [x] Mesa: pasta, escaninhos, papéis com mola, arrastar, empilhar, ampliar, arrumar e progresso salvo no navegador
- [x] Ciclo 1: lupa de 280 px, envelopes de dica (grátis no tutorial), almanaque de 1889 e horário de trens
- [x] Ciclo 2: caderno lateral (recortes, suspeitos, notas), recortar trecho e quadro de conexões
- [x] Ciclo 3: relatório de acusação com provas, duas tentativas e tela de resultado
- [x] Neblina e luz do lampião em PixiJS, revisão de acessibilidade (painel de Opções e teste do axe)
- [x] Ciclo 4: relógio de bolso com prazo e bônus de tempo, modo relaxado e telegrama ao inspetor
- [ ] Ciclo 4: teste com 10 pessoas e ajustes de pontuação
- [x] Ciclo 5: casos 2 (As coroas de chumbo) e 3 (O anel de vidro), tabela de moedas, guia de carimbos e anuário de endereços
- [x] Ciclo 5: resolver um caso libera o seguinte; som ambiente e efeitos com Web Audio, com volumes nas Opções
- [ ] Ciclo 5: retratos do Arquivo 1 (encomenda)
- [x] Ciclo 6: casos 4 (O relógio da rifa) e 5 (O livro de cautelas), mapa do bairro e fichário da delegacia
- [x] Ciclo 6: menu inicial com escolha entre examinador e examinadora, lista de casos e fichário
- [x] Ciclo 7: ranking com apelido, nota recalculada no servidor e janela no menu
- [ ] Ciclo 7: teste do Arquivo 1 inteiro com jogadores
- [x] Ciclo 8: política de privacidade, créditos e apoio por Pix
- [ ] Ciclo 8: chave Pix
- [x] Ciclo 9: lâmpada de exame, tabela de tintas, verso dos documentos e caso 6 (O cheque de cinco libras)
- [x] Ciclo 10: escrita lavada e tinta invisível entre as linhas; casos 7 (O noivado desfeito) e 8 (A prataria de Belgrave)
- [x] Ciclo 11: cola fresca sob a lâmpada; casos 9 (As cartas abertas) e 10 (O preço do silêncio), que fecha o Arquivo 2; retratos dos suspeitos no quadro, lidos de `retratos/` (os arquivos chegam com a encomenda)
- [x] Publicação no Cloudflare Pages: https://tinta-neblina.pages.dev

### Controles

| Ação                         | Mouse                                                      | Teclado            |
| ---------------------------- | ---------------------------------------------------------- | ------------------ |
| Mover documento              | Arrastar                                                   | —                  |
| Ler (ampliar) e fechar       | Clique duplo                                               | Enter · Esc        |
| Lupa                         | Clique no escaninho da lupa                                | Segurar Shift      |
| Lâmpada de exame (Arquivo 2) | Clique no escaninho da lâmpada                             | L                  |
| Virar o papel (verso)        | Canto dobrado do papel (toque ou clique) ou clique direito | V no papel em foco |
| Recortar trecho              | Selecionar texto no papel ampliado e clicar em “Recortar”  | —                  |
| Abrir e fechar o caderno     | Aba do caderno                                             | C                  |
| Quadro de conexões           | Quadro de cortiça na parede ou botão do caderno            | Q                  |
| Arrumar a mesa               | Botão “Arrumar”                                            | R                  |
| Telegrama ao inspetor        | Botão “Telegrama”                                          | —                  |
| Letra legível, leitura       | Botão “Opções”                                             | —                  |
| Som e volumes                | Botão “Opções”                                             | —                  |
| Voltar ao menu               | Botão “Menu”                                               | —                  |

## Como rodar

Precisa de Node 22.22 ou mais novo (o jsdom dos testes não roda em versões anteriores do Node 22).

```sh
npm install
npm run dev        # abre em http://localhost:5173
```

O jogo abre no menu inicial. Cada caso só abre depois de resolver o anterior. Um caso já liberado abre direto, sem passar pelo menu, com `?caso=<id>`, por exemplo `?caso=a1-c2-chapelaria-marsh`.

| Comando          | O que faz                                                                                                                          |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `npm run build`  | Confere os tipos e gera o site em `dist/`                                                                                          |
| `npm test`       | Testes unitários e de componentes (Vitest e Testing Library)                                                                       |
| `npm run e2e`    | Testes de ponta a ponta no Chromium, jogando os casos 1, 2, 4, 5, 6, 7, 8, 9 e 10 inteiros, e checagem de acessibilidade com o axe |
| `npm run lint`   | oxlint                                                                                                                             |
| `npm run format` | Prettier                                                                                                                           |

## Estrutura

```
casos/<id>/caso.json      dados do caso: suspeitos, documentos, trechos, opções e dicas
casos/<id>/solucao.json   respostas, provas e deduções (no modo ranqueado, só no servidor)
casos/<id>/docs/*.html    frente e verso de cada documento
src/caso/                 schema (Zod), carregamento, pontuação, dicas e relógio
src/estado/               estado do jogo, opções e progresso entre casos (Zustand, salvo no navegador)
src/mesa/                 a mesa, a escrivaninha, a lupa, a física de mola, o relógio, o telegrama
                          e a atmosfera (neblina e lampião em PixiJS)
src/referencias/          almanaque de 1889 (calculado), horário de trens, tabela de moedas,
                          guia de carimbos postais, anuário de endereços, mapa do bairro
                          e fichário da delegacia
src/menu/                 menu inicial: examinador ou examinadora, casos do arquivo e fichário
src/ranking/              ranking: apelido com filtro, conferência da nota no servidor, consultas ao D1
                          e a janela do menu
functions/api/ranking.ts  função da Cloudflare Pages em /api/ranking (POST grava, GET lista)
migrations/               tabelas do banco D1 do ranking
src/sobre/                privacidade, créditos e apoio (Pix com QR code; dados em apoio.ts)
src/som/                  som ambiente e efeitos sintetizados com Web Audio (sem arquivos de áudio)
src/caderno/              caderno lateral e recortes
src/quadro/               quadro de conexões e fios
src/relatorio/            relatório de acusação e tela de resultado
e2e/                      testes de ponta a ponta (Playwright)
prototipos/               protótipos em HTML usados para validar o design
```

### Como escrever um caso

1. Crie `casos/<id>/` com `caso.json`, `solucao.json` e os documentos em `docs/`.
2. Marque no HTML cada trecho que pode virar prova com `data-t="t-…"` e declare o mesmo trecho, com o mesmo texto, em `caso.json`.
3. Em `solucao.json`, escreva cada dedução com o texto que aparece no resultado e a solução comentada em `explicacao`. No último caso de um arquivo, `gancho` traz o envelope que o inspetor manda no fim. Se outro trecho prova a mesma dedução, liste-o em `alternativas`.
4. Em `referencias`, liste o que fica nos escaninhos: `almanaque-1889`, `horario-de-trens`, `tabela-de-moedas`, `guia-de-carimbos`, `anuario-de-enderecos`, `mapa-do-bairro`, `fichario-da-delegacia` ou `tabela-de-tintas`. Lugares novos entram no mapa (`src/referencias/mapa.ts`); quem reaparece em casos seguintes ganha ficha em `src/referencias/fichario.ts`. Nomes e endereços novos entram no anuário (`src/referencias/anuario.ts`).
5. Acrescente o caso em `src/ranking/gabarito.ts`, para o servidor do ranking conhecer a solução; um teste avisa se faltar.
6. Se o caso tiver telegrama, declare `telegrama` (`pedido` e `documento`) e marque esse documento com `"local": "telegrama"`.
7. Documento com dois lados: aponte `verso` para o segundo HTML; os trechos podem ficar em qualquer lado, e a dica vira o papel para o lado certo.
8. Para a lâmpada de exame (só nos casos com `"lampada"` em `ferramentas`), use as classes `uv` (tinta invisível, some de dia), `raspado` (escrita raspada, some de dia) e `anilina` (tinta violeta; com `disfarcada`, quase preta de dia). Sob a lâmpada, as três brilham.
9. Na letra de mão dos documentos, use `font-family: var(--mao)` (nunca Kalam direto), para a opção “letra legível” funcionar.
10. Rode `npm test` e `npm run e2e`: os testes conferem o schema, se a solução bate com o caso, se cada trecho está marcado no HTML e se cada data escrita nos documentos (“sábado, 9 de março de 1889”) cai mesmo nesse dia da semana, e se nenhum papel transborda o próprio tamanho. Frente e verso são conferidos juntos.

Os roteiros dos 15 casos da temporada 1 estão na seção 9 do GDD.

## Fluxo de trabalho

Cada trabalho vai numa branch própria e entra na `main` por pull request, depois que o CI (lint, tipos, testes, build e Playwright) passa.

## Publicação

O jogo está no Cloudflare Pages, no plano gratuito, em **https://tinta-neblina.pages.dev**. O beta sai nesse endereço, sem domínio próprio; um domínio pode ser ligado depois sem mudar nada no jogo. O projeto está ligado a este repositório: cada pull request ganha um endereço de prévia, e cada envio à `main` publica de novo (build `npm run build`, pasta `dist`, variável `NODE_VERSION=22`).

Os cabeçalhos de segurança ficam em `public/_headers`: a política de conteúdo (CSP) só deixa carregar o que vem do próprio site. O `vite preview` lê o mesmo arquivo, então os testes de ponta a ponta rodam com a CSP ligada; um recurso de fora (fonte, script, imagem) precisa entrar ali. A imagem de prévia para redes sociais é `public/previa.jpg` (1200 × 630).

### Ranking

`/api/ranking` é uma função da Cloudflare Pages com o banco D1 ligado como `DB`. O navegador manda as respostas, as ligações, as dicas e o tempo do relatório resolvido, e a função recalcula a nota com a mesma `pontuar` do jogo; uma nota inventada no navegador não entra. Sem o banco ligado (em `npm run dev`, por exemplo), a função não existe ou responde 503, e o jogo mostra “O ranking está fora do ar”. As migrações do banco ficam em `migrations/` e são aplicadas em ordem com `npx wrangler d1 execute tinta-neblina --remote --file migrations/<arquivo>.sql`.

O tempo também é conferido no servidor. Quando a pasta de um caso com relógio abre (e há apelido), o navegador chama `/api/inicio` e guarda o registro que recebe. A nota manda esse registro de volta, e o tempo que vale é o menor entre o do navegador e o do servidor. Cada registro vale uma nota, e um relatório entregue em menos de 20 segundos não entra. Cada endereço tem limite de pedidos por hora (60 inícios, 30 notas, 10 pedidos de apagar). O servidor guarda só um resumo do IP com a hora, nunca o IP.

### Apoio ao jogo

Os dados do Pix (chave aleatória, nome e cidade como estão no banco) ficam em `PIX`, em `src/sobre/apoio.ts`. Enquanto estiver `null`, o link “Apoiar o jogo” não aparece no menu nem na tela de resultado.
