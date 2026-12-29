-- Fotos de ejercicios propios. Van en la base para que entren en las copias. Las del catálogo no: se descargan aparte y se pueden volver a bajar.
CREATE TABLE photos (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  id TEXT NOT NULL,
  body BLOB NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, id)
) STRICT;
