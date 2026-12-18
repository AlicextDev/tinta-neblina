# Tinta & Neblina

Jogo de investigação para navegador. Londres, 1889: o jogador é o examinador (ou a examinadora) de documentos da polícia e resolve cada caso lendo papéis sobre uma mesa, recortando trechos, ligando pistas num quadro e acusando quem, como e por quê.

- **Jogar:** https://tinta-neblina.pages.dev
- **Game Design Document (versão 1.5):** https://claude.ai/artifact/Mb54GU2tWjo5LAkUBgdtYs
- **Protótipo jogável (HTML único):** [`prototipos/prototipo-jogavel.html`](prototipos/prototipo-jogavel.html)

## Estado

Fase 2 do roadmap (MVP jogável) fechada e fase 3 começada: ciclos 1 a 3 prontos e a parte de código do ciclo 4 feita, com o caso 1 jogável do começo ao fim.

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

## Como rodar

Precisa de Node 22.22 ou mais novo (o jsdom dos testes não roda em versões anteriores do Node 22).

```sh
npm install
npm run dev        # abre em http://localhost:5173
```

| Comando          | O que faz                                                                                             |
| ---------------- | ----------------------------------------------------------------------------------------------------- |
| `npm run build`  | Confere os tipos e gera o site em `dist/`                                                             |
| `npm test`       | Testes unitários e de componentes (Vitest e Testing Library)                                          |
| `npm run e2e`    | Testes de ponta a ponta no Chromium, jogando o caso 1 inteiro, e checagem de acessibilidade com o axe |
| `npm run lint`   | oxlint                                                                                                |
| `npm run format` | Prettier                                                                                              |

## Estrutura

```
casos/<id>/caso.json      dados do caso: suspeitos, documentos, trechos, opções e dicas
casos/<id>/solucao.json   respostas, provas e deduções (no modo ranqueado, só no servidor)
casos/<id>/docs/*.html    frente e verso de cada documento
src/caso/                 schema (Zod), carregamento, pontuação, dicas e relógio
src/estado/               estado do jogo e opções (Zustand, salvo no navegador)
src/mesa/                 a mesa, a escrivaninha, a lupa, a física de mola, o relógio, o telegrama
                          e a atmosfera (neblina e lampião em PixiJS)
src/referencias/          almanaque de 1889 (calculado) e horário de trens
src/caderno/              caderno lateral e recortes
src/quadro/               quadro de conexões e fios
src/relatorio/            relatório de acusação e tela de resultado
e2e/                      testes de ponta a ponta (Playwright)
prototipos/               protótipos em HTML usados para validar o design
```

### Como escrever um caso

1. Crie `casos/<id>/` com `caso.json`, `solucao.json` e os documentos em `docs/`.
2. Marque no HTML cada trecho que pode virar prova com `data-t="t-…"` e declare o mesmo trecho, com o mesmo texto, em `caso.json`.
3. Em `solucao.json`, escreva cada dedução com o texto que aparece no resultado e a solução comentada em `explicacao`. Se outro trecho prova a mesma dedução, liste-o em `alternativas`.
4. Se o caso tiver telegrama, declare `telegrama` (`pedido` e `documento`) e marque esse documento com `"local": "telegrama"`.
5. Na letra de mão dos documentos, use `font-family: var(--mao)` (nunca Kalam direto), para a opção “letra legível” funcionar.
6. Rode `npm test`: o teste confere o schema, se a solução bate com o caso, se cada trecho está marcado no HTML e se cada data escrita nos documentos (“sábado, 9 de março de 1889”) cai mesmo nesse dia da semana.

Os roteiros dos 15 casos da temporada 1 estão na seção 9 do GDD.

## Publicação

O site é estático e está no Cloudflare Pages, em **https://tinta-neblina.pages.dev**. O projeto está ligado a este repositório: cada envio à `main` publica de novo (build `npm run build`, pasta `dist`, variável `NODE_VERSION=22`).
