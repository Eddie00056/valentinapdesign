/* The AI provider — the ONLY file that knows which model answers the chat.

   streamReply({ system, messages, maxTokens, env, signal }) returns an async
   iterable of text pieces, in order, as the model writes them. `messages`
   is the conversation, oldest first: [{ role: "user" | "assistant",
   content: "…" }]. It throws an Error on failure (before or during the
   stream); worker/index.js turns that into the friendly error message.

   To switch to the Claude API later, rewrite only this file: call
   https://api.anthropic.com/v1/messages with stream: true and the
   x-api-key / anthropic-version headers, read env.ANTHROPIC_API_KEY, and
   yield each content_block_delta's delta.text. Nothing else changes.

   Now: Google Gemini, free tier. gemini-3.5-flash-lite is Google's fastest,
   lowest-cost general model, marked stable (docs, 2026-12-15). Set
   GEMINI_MODEL to try another without touching code.

   The free limit (500 requests a day) is counted per model, so when the
   main one is used up, overloaded or refused, BACKUP answers instead. */

const MODEL = "gemini-3.5-flash-lite";
const BACKUP = "gemini-3.1-flash-lite";
const BASE = "https://generativelanguage.googleapis.com/v1beta/models";

export async function* streamReply({ system, messages, maxTokens, env, signal }) {
  if (!env.GEMINI_API_KEY) throw Object.assign(new Error("GEMINI_API_KEY is not set"), { codes: "no key" });
  const ask = (model) => fetch(`${BASE}/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`, {
    method: "POST",
    signal,
    headers: {
      "content-type": "application/json",
      // the key travels in a header, not the URL, so it never shows in logs
      "x-goog-api-key": env.GEMINI_API_KEY,
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: messages.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      })),
      generationConfig: { maxOutputTokens: maxTokens, temperature: 0.6 },
    }),
  });
  let res = await ask(env.GEMINI_MODEL || MODEL);
  let codes = `${res.status}`;
  if (!res.ok) {
    console.warn(`Gemini ${res.status}: using ${BACKUP}`);
    await res.body?.cancel();
    res = await ask(BACKUP);
    codes += `, backup ${res.status}`;
  }
  if (!res.ok || !res.body) {
    const detail = await res.text().catch(() => "");
    const err = new Error(`Gemini ${res.status}: ${detail.slice(0, 300)}`);
    // status codes and Google's one-word reason only: safe to send back
    err.codes = `${codes} ${detail.match(/"status":\s*"([A-Z_]+)"/)?.[1] ?? ""}`.trim();
    throw err;
  }

  // Server-sent events: "data: {json}" lines, one GenerateContentResponse each
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += value;
    let nl;
    while ((nl = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (!line.startsWith("data:")) continue;
      const data = line.slice(5).trim();
      if (!data || data === "[DONE]") continue;
      let chunk;
      try {
        chunk = JSON.parse(data);
      } catch {
        continue;
      }
      if (chunk.error) throw new Error(`Gemini: ${chunk.error.message || "error"}`);
      for (const part of chunk.candidates?.[0]?.content?.parts ?? []) {
        // skip the model's own reasoning, if it sends any
        if (part.text && !part.thought) yield part.text;
      }
    }
  }
}
