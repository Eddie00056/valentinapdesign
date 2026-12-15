-- The chat assistant's hourly limit (worker/chat.js): one row per visitor
-- per hour, the visitor a SHA-256 of their IP (never the IP). chat.js also
-- creates this on first use, so applying the migration is optional.
CREATE TABLE IF NOT EXISTS chat_rate (
  visitor TEXT    NOT NULL,
  hour    INTEGER NOT NULL,
  n       INTEGER NOT NULL,
  PRIMARY KEY (visitor, hour)
);
