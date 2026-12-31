-- Rutas grabadas al correr, aparte de los demás datos porque ocupan mucho más. Su identificador es el de la serie a la que pertenecen.
-- `body` es nulo si se ha borrado: así se enteran los demás dispositivos. `at` lo pone el dispositivo y decide cuál vale; `seq` numera los cambios de cada cuenta.
CREATE TABLE routes (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  id      TEXT NOT NULL,
  body    TEXT,
  at      INTEGER NOT NULL,
  seq     INTEGER NOT NULL,
  PRIMARY KEY (user_id, id)
) WITHOUT ROWID;
CREATE UNIQUE INDEX routes_seq ON routes(user_id, seq);
