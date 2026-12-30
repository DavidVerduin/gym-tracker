-- Quien ya estaba en el servidor pasa a administrarlo.
ALTER TABLE users ADD COLUMN admin INTEGER NOT NULL DEFAULT 0 CHECK (admin IN (0,1));
ALTER TABLE users ADD COLUMN blocked_at INTEGER;
UPDATE users SET admin=1 WHERE id=(SELECT id FROM users ORDER BY created_at, id LIMIT 1);
-- Cuándo se puso la contraseña por última vez en ese dispositivo: administrar pide que sea hace poco.
ALTER TABLE keys ADD COLUMN confirmed_at INTEGER NOT NULL DEFAULT 0;
-- Enlaces de un solo uso: para crear una cuenta o, con `user_id`, para ponerle otra contraseña a esa. Se borran al usarlos. Solo se guarda la huella del código.
CREATE TABLE invites (
  id         TEXT PRIMARY KEY,
  code_hash  TEXT NOT NULL UNIQUE,
  user_id    TEXT UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  note       TEXT NOT NULL,
  created_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
