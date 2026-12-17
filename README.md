# Tinta & Neblina

Jogo de investigação para navegador. Londres, 1889: o jogador é o examinador (ou a examinadora) de documentos da polícia e resolve cada caso lendo papéis sobre uma mesa, recortando trechos, ligando pistas num quadro e acusando quem, como e por quê.

- **Game Design Document (versão 1.0):** https://claude.ai/artifact/Mb54GU2tWjo5LAkUBgdtYs
- **Protótipo jogável (HTML único):** [`prototipos/prototipo-jogavel.html`](prototipos/prototipo-jogavel.html)

## Estado

Fase 2 do roadmap (MVP jogável), passos 1 a 3 começados:

- [x] Projeto com Vite, React e TypeScript, lint, formatação, testes e CI
- [x] Formato do caso em Zod e caso 1 (Confeitaria Ashby) em JSON, com os documentos em HTML
- [x] Pontuação da seção 5.1 do GDD como função pura, com testes
- [x] Mesa: pasta, escaninhos, papéis com mola, arrastar, empilhar, ampliar, arrumar e progresso salvo no navegador
- [ ] Lupa, dicas e referências (almanaque, horário de trens)
- [ ] Caderno, recortes, quadro de conexões e relatório de acusação
- [ ] Publicação no Cloudflare Pages

## Como rodar

Precisa de Node 22.

```sh
npm install
npm run dev        # abre em http://localhost:5173
```

| Comando          | O que faz                                                     |
| ---------------- | ------------------------------------------------------------- |
| `npm run build`  | Confere os tipos e gera o site em `dist/`                     |
| `npm test`       | Testes unitários (pontuação e validação dos casos)            |
| `npm run e2e`    | Testes de ponta a ponta no Chromium, jogando a mesa do caso 1 |
| `npm run lint`   | oxlint                                                        |
| `npm run format` | Prettier                                                      |

## Estrutura

```
casos/<id>/caso.json      dados do caso: suspeitos, documentos, trechos, opções e dicas
casos/<id>/solucao.json   respostas, provas e deduções (no modo ranqueado, só no servidor)
casos/<id>/docs/*.html    frente e verso de cada documento
src/caso/                 schema (Zod), carregamento e pontuação
src/estado/               estado do jogo (Zustand, salvo no navegador)
src/mesa/                 a mesa de investigação e a física de mola dos papéis
e2e/                      testes de ponta a ponta (Playwright)
prototipos/               protótipos em HTML usados para validar o design
```

### Como escrever um caso

1. Crie `casos/<id>/` com `caso.json`, `solucao.json` e os documentos em `docs/`.
2. Marque no HTML cada trecho que pode virar prova com `data-t="t-…"` e declare o mesmo trecho, com o mesmo texto, em `caso.json`.
3. Rode `npm test`: o teste confere o schema, se a solução bate com o caso e se cada trecho está marcado no HTML.

Os roteiros dos 15 casos da temporada 1 estão na seção 9 do GDD.

## Publicação

O site é estático e vai para o Cloudflare Pages: comando de build `npm run build`, pasta de saída `dist`. Para ligar, crie um projeto no painel do Cloudflare Pages conectado a este repositório.
