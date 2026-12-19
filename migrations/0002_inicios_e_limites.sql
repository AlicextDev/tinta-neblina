-- Melhorias, rodada 2: o servidor anota quando cada partida ranqueada começa
-- e limita quantos pedidos um mesmo endereço faz por hora.

-- Começo de cada partida ranqueada. A nota usa o relógio do servidor, não o do navegador.
CREATE TABLE IF NOT EXISTS inicios (
  id TEXT PRIMARY KEY,
  jogador TEXT NOT NULL,
  caso TEXT NOT NULL,
  criado_em INTEGER NOT NULL,
  usado INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS inicios_por_data ON inicios (criado_em);

-- Pedidos por hora de cada endereço. A chave é um resumo (SHA-256) do IP com a hora:
-- o IP em si nunca é guardado, e cada linha some na hora seguinte.
CREATE TABLE IF NOT EXISTS limites (
  chave TEXT NOT NULL,
  janela INTEGER NOT NULL,
  contagem INTEGER NOT NULL,
  PRIMARY KEY (chave, janela)
);
