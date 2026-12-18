-- Ranking do Tinta & Neblina (GDD 10): um jogador por navegador, a melhor nota de cada caso.
CREATE TABLE IF NOT EXISTS jogadores (
  id TEXT PRIMARY KEY,
  apelido TEXT NOT NULL,
  atualizado_em INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS notas (
  jogador TEXT NOT NULL REFERENCES jogadores (id),
  caso TEXT NOT NULL,
  pontos INTEGER NOT NULL,
  lupas INTEGER NOT NULL,
  criado_em INTEGER NOT NULL,
  PRIMARY KEY (jogador, caso)
);

CREATE INDEX IF NOT EXISTS notas_por_caso ON notas (caso, pontos DESC);
