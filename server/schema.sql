CREATE TABLE IF NOT EXISTS scores (
  game TEXT NOT NULL, day TEXT NOT NULL, player TEXT NOT NULL,
  name TEXT NOT NULL, score INTEGER NOT NULL, stage INTEGER NOT NULL,
  cleared INTEGER NOT NULL, hard INTEGER NOT NULL, created INTEGER NOT NULL,
  PRIMARY KEY (game, day, player)
);
CREATE INDEX IF NOT EXISTS scores_board ON scores (game, day, score DESC, created);
