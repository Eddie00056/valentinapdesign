import { markResults } from "../../../assistant/metrics.mjs";
import { Fragment, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent as KeyEvt } from "react";
import { AnimatePresence, motion, useReducedMotion, type Variants } from "motion/react";
import SantaSkate from "./SantaSkate.tsx";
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

// links: false — the written answer gets no case-study links under it,
// though it names projects (the user, 2026-12-17, on "Tell me about
// yourself": "don't attach the link to fractional shares")
// next: the follow-ups this answer leads to (the walkthrough: one per project)
// show: a prototype drawn under the written answer (src/data/assistant.ts)
type Chip = { q: string; a: string; links?: boolean; show?: string; next?: string[] };
type Tab = { name: string; chips: Chip[] };
type Copy = {
  button: string;
  title: string;
  badge: string; /* the tag after the title, "Beta" */
  greeting: string;
  placeholder: string;
  /* the suggested questions: tabs in order, each with its chips and the
     exact answer a chip shows (no AI involved). A case study's own tab, if
     it has one, comes first on that page. */
  tabs: Tab[];
  projectTabs?: Record<string, Tab>;
  /* what a designer would ask next about each project, best first: shown
     after an answer about it (the user, 2026-12-30). One with a written
     answer in projectTabs shows that; the rest go to the AI. */
  followUps?: Record<string, string[]>;
  getInTouch: { label: string; href: string };
  messages: { fallback: string; limit: string; error: string; tooLong: string };
};
type Project = { slug: string; title: string; link?: string; url: string };
type Prototype = { slug: string; title: string; url: string; project?: string; still?: string };
type Kind = keyof Copy["messages"];
type Msg = { role: "user" | "assistant"; content: string; note?: Kind | true };

// questions match whatever the case and punctuation
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const FOLLOW_UPS = 3;
/* every answer types itself in at a reading pace, each word fading in
   (ask-me.css .am-w). The user, 2026-12-30: "type and motion it, it just
   appear really fast" (it was 22ms a word, and only the written answers).
   A breath after each sentence, a longer one between paragraphs. */
const WORD_MS = 48;
const SENTENCE_MS = 170;
const PARAGRAPH_MS = 280;
const SETTLE_MS = 420; // the last word's fade, before what follows the answer
/* a beat of "Thinking" before an answer (the user, 2026-12-17: "before
   giving out an answer there needs to be a slight delay and a little
   indicator that the system is thinking"): a written answer waits this
   long, a typed one shows nothing sooner than MIN_THINK_MS */
const THINK_MS = 900;
const MIN_THINK_MS = 700;

const MAX = 500;
const ERR_MARK = "\u0001ERR";
const RESET_MARK = "\u0001RESET"; // the server restarted the reply
const STORE = "ask-me:v3";
/* "1" while the side panel is open, so it stays open from page to page (the
   user, 2026-12-17: "once open and i switch pages it should stay open at
   all times"). Read before first paint by Website.astro's head script,
   which sets html.am-open + html.am-restore so the page is already pushed. */
const OPEN = "ask-me:open";
const SIDE = "(min-width: 641px)";
// power4.inOut, the morph's and the slide's curve
const IN_OUT = [0.86, 0, 0.07, 1] as const;

const pathOf = () =>
  typeof location === "undefined"
    ? ""
    : location.pathname.replace(/\/+$/, "") || "/";

/* the model ends a reply about something specific with "SHOW: <slug>". The
   line is never read out: it's cut here, half-arrived or whole, and the
   prototype it names is drawn under the reply. */
function splitShow(content: string) {
  const text = content.replace(/(^|\n)\s*S(H(O(W(\s*:.*)?)?)?)?\s*$/, "").trimEnd();
  const slug = content.slice(text.length).match(/SHOW\s*:\s*([a-z0-9-]+)/)?.[1] ?? null;
  return { text, slug };
}

/* a prototype's gallery clip, opening the live one in a new tab so the
   conversation stays where it is. Reduced motion keeps the poster. */
function ShowCard({ p, still }: { p: Prototype; still: boolean }) {
  return (
    <a className="am-show" href={p.url} target="_blank" rel="noopener">
      <span className="am-show-media">
        {p.still || still ? (
          <img src={p.still ?? `/thumbs/${p.slug}.webp`} alt="" />
        ) : (
          <video src={`/thumbs/${p.slug}.mp4`} poster={`/thumbs/${p.slug}.webp`} autoPlay muted loop playsInline aria-hidden="true" />
        )}
      </span>
      <span className="am-show-line">
        {p.title}
        <span className="am-show-go">
          Try it <span aria-hidden="true">↗</span>
        </span>
      </span>
    </a>
  );
}

/* key metrics are marked **like this**, in the written answers and by the
   model, and set in bold (the user, 2026-12-30: "highlight the key metrics
   and #'s, steps etc it moved"). A mark still arriving reads as open. */
function marked(t: string) {
  return markResults(t.replace(/(^|[^*])\*$/, "$1"))
    .split("**")
    .map((s: string, i: number) => (i % 2 ? <strong key={i}>{s}</strong> : s));
}

/* an answer as paragraphs of words, bold decided on the whole text so far */
type Word = { w: string; b: boolean };
function wordsOf(text: string): Word[][] {
  return text
    .split(/\n\s*\n|\n/)
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => {
      const out: Word[] = [];
      let open = true; // the next piece starts a new word
      markResults(t.replace(/(^|[^*])\*$/, "$1"))
        .split("**")
        .forEach((part: string, i: number) => {
          for (const bit of part.split(/(\s+)/)) {
            if (!bit) continue;
            if (/^\s+$/.test(bit)) open = true;
            else if (open || i % 2) {
              out.push({ w: bit, b: i % 2 === 1 });
              open = false;
            } else out[out.length - 1].w += bit; // "**7**." keeps its full stop
          }
        });
      return out;
    });
}
/* how long to rest after the nth word of an answer */
function restAfter(paras: Word[][], n: number) {
  for (const p of paras) {
    if (n < p.length) return /[.?!]["”)]?$/.test(p[n - 1]?.w ?? "") ? SENTENCE_MS : WORD_MS;
    if (n === p.length) return PARAGRAPH_MS;
    n -= p.length;
  }
  return WORD_MS;
}

function linksIn(text: string, projects: readonly Project[], here: string) {
  const low = text.toLowerCase();
  return projects.filter(
    (p) => p.url !== here && low.includes(p.title.toLowerCase()),
  );
}

// the model sometimes ends a reply on a case study's bare name, as if
// that were the link; the link chip under the reply does that job
function trimTrailingName(text: string, projects: readonly Project[]) {
  const names = projects.map((p) => p.title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
  // nor a closing line that points at the case study (the user, 2026-12-30:
  // "very odd at the end"): the link and the prototype are right under it
  text = text.replace(/(?<=[.?!*])\s*(?:The full story is|You can (?:read|see|find)|Read|See|Take a look)\b[^.?!\n]*case study[^.?!\n]*[.!]?\s*$/i, "");
  return text.replace(new RegExp(`(?<=[.?!])\\s*\\[?(?:the\\s+)?(?:${names})\\]?\\.?\\s*$`, "i"), "");
}

export default function AskMe({
  copy,
  projects,
  prototypes,
}: {
  copy: Copy;
  projects: readonly Project[];
  prototypes: readonly Prototype[];
}) {
  const reduce = useReducedMotion();
  const [here, setHere] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  // true from a page load that found the panel open, until it is shown
  const restoring = useRef(
    typeof document !== "undefined" &&
      document.documentElement.classList.contains("am-restore"),
  );
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const pill = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const abort = useRef<AbortController | null>(null);
  const reveal = useRef<number | null>(null);
  // the answer being typed in: all that has arrived, and whether that's all
  const typed = useRef({ text: "", done: false });
  const [shown, setShown] = useState(0); // its words on screen
  const follows = useRef(true); // the log stays on the newest words
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [tab, setTab] = useState(0);

  // the page, and the conversation so far (kept while the visitor moves
  // between case studies, gone with the tab)
  useEffect(() => {
    setHere(pathOf());
    try {
      const saved = JSON.parse(sessionStorage.getItem(STORE) || "null");
      if (Array.isArray(saved)) {
        // a chip's answer is shown as it reads today, not as it read when it
        // was asked: edits to chat-copy.json show up in saved conversations
        const all = [...copy.tabs, ...Object.values(copy.projectTabs ?? {})].flatMap((t) => t.chips);
        const kept: Msg[] = saved.filter((m: Msg) => !m.note);
        setMsgs(
          kept.map((m, i) => {
            const q = kept[i - 1];
            const chip = m.role === "assistant" && q?.role === "user" ? all.find((c) => norm(c.q) === norm(q.content)) : null;
            return chip ? { ...m, content: chip.a } : m;
          }),
        );
      }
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

  // the same three tabs on every page: no extra tab for the case study
  // you're on (the user, 2026-12-17: "when on the page of a specific
  // project no need to add a new tab"). projectTabs' answers stay in
  // chat-copy.json for the AI to use on typed questions.
  const tabs: Tab[] = copy.tabs;
  const asked = new Set(msgs.filter((m) => m.role === "user").map((m) => norm(m.content)));
  const chipFor = (text: string) => {
    const n = norm(text);
    for (const [t, tb] of tabs.entries()) {
      const chip = tb.chips.find((c) => norm(c.q) === n);
      if (chip) return { t, chip };
    }
    // a project's written answers, reached from its follow-ups
    for (const tb of Object.values(copy.projectTabs ?? {})) {
      const chip = tb.chips.find((c) => norm(c.q) === n);
      if (chip) return { t: 0, chip };
    }
    return null;
  };
  /* the project an answer was about: the question's own list, then the
     prototype shown, then the one project it names. None when it names
     several ("Tell me about yourself"), so those keep the general chips. */
  function projectOf(q: string, a: Msg) {
    const lists = Object.entries(copy.followUps ?? {});
    const own = lists.find(([, qs]) => qs.some((x) => norm(x) === norm(q)))?.[0];
    if (own) return own;
    const slug = chipFor(q)?.chip.show ?? splitShow(a.content).slug;
    const shown = prototypes.find((p) => p.slug === slug)?.project;
    if (shown) return shown;
    const text = norm(`${q} ${a.content}`);
    const names: Record<string, RegExp> = {
      "order-entry": /order entry|questrade pro/,
      "fractional-shares": /fractional/,
      edgemobile: /edge ?mobile/,
      "level-2": /level 2/,
    };
    const named = Object.keys(names).filter((k) => names[k].test(text));
    return named.length === 1 ? named[0] : null;
  }
  // after an answer about a project: that project's unasked questions first.
  // Otherwise, unasked chips from the same tab, then the tabs after it
  function nextChips(fromTab: number, project: string | null, own?: string[]) {
    // the answer just gave the numbers: asking for the end result waits
    const told = (lastMsg?.content.match(/\*\*[^*]+\*\*/g)?.length ?? 0) >= 2;
    const later = (q: string) => (told && /end result/i.test(q) ? 1 : 0);
    const out: { q: string }[] = (own ?? (project ? (copy.followUps?.[project] ?? []) : []))
      .filter((q) => !asked.has(norm(q)))
      .sort((a, b) => later(a) - later(b))
      .slice(0, FOLLOW_UPS)
      .map((q) => ({ q }));
    for (let k = 0; k < tabs.length && out.length < FOLLOW_UPS; k++) {
      for (const c of tabs[(fromTab + k) % tabs.length].chips) {
        if (out.length < FOLLOW_UPS && !asked.has(norm(c.q))) out.push(c);
      }
    }
    return out;
  }

  /* the header's ValentinaLLM button (SiteHeader, homepage-topbar branch)
     opens the chat too: it sends ask-me:toggle and hears ask-me:state back.
     html.has-ask-me tells it the chat is here, so it only shows then. Where
     it's on screen, the corner pill steps aside (ask-me.css). */
  useEffect(() => {
    const html = document.documentElement;
    html.classList.add("has-ask-me");
    const onToggle = () => setOpen((o) => !o);
    window.addEventListener("ask-me:toggle", onToggle);
    return () => {
      html.classList.remove("has-ask-me");
      window.removeEventListener("ask-me:toggle", onToggle);
    };
  }, []);
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("ask-me:state", { detail: { open } }));
    // html.am-open: the page makes room for the side panel (ask-me.css)
    const html = document.documentElement;
    // a restored page keeps its room until the panel is back
    if (!open && restoring.current) return;
    // closing: the header pill stays hidden until the panel has folded back
    // into it (onExitComplete)
    if (!open && html.classList.contains("am-open")) {
      html.classList.add("am-morphing");
      // the pill fades back in (0.12s, valentina-llm.css) just as the folded
      // panel, now in its exact shape, fades out (0.52s on, 0.08s): a
      // cross-fade in place. Without the morph it's back at once.
      const back = window.matchMedia("(min-width: 1024px)").matches && !reduce ? 490 : 0;
      window.setTimeout(() => html.classList.remove("am-morphing"), back);
    }
    html.classList.toggle("am-open", open);
    try {
      if (open && window.matchMedia(SIDE).matches) sessionStorage.setItem(OPEN, "1");
      else if (!open) sessionStorage.removeItem(OPEN);
    } catch {}
  }, [open]);
  // the panel was open on the last page: show it at once, no slide
  useEffect(() => {
    if (restoring.current) setOpen(true);
  }, []);
  useEffect(() => {
    if (!open || !restoring.current) return;
    const id = requestAnimationFrame(() => {
      restoring.current = false;
      document.documentElement.classList.remove("am-restore");
    });
    return () => cancelAnimationFrame(id);
  }, [open]);

  // whichever opener is on screen: the header button, else the corner pill
  const opener = () => {
    const head = document.querySelector<HTMLElement>(".vllm");
    return head && head.offsetParent ? head : pill.current;
  };
  // from 641px the panel is a full-height side panel: it slides in from the
  // right edge, in step with the page making room (ask-me.css)
  const side =
    typeof window !== "undefined" && window.matchMedia("(min-width: 641px)").matches;

  // The morph, desktop (≥1024) only (the user, 2026-12-17: "morph from the
  // button to the side panel", then their spec — a container morph on
  // clip-path: inset(… round …)): the panel opens out of the header's Ask
  // Valentina pill and folds back into it. Its clip is four edges and a
  // radius, each a CSS variable (--ct --cr --cb --cl --crad, ask-me.css), so
  // the vertical unfold can trail the horizontal by 0.04s. From the pill's
  // exact box, round its ends, to the open card: inset(10 10 10 0 round 20),
  // on screen. Measured each render in the panel's own px (screen ÷ the
  // desktop zoom), the page's push added back, so the close meets the pill
  // where it sits once the page is back in place. With no pill on screen it
  // grows from a 32px circle on the close button.
  const desk =
    typeof window !== "undefined" && window.matchMedia("(min-width: 1024px)").matches;
  type Shape = { t: string; r: string; b: string; l: string; rad: string };
  const pillHome = useRef<{ l: number; t: number; r: number; b: number; vw: number } | null>(null);
  const pillShape = (): Shape | null => {
    if (!desk || reduce) return null;
    const html = document.documentElement;
    const z = parseFloat(getComputedStyle(html).getPropertyValue("--zoom")) || 1;
    const push = (parseFloat(getComputedStyle(document.body).marginRight) || 0) * z;
    const vw = html.clientWidth; // the window, whatever the page's push
    const vh = window.innerHeight;
    const pw = 420; // the panel's on-screen width (--am-side)
    const px = (n: number) => `${(n / z).toFixed(2)}px`;
    const b = opener()?.getBoundingClientRect();
    let box = b && b.width ? { l: b.left + push, t: b.top, r: b.right + push, b: b.bottom } : null;
    // where the pill sits with the page in place: measured while the page
    // isn't pushed and kept, since the pushed header re-centres and adding
    // the push back lands a few px off (2026-12-17)
    if (box && push < 1) pillHome.current = { ...box, vw };
    else if (pillHome.current && pillHome.current.vw === vw) box = pillHome.current;
    if (!box || box.l < vw - pw || box.r > vw) box = { l: vw - 50, t: 22, r: vw - 18, b: 54 };
    return {
      t: px(box.t),
      r: px(vw - box.r),
      b: px(vh - box.b),
      l: px(box.l - (vw - pw)),
      rad: px((box.b - box.t) / 2),
    };
  };
  const shape = pillShape();
  // the open card, in plain px (Motion can't tween toward a calc()): 10 from
  // the top, right and bottom, corners 20, on screen
  const zNow =
    typeof window === "undefined"
      ? 1
      : parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--zoom")) || 1;
  const cpx = (n: number) => `${(n / zNow).toFixed(2)}px`;
  const OPEN_CLIP = { t: cpx(10), r: cpx(10), b: cpx(10), l: "0px", rad: cpx(16) }; // 16: "slightly less round" than the spec's 20
  // the content's entrance runs once, as the panel first opens
  const [intro, setIntro] = useState(false);
  useEffect(() => {
    if (!open || restoring.current || !desk || reduce) return;
    setIntro(true);
    const id = setTimeout(() => setIntro(false), 1400);
    return () => clearTimeout(id);
  }, [open]);

  // focus the field on open; Escape closes and hands focus back to the opener
  useEffect(() => {
    if (!open) return;
    // a panel carried over from the last page doesn't take the focus
    if (!restoring.current) input.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      setOpen(false);
      opener()?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  // keep the newest words in view
  useLayoutEffect(() => {
    const el = log.current;
    // someone who scrolled up to read is left there
    if (el && follows.current) el.scrollTop = el.scrollHeight;
  }, [msgs, open, shown, busy]);

  // the field grows with the question, up to four lines
  useLayoutEffect(() => {
    const el = input.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 104)}px`;
  }, [draft, open]);

  useEffect(
    () => () => {
      abort.current?.abort();
      if (reveal.current) clearTimeout(reveal.current);
    },
    [],
  );

  // start over: stop a reply in flight, clear the log and the saved copy
  function restart() {
    abort.current?.abort();
    hush();
    setBusy(false);
    setTab(0);
    setMsgs([]);
    setDraft("");
    try {
      sessionStorage.removeItem(STORE);
    } catch {}
    input.current?.focus();
  }

  const plain = (content: string) => wordsOf(trimTrailingName(splitShow(content).text, projects));
  function hush() {
    if (reveal.current) clearTimeout(reveal.current);
    reveal.current = null;
  }
  // type in typed.current word by word, as far as it has arrived
  function type() {
    let n = 0;
    setShown(0);
    const step = () => {
      const { text, done } = typed.current;
      const paras = plain(text);
      const total = paras.reduce((t, p) => t + p.length, 0);
      if (n < (done ? total : total - 1)) {
        setShown(++n);
        reveal.current = window.setTimeout(step, restAfter(paras, n));
      } else if (done) {
        reveal.current = window.setTimeout(() => {
          reveal.current = null;
          setBusy(false);
        }, SETTLE_MS);
      } else reveal.current = window.setTimeout(step, WORD_MS);
    };
    step();
  }

  // a chip (or a typed question that is one) shows the written answer; no
  // call to the AI
  function answerWith(q: string, a: string) {
    follows.current = true;
    setMsgs((m) => [...m, { role: "user", content: q }, { role: "assistant", content: reduce ? a : "" }]);
    setDraft("");
    if (reduce) return;
    typed.current = { text: "", done: false };
    setShown(0);
    setBusy(true);
    reveal.current = window.setTimeout(() => {
      typed.current = { text: a, done: true };
      setMsgs((m) => [...m.slice(0, -1), { role: "assistant", content: a }]);
      type();
    }, THINK_MS);
  }

  async function ask(text: string) {
    const q = text.trim();
    if (!q) return;
    if (busy) {
      // a new question finishes the answer still typing in, if it's all here
      if (!typed.current.done) return;
      hush();
      setBusy(false);
    }
    const hit = chipFor(q);
    if (hit) return answerWith(hit.chip.q, hit.chip.a);
    if (q.length > MAX) {
      setMsgs((m) => [
        ...m,
        { role: "assistant", content: copy.messages.tooLong, note: "tooLong" },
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
    follows.current = true;
    typed.current = { text: "", done: false };
    setShown(0);
    setBusy(true);
    const ctrl = new AbortController();
    abort.current = ctrl;
    const sentAt = performance.now();
    let typing = false;
    const fail = (key: Kind) => {
      hush();
      typing = false;
      setMsgs((m) => {
        const out = m.slice();
        const last = out[out.length - 1];
        // a reply that broke off is dropped: half a sentence (and a link
        // pulled from it) would read as an answer
        if (last?.role === "assistant") out.pop();
        return [
          ...out,
          { role: "assistant", content: copy.messages[key], note: key },
        ];
      });
    };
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
      let attempt = 1;
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        // the first words wait out the thinking beat
        if (!text) {
          const rest = sentAt + MIN_THINK_MS - performance.now();
          if (rest > 0) await new Promise((r) => setTimeout(r, rest));
          if (ctrl.signal.aborted) break;
        }
        text += value;
        const broken = text.includes(ERR_MARK);
        // after a restart, only the newest attempt counts
        const tries = text.split(ERR_MARK)[0].split(RESET_MARK);
        const reply = tries[tries.length - 1];
        setMsgs((m) => {
          const out = m.slice();
          out[out.length - 1] = { role: "assistant", content: reply };
          return out;
        });
        if (broken) {
          fail("error");
          break;
        }
        const restarted = tries.length > attempt;
        attempt = tries.length;
        typed.current = { text: reply, done: false };
        if (!reduce && reply.trim() && (!typing || restarted)) {
          hush();
          typing = true;
          type();
        }
      }
      if (!text.trim()) fail("error");
    } catch (e) {
      if ((e as Error).name !== "AbortError") fail("error");
    } finally {
      // still typing in: the last word ends it
      if (typing && !ctrl.signal.aborted) typed.current.done = true;
      else {
        hush();
        setBusy(false);
      }
      abort.current = null;
      input.current?.focus();
    }
  }

  if (here === null) return null;

  const over = draft.length > MAX;
  const empty = msgs.length === 0;
  const lastMsg = msgs[msgs.length - 1];
  // follow-ups under the newest answer, once it has finished arriving; none
  // after an error, only Get in touch after the hourly limit
  let follow: { q: string }[] | "contact" | null = null;
  if (!busy && lastMsg?.role === "assistant") {
    if (!lastMsg.note) {
      const lastQ = [...msgs].reverse().find((m) => m.role === "user");
      const from = lastQ ? (chipFor(lastQ.content)?.t ?? 0) : 0;
      const next = nextChips(from, lastQ ? projectOf(lastQ.content, lastMsg) : null, lastQ ? chipFor(lastQ.content)?.chip.next : undefined);
      follow = next.length ? next : "contact";
    } else if (lastMsg.note === "limit") follow = "contact";
  }
  const sel = Math.min(tab, tabs.length - 1);
  const onTabKey = (e: KeyEvt) => {
    const k = { ArrowRight: 1, ArrowLeft: -1, Home: -sel, End: tabs.length - 1 - sel }[e.key];
    if (k === undefined) return;
    e.preventDefault();
    const t = (sel + k + tabs.length) % tabs.length;
    setTab(t);
    tabRefs.current[t]?.focus();
  };

  return (
    <div className="am">
      <AnimatePresence
        custom={shape}
        onExitComplete={() => {
          document.documentElement.classList.remove("am-morphing");
          // closed means done: the next open starts empty (the user,
          // 2026-12-17: "if i close the container it needs to reset so if i
          // open it again it will be empty"). After the fold, so the
          // answer stays put while the panel closes.
          restart();
        }}
      >
        {open && (
          <motion.section
            key="panel"
            id="am-panel"
            className={`am-panel${shape ? " is-morph" : ""}${intro ? " is-intro" : ""}`}
            role="dialog"
            aria-modal="false"
            aria-labelledby="am-title"
            custom={shape}
            variants={{
              // the pill's shape, the panel layer fully there
              shut: (c: Shape | null) =>
                c
                  ? { "--ct": c.t, "--cr": c.r, "--cb": c.b, "--cl": c.l, "--crad": c.rad, "--am-fade": 1, opacity: 1 }
                  : reduce
                    ? { opacity: 0 }
                    : { x: "100%" },
              shown: (c: Shape | null) =>
                c
                  ? {
                      "--ct": OPEN_CLIP.t,
                      "--cr": OPEN_CLIP.r,
                      "--cb": OPEN_CLIP.b,
                      "--cl": OPEN_CLIP.l,
                      "--crad": OPEN_CLIP.rad,
                      "--am-fade": 1,
                      opacity: 1,
                      transition: {
                        "--cl": { duration: 0.6, ease: IN_OUT },
                        "--cr": { duration: 0.6, ease: IN_OUT },
                        "--crad": { duration: 0.6, ease: IN_OUT },
                        "--ct": { duration: 0.6, delay: 0.04, ease: IN_OUT },
                        "--cb": { duration: 0.6, delay: 0.04, ease: IN_OUT },
                      },
                    }
                  : reduce
                    ? { opacity: 1, transition: { duration: 0.2 } }
                    : { x: 0, transition: { duration: 0.6, ease: IN_OUT } },
              // closing: the content goes quickly, the clip folds back into
              // the pill (vertical first, the reverse of the open), then
              // the panel layer fades and the pill is back
              gone: (c: Shape | null) =>
                c
                  ? {
                      "--ct": c.t,
                      "--cr": c.r,
                      "--cb": c.b,
                      "--cl": c.l,
                      "--crad": c.rad,
                      "--am-fade": 0,
                      opacity: 0,
                      transition: {
                        // quicker than the open: "slightly slow" at 0.6s
                        // (the user, 2026-12-17); lands at 0.54s
                        "--am-fade": { duration: 0.1, ease: "linear" },
                        "--ct": { duration: 0.45, delay: 0.06, ease: IN_OUT },
                        "--cb": { duration: 0.45, delay: 0.06, ease: IN_OUT },
                        "--cl": { duration: 0.45, delay: 0.09, ease: IN_OUT },
                        "--cr": { duration: 0.45, delay: 0.09, ease: IN_OUT },
                        "--crad": { duration: 0.45, delay: 0.09, ease: IN_OUT },
                        opacity: { duration: 0.08, delay: 0.52, ease: "linear" },
                      },
                    }
                  : reduce
                    ? { opacity: 0, transition: { duration: 0.2 } }
                    : { x: "100%", transition: { duration: 0.6, ease: IN_OUT } },
            } as Variants}
            initial={restoring.current ? false : "shut"}
            animate="shown"
            exit="gone"
          >
            <header className="am-head">
              <h2 id="am-title" className="am-title am-rv" style={{ "--i": 0 } as CSSProperties}>
                {copy.title}{" "}
                {/* "add a beta tag next to it" (the user, 2026-12-17) */}
                <span className="am-badge">{copy.badge}</span>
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
                  className="am-x is-glass"
                  aria-label="Close"
                  data-close=""
                  onClick={() => {
                    setOpen(false);
                    opener()?.focus();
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
              onScroll={(e) => {
                const el = e.currentTarget;
                follows.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
              }}
              role="log"
              aria-live="polite"
              aria-busy={busy}
              aria-relevant="additions text"
            >
              <p className="am-msg is-assistant am-rv" style={{ "--i": 1 } as CSSProperties}>
                {copy.greeting}
              </p>
              {msgs.map((m, i) => {
                const last = i === msgs.length - 1;
                const fromChip = i > 0 && msgs[i - 1].role === "user" ? chipFor(msgs[i - 1].content) : null;
                const links =
                  m.role === "assistant" && !m.note && !(busy && last) && fromChip?.chip.links !== false
                    ? linksIn(m.content, projects, here)
                    : [];
                // a chip names its prototype in the copy, a typed answer in its last line
                const said = m.role === "assistant" ? splitShow(m.content) : { text: m.content, slug: null };
                const showSlug = fromChip?.chip.show ?? said.slug;
                const show =
                  m.role === "assistant" && !m.note && !(busy && last) ? prototypes.find((p) => p.slug === showSlug) : undefined;
                const writing = m.role === "assistant" && busy && last && !m.note;
                const thinking = writing && (!m.content.trim() || (!reduce && shown === 0));
                let at = 0; // words counted across the paragraphs
                return (
                  <div key={i} className={`am-turn is-${m.role}`}>
                    <div className={`am-msg is-${m.role}${m.note ? " is-note" : ""}`}>
                      {thinking ? (
                        <p className="am-think" role="status">
                          Thinking
                        </p>
                      ) : writing && !reduce ? (
                        plain(m.content).map((words, k) => {
                          const from = at;
                          at += words.length;
                          if (shown <= from) return null;
                          const now = shown <= at; // the paragraph being typed
                          return (
                            <p key={k}>
                              {words.slice(0, shown - from).map((x, j) => (
                                <Fragment key={j}>
                                  {j > 0 && " "}
                                  <span className={`am-w${x.b ? " is-b" : ""}`}>{x.w}</span>
                                </Fragment>
                              ))}
                              {now && <span className="am-caret" aria-hidden="true" />}
                            </p>
                          );
                        })
                      ) : (
                      /* one thought per paragraph: blank lines (or line breaks) split them */
                      (m.role === "assistant" && !(busy && last) ? trimTrailingName(said.text, projects) : said.text)
                        .split(/\n\s*\n|\n/)
                        .filter((t, k, all) => t.trim() || k === all.length - 1)
                        .map((t, k, all) => (
                          <p key={k}>
                            {m.role === "assistant" ? marked(t.trim()) : t.trim()}
                            {k === all.length - 1 && busy && last && m.role === "assistant" && (
                              // the typing caret, on its own while the first words are on their way
                              <span className="am-caret" aria-hidden="true" />
                            )}
                          </p>
                        ))
                      )}
                    </div>
                    {show && <ShowCard p={show} still={!!reduce} />}
                    {links.length > 0 && (
                      <ul className="am-links">
                        {links.map((p) => (
                          <li key={p.slug}>
                            <a className="am-link" href={p.url}>
                              {/* "Learn more about order entry" (the user, 2026-12-17) */}
                              Learn more about {p.link ?? p.title}
                              <span aria-hidden="true">→</span>
                            </a>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
              {empty && tabs.length > 0 && (
                <div className="am-suggest am-rv" style={{ "--i": 2 } as CSSProperties}>
                  <div className="am-tabs" role="tablist" aria-label="Suggested questions" onKeyDown={onTabKey}>
                    {tabs.map((tb, t) => (
                      <button
                        key={tb.name}
                        ref={(el) => {
                          tabRefs.current[t] = el;
                        }}
                        type="button"
                        role="tab"
                        id={`am-tab-${t}`}
                        className="am-tab"
                        aria-selected={t === sel}
                        aria-controls="am-tabpanel"
                        tabIndex={t === sel ? 0 : -1}
                        onClick={() => setTab(t)}
                      >
                        {tb.name}
                      </button>
                    ))}
                  </div>
                  <ul className="am-chips" role="tabpanel" id="am-tabpanel" aria-labelledby={`am-tab-${sel}`}>
                    {tabs[sel].chips.map((c) => (
                      <li key={c.q}>
                        <button type="button" className="am-chip" onClick={() => ask(c.q)}>
                          <svg className="am-chip-arrow" viewBox="0 0 12 12" aria-hidden="true">
                            {/* ↳, after the user's reference */}
                            <path d="M3 1.5v5.5h6.5M7 4.5l2.5 2.5L7 9.5" />
                          </svg>
                          {c.q}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {follow && (
                <ul className="am-chips is-next" aria-label="Suggested next questions">
                  {follow === "contact" ? (
                    <li>
                      <a className="am-chip is-contact" href={copy.getInTouch.href} onClick={() => setOpen(false)}>
                        {copy.getInTouch.label}
                      </a>
                    </li>
                  ) : (
                    follow.map((c) => (
                      <li key={c.q}>
                        <button type="button" className="am-chip" onClick={() => ask(c.q)}>
                          <svg className="am-chip-arrow" viewBox="0 0 12 12" aria-hidden="true">
                            {/* ↳, after the user's reference */}
                            <path d="M3 1.5v5.5h6.5M7 4.5l2.5 2.5L7 9.5" />
                          </svg>
                          {c.q}
                        </button>
                      </li>
                    ))
                  )}
                </ul>
              )}
            </div>

            {/* Santa skates the empty space above the question (SantaSkate.tsx) */}
            <SantaSkate />
            <form
              className="am-form am-rv"
              style={{ "--i": 3 } as CSSProperties}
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
                // no send button (the user, 2026-12-17: "remove the button
                // with the arrow"): Enter sends, and phone keyboards say so
                enterKeyHint="send"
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
