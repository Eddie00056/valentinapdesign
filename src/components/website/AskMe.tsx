import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import "./ask-me.css";

/* "Ask me anything" — the portfolio's chat assistant (the user,
   2026-12-15). A pill in the corner opens a panel; questions go to
   /api/chat (worker/chat.js) with the page the visitor is on, and the
   reply streams in. Every word of copy comes from assistant/chat-copy.json;
   the case studies (src/data/assistant.ts) named in a reply become links
   under it. Shown on the portfolio homepage and the case studies only.

   Styled from the Website world's own tokens (Website.astro --w-*): Inter,
   the #0c0c0c surface with the 8% white rim the cards use, #969696 body
   copy, 12px card radius, 999px pills. */

type Copy = {
  button: string;
  title: string;
  greeting: string;
  placeholder: string;
  starters: Record<string, string[]>;
  messages: { fallback: string; limit: string; error: string; tooLong: string };
};
type Project = { slug: string; title: string; url: string };
type Msg = { role: "user" | "assistant"; content: string; note?: boolean };

const MAX = 500;
const ERR_MARK = "\u0001ERR";
const RESET_MARK = "\u0001RESET"; // the server restarted the reply
const STORE = "ask-me:v1";

const pathOf = () =>
  typeof location === "undefined"
    ? ""
    : location.pathname.replace(/\/+$/, "") || "/";

function linksIn(text: string, projects: readonly Project[], here: string) {
  const low = text.toLowerCase();
  return projects.filter(
    (p) => p.url !== here && low.includes(p.title.toLowerCase()),
  );
}

export default function AskMe({
  copy,
  projects,
}: {
  copy: Copy;
  projects: readonly Project[];
}) {
  const reduce = useReducedMotion();
  const [here, setHere] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const pill = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const abort = useRef<AbortController | null>(null);

  // the page, and the conversation so far (kept while the visitor moves
  // between case studies, gone with the tab)
  useEffect(() => {
    setHere(pathOf());
    try {
      const saved = JSON.parse(sessionStorage.getItem(STORE) || "null");
      if (Array.isArray(saved)) setMsgs(saved.filter((m: Msg) => !m.note));
    } catch {}
  }, []);
  useEffect(() => {
    if (busy) return;
    try {
      sessionStorage.setItem(
        STORE,
        JSON.stringify(msgs.filter((m) => !m.note)),
      );
    } catch {}
  }, [msgs, busy]);

  const project = projects.find((p) => p.url === here);
  // a case study without its own starters shows the homepage ones
  const starters =
    (project && copy.starters[project.slug]) || copy.starters.home || [];

  // focus the field on open; Escape closes and hands focus back to the pill
  useEffect(() => {
    if (!open) return;
    input.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      setOpen(false);
      pill.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  // keep the newest words in view
  useLayoutEffect(() => {
    const el = log.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [msgs, open]);

  // the field grows with the question, up to four lines
  useLayoutEffect(() => {
    const el = input.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 104)}px`;
  }, [draft, open]);

  useEffect(() => () => abort.current?.abort(), []);

  // start over: stop a reply in flight, clear the log and the saved copy
  function restart() {
    abort.current?.abort();
    setMsgs([]);
    setDraft("");
    try {
      sessionStorage.removeItem(STORE);
    } catch {}
    input.current?.focus();
  }

  async function ask(text: string) {
    const q = text.trim();
    if (!q || busy) return;
    if (q.length > MAX) {
      setMsgs((m) => [
        ...m,
        { role: "assistant", content: copy.messages.tooLong, note: true },
      ]);
      return;
    }
    // only answered questions go back as context: one that failed (its
    // answer is a note, or nothing) is left out, so it isn't asked twice
    const answered = msgs.filter(
      (m, i) =>
        !m.note &&
        (m.role === "assistant" ||
          (msgs[i + 1]?.role === "assistant" && !msgs[i + 1].note)),
    );
    const history: Msg[] = [...answered, { role: "user", content: q }];
    setMsgs([
      ...msgs,
      { role: "user", content: q },
      { role: "assistant", content: "" },
    ]);
    setDraft("");
    setBusy(true);
    const ctrl = new AbortController();
    abort.current = ctrl;
    const fail = (key: keyof Copy["messages"]) =>
      setMsgs((m) => {
        const out = m.slice();
        const last = out[out.length - 1];
        // a reply that broke off is dropped: half a sentence (and a link
        // pulled from it) would read as an answer
        if (last?.role === "assistant") out.pop();
        return [
          ...out,
          { role: "assistant", content: copy.messages[key], note: true },
        ];
      });
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          messages: history.map(({ role, content }) => ({ role, content })),
          page: here,
        }),
        signal: ctrl.signal,
      });
      if (!res.ok || !res.body) {
        const err = await res.json().catch(() => ({}));
        fail(
          err?.error === "limit"
            ? "limit"
            : err?.error === "tooLong"
              ? "tooLong"
              : "error",
        );
        return;
      }
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let text = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        text += value;
        const broken = text.includes(ERR_MARK);
        // after a restart, only the newest attempt counts
        const shown = text.split(ERR_MARK)[0].split(RESET_MARK).pop() ?? "";
        setMsgs((m) => {
          const out = m.slice();
          out[out.length - 1] = { role: "assistant", content: shown };
          return out;
        });
        if (broken) {
          fail("error");
          break;
        }
      }
      if (!text.trim()) fail("error");
    } catch (e) {
      if ((e as Error).name !== "AbortError") fail("error");
    } finally {
      setBusy(false);
      abort.current = null;
      input.current?.focus();
    }
  }

  if (here === null) return null;

  const over = draft.length > MAX;
  const empty = msgs.length === 0;

  return (
    <div className="am">
      <AnimatePresence>
        {open && (
          <motion.section
            key="panel"
            id="am-panel"
            className="am-panel"
            role="dialog"
            aria-modal="false"
            aria-labelledby="am-title"
            initial={
              reduce ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.98 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.98 }}
            transition={{
              duration: reduce ? 0 : 0.22,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <header className="am-head">
              <h2 id="am-title" className="am-title">
                {copy.title}
              </h2>
              <div className="am-tools">
                {!empty && (
                  <button
                    type="button"
                    className="am-x"
                    aria-label="New conversation"
                    title="New conversation"
                    onClick={restart}
                  >
                    <svg viewBox="0 0 16 16" aria-hidden="true">
                      <path d="M13 8a5 5 0 1 1-1.46-3.54" />
                      <path d="M12 2.5v2.5H9.5" />
                    </svg>
                  </button>
                )}
                <button
                  type="button"
                  className="am-x"
                  aria-label="Close"
                  onClick={() => {
                    setOpen(false);
                    pill.current?.focus();
                  }}
                >
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M4 4l8 8M12 4l-8 8" />
                  </svg>
                </button>
              </div>
            </header>

            <div
              className="am-log"
              ref={log}
              role="log"
              aria-live="polite"
              aria-busy={busy}
              aria-relevant="additions text"
            >
              <p className="am-msg is-assistant">{copy.greeting}</p>
              {msgs.map((m, i) => {
                const last = i === msgs.length - 1;
                const links =
                  m.role === "assistant" && !m.note && !(busy && last)
                    ? linksIn(m.content, projects, here)
                    : [];
                return (
                  <div key={i} className={`am-turn is-${m.role}`}>
                    <p
                      className={`am-msg is-${m.role}${m.note ? " is-note" : ""}`}
                    >
                      {m.content}
                      {busy && last && m.role === "assistant" && (
                        // the typing caret — on its own while the first words are on their way
                        <span className="am-caret" aria-hidden="true" />
                      )}
                    </p>
                    {links.length > 0 && (
                      <ul className="am-links">
                        {links.map((p) => (
                          <li key={p.slug}>
                            <a className="am-link" href={p.url}>
                              {p.title}
                              <span aria-hidden="true">→</span>
                            </a>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
              {empty && starters.length > 0 && (
                <ul className="am-starters" aria-label="Suggested questions">
                  {starters.map((s) => (
                    <li key={s}>
                      <button
                        type="button"
                        className="am-starter"
                        onClick={() => ask(s)}
                      >
                        {s}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <form
              className="am-form"
              onSubmit={(e) => {
                e.preventDefault();
                ask(draft);
              }}
            >
              <label className="am-sr" htmlFor="am-input">
                {copy.placeholder}
              </label>
              <textarea
                id="am-input"
                ref={input}
                className="am-input"
                rows={1}
                value={draft}
                placeholder={copy.placeholder}
                aria-describedby={over ? "am-count" : undefined}
                aria-invalid={over || undefined}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  // Enter sends, Shift+Enter is a new line
                  if (
                    e.key === "Enter" &&
                    !e.shiftKey &&
                    !e.nativeEvent.isComposing
                  ) {
                    e.preventDefault();
                    ask(draft);
                  }
                }}
              />
              {draft.length > MAX - 100 && (
                <span
                  id="am-count"
                  className={`am-count${over ? " is-over" : ""}`}
                >
                  {draft.length}/{MAX}
                </span>
              )}
              <button
                type="submit"
                className="am-send"
                aria-label="Send"
                disabled={busy || !draft.trim() || over}
              >
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" />
                </svg>
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      <button
        ref={pill}
        type="button"
        className="am-pill"
        aria-expanded={open}
        aria-controls="am-panel"
        onClick={() => setOpen((o) => !o)}
      >
        {copy.button}
      </button>
    </div>
  );
}
