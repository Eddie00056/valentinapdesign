/* What visitors type into the chat, kept so the owner can see what people
   ask and where the answers fall short. Written by chat.js, read on
   /chat-review through /api/chat-log, which is owner-only in both
   directions. Never stores who asked — see migrations/0004_chat_log.sql. */

const KEEP_MS = 180 * 24 * 3600 * 1000;
const VERDICTS = ["", "good", "bad"];

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

let ready = false;
async function table(db) {
  if (ready) return;
  await db
    .prepare(
      "CREATE TABLE IF NOT EXISTS chat_log (id TEXT PRIMARY KEY, at INTEGER NOT NULL, page TEXT NOT NULL, turn INTEGER NOT NULL, " +
        "question TEXT NOT NULL, answer TEXT NOT NULL DEFAULT '', outcome TEXT NOT NULL, verdict TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '')",
    )
    .run();
  await db.prepare("CREATE INDEX IF NOT EXISTS chat_log_at ON chat_log (at)").run();
  ready = true;
}

/* a visitor's own email or phone number is theirs, not ours to keep */
const scrub = (s) =>
  s.replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, "[email]").replace(/\+?\d[\d\s().-]{7,}\d/g, "[number]");

/* never throws: a log that fails must not cost the visitor their answer */
export async function logChat(env, { page, turn, question, answer = "", outcome }) {
  try {
    await table(env.DB);
    await env.DB.prepare("INSERT INTO chat_log (id, at, page, turn, question, answer, outcome) VALUES (?, ?, ?, ?, ?, ?, ?)")
      .bind(crypto.randomUUID(), Date.now(), page, turn, scrub(question), answer, outcome)
      .run();
    if (Math.random() < 0.05) await env.DB.prepare("DELETE FROM chat_log WHERE at < ?").bind(Date.now() - KEEP_MS).run();
  } catch (err) {
    console.error("chat log:", err);
  }
}

export async function chatLog(req, env, owner, readJson) {
  if (!owner) return json({ error: "owner only" }, 403);
  await table(env.DB);

  if (req.method === "GET") {
    const { results } = await env.DB.prepare("SELECT * FROM chat_log ORDER BY at DESC LIMIT 1000").all();
    return json({ rows: results });
  }
  if (req.method === "PUT") {
    const b = await readJson(req);
    if (!b || typeof b.id !== "string" || !VERDICTS.includes(b.verdict)) return json({ error: "bad body" }, 400);
    const note = typeof b.note === "string" ? b.note.trim().slice(0, 1000) : "";
    await env.DB.prepare("UPDATE chat_log SET verdict = ?, note = ? WHERE id = ?").bind(b.verdict, note, b.id).run();
    return json({ ok: true });
  }
  return json({ error: "bad method" }, 405);
}
