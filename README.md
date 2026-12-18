# Tinta & Neblina

Jogo de investigação para navegador. Londres, 1889: o jogador é o examinador (ou a examinadora) de documentos da polícia e resolve cada caso lendo papéis sobre uma mesa, recortando trechos, ligando pistas num quadro e acusando quem, como e por quê.

- **Jogar:** https://tinta-neblina.pages.dev
- **Game Design Document (versão 1.7):** https://claude.ai/artifact/Mb54GU2tWjo5LAkUBgdtYs
- **Protótipo jogável (HTML único):** [`prototipos/prototipo-jogavel.html`](prototipos/prototipo-jogavel.html)

## Estado

Fase 2 do roadmap (MVP jogável) fechada e fase 3 em andamento: ciclos 1 a 3 prontos, a parte de código do ciclo 4 feita e os ciclos 5 e 6 fechados: os cinco casos do Arquivo 1 são jogáveis do começo ao fim, a partir de um menu inicial.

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
- [x] Publicação no Cloudflare Pages: https://tinta-neblina.pages.dev

### Controles

| Ação                     | Mouse                                                     | Teclado       |
| ------------------------ | --------------------------------------------------------- | ------------- |
| Mover documento          | Arrastar                                                  | —             |
| Ler (ampliar) e fechar   | Clique duplo                                              | Enter · Esc   |
| Lupa                     | Clique no escaninho da lupa                               | Segurar Shift |
| Recortar trecho          | Selecionar texto no papel ampliado e clicar em “Recortar” | —             |
| Abrir e fechar o caderno | Aba do caderno                                            | C             |
| Quadro de conexões       | Quadro de cortiça na parede ou botão do caderno           | Q             |
| Arrumar a mesa           | Botão “Arrumar”                                           | R             |
| Telegrama ao inspetor    | Botão “Telegrama”                                         | —             |
| Letra legível, leitura   | Botão “Opções”                                            | —             |
| Som e volumes            | Botão “Opções”                                            | —             |
| Voltar ao menu           | Botão “Menu”                                              | —             |

## Como rodar

Precisa de Node 22.22 ou mais novo (o jsdom dos testes não roda em versões anteriores do Node 22).

```sh
npm install
npm run dev        # abre em http://localhost:5173
```

O jogo abre no menu inicial. Cada caso só abre depois de resolver o anterior. Um caso já liberado abre direto, sem passar pelo menu, com `?caso=<id>`, por exemplo `?caso=a1-c2-chapelaria-marsh`.

| Comando          | O que faz                                                                                                          |
| ---------------- | ------------------------------------------------------------------------------------------------------------------ |
| `npm run build`  | Confere os tipos e gera o site em `dist/`                                                                          |
| `npm test`       | Testes unitários e de componentes (Vitest e Testing Library)                                                       |
| `npm run e2e`    | Testes de ponta a ponta no Chromium, jogando os casos 1, 2, 4 e 5 inteiros, e checagem de acessibilidade com o axe |
| `npm run lint`   | oxlint                                                                                                             |
| `npm run format` | Prettier                                                                                                           |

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
4. Em `referencias`, liste o que fica nos escaninhos: `almanaque-1889`, `horario-de-trens`, `tabela-de-moedas`, `guia-de-carimbos`, `anuario-de-enderecos`, `mapa-do-bairro` ou `fichario-da-delegacia`. Lugares novos entram no mapa (`src/referencias/mapa.ts`); quem reaparece em casos seguintes ganha ficha em `src/referencias/fichario.ts`. Nomes e endereços novos entram no anuário (`src/referencias/anuario.ts`).
5. Se o caso tiver telegrama, declare `telegrama` (`pedido` e `documento`) e marque esse documento com `"local": "telegrama"`.
6. Na letra de mão dos documentos, use `font-family: var(--mao)` (nunca Kalam direto), para a opção “letra legível” funcionar.
7. Rode `npm test` e `npm run e2e`: os testes conferem o schema, se a solução bate com o caso, se cada trecho está marcado no HTML e se cada data escrita nos documentos (“sábado, 9 de março de 1889”) cai mesmo nesse dia da semana, e se nenhum papel transborda o próprio tamanho.

Os roteiros dos 15 casos da temporada 1 estão na seção 9 do GDD.

## Fluxo de trabalho

Cada trabalho vai numa branch própria e entra na `main` por pull request, depois que o CI (lint, tipos, testes, build e Playwright) passa.

## Publicação

O site é estático e está no Cloudflare Pages, em **https://tinta-neblina.pages.dev**. O projeto está ligado a este repositório: cada pull request ganha um endereço de prévia, e cada envio à `main` publica de novo (build `npm run build`, pasta `dist`, variável `NODE_VERSION=22`).
