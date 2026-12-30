-- Questions typed into the "Ask Valentina" chat, and the replies.
--
-- Read only by the owner, on /chat-review (worker/chat-log.js). Nothing here
-- identifies a visitor: no IP, no hash of one, no cookie. Emails and phone
-- numbers are blanked before saving, and rows go after 180 days.
-- outcome: answered | fallback (nothing in the files) | error | limit | stopped
-- verdict: the owner's own call, good | bad, empty until reviewed
CREATE TABLE IF NOT EXISTS chat_log (
  id         TEXT    PRIMARY KEY,
  at         INTEGER NOT NULL,
  page       TEXT    NOT NULL,
  turn       INTEGER NOT NULL,
  question   TEXT    NOT NULL,
  answer     TEXT    NOT NULL DEFAULT '',
  outcome    TEXT    NOT NULL,
  verdict    TEXT    NOT NULL DEFAULT '',
  note       TEXT    NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS chat_log_at ON chat_log (at);
