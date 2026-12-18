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
   GEMINI_MODEL to try another without touching code. */

const MODEL = "gemini-3.5-flash-lite";
const BASE = "https://generativelanguage.googleapis.com/v1beta/models";

export async function* streamReply({ system, messages, maxTokens, env, signal }) {
  if (!env.GEMINI_API_KEY) throw new Error("GEMINI_API_KEY is not set");
  const model = env.GEMINI_MODEL || MODEL;
  const res = await fetch(`${BASE}/${encodeURIComponent(model)}:streamGenerateContent?alt=sse`, {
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
  if (!res.ok || !res.body) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Gemini ${res.status}: ${detail.slice(0, 300)}`);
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
