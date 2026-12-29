CREATE TABLE users (
  id            TEXT PRIMARY KEY,
  username      TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at    INTEGER NOT NULL
);
-- Quién está dentro: la web con una cookie y cada APK con su propia llave. Solo se guarda su huella.
CREATE TABLE keys (
  id         TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind       TEXT NOT NULL CHECK (kind IN ('web','app')),
  label      TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  last_seen  INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX keys_user ON keys(user_id);
-- Histórico: solo crece. `seq` es el orden de llegada y sirve de cursor para los dispositivos.
CREATE TABLE ops (
  seq        INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  id         TEXT NOT NULL,
  device     TEXT NOT NULL,
  entity_id  TEXT NOT NULL,
  body       TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE (user_id, id)
);
CREATE INDEX ops_user_seq ON ops(user_id, seq);
-- Resultado de aplicar las operaciones: se puede reconstruir entero a partir de `ops`.
CREATE TABLE records (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  id      TEXT NOT NULL,
  entity  TEXT NOT NULL,
  body    TEXT NOT NULL,
  PRIMARY KEY (user_id, id)
) WITHOUT ROWID;
