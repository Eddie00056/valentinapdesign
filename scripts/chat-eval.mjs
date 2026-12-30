/* Scores the chat against assistant/evals.json: `npm run chat:eval`
   (builds first, so edits in /assistant are picked up). Prints the success
   rate, what failed and why, and what changed since the last run. The full
   replies go to chat-eval-results.md, the scores to .chat-eval-last.json
   (both gitignored).
   Needs the local Worker: npx wrangler dev --local --port 8787
   Usage: node scripts/chat-eval.mjs [base url] [--runs 3] [--only "Level 2"] [--failed]
   --failed asks again only what failed or got no reply last time */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { markResults } from "../assistant/metrics.mjs";

const args = process.argv.slice(2);
const opt = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const BASE = args.find((a) => a.startsWith("http")) || "http://localhost:8787";
const RUNS = Math.max(1, Number(opt("--runs")) || 1);
const only = opt("--only");
const at = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));

const { always, cases, followUpMustNot } = JSON.parse(readFileSync(at("assistant/evals.json"), "utf8"));
// every follow-up the panel can suggest has to get a real answer, asked the
// way it comes up: on the homepage, with the project already being discussed
const copy = JSON.parse(readFileSync(at("assistant/chat-copy.json"), "utf8"));
const written = new Set(Object.values(copy.projectTabs).flatMap((t) => t.chips.map((c) => c.q)));
const NAMES = { "order-entry": "order entry on Questrade Pro", "fractional-shares": "fractional shares", edgemobile: "EdgeMobile", "level-2": "Level 2" };
for (const [slug, qs] of Object.entries(copy.followUps))
  for (const q of qs.filter((x) => !written.has(x)))
    cases.push({
      topic: "Follow-ups",
      page: "/website",
      q,
      mustNot: ["ask me directly", ...(followUpMustNot[q] ?? [])],
      before: [
        { role: "user", content: `Tell me about ${NAMES[slug]}` },
        { role: "assistant", content: `I led the design of ${NAMES[slug]}.` },
      ],
    });
const key = (c) => `${c.page} ${c.q}${c.before && c.topic !== "Follow-ups" ? " (2nd turn)" : ""}`;
const LAST = at(".chat-eval-last.json");
const last = existsSync(LAST) ? JSON.parse(readFileSync(LAST, "utf8")) : {};
const list = cases.filter((c) => (!only || c.topic === only) && (!args.includes("--failed") || last[key(c)] !== "pass"));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function ask(c, n) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(BASE + "/api/chat", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: BASE,
          "x-chat-test": "1", // keeps eval runs out of the visitor log
          "cf-connecting-ip": `10.251.${n % 250}.${attempt}`, // local only: never hits the hourly limit
        },
        body: JSON.stringify({ messages: [...(c.before ?? []), { role: "user", content: c.q }], page: c.page }),
      });
      const text = await res.text();
      if (!res.ok || text.includes("\u0001ERR")) throw new Error(res.ok ? "reply broke off" : text);
      return { reply: text.split("\u0001RESET").pop().trim() };
    } catch (e) {
      if (attempt === 3) return { error: e.message };
      await sleep(5000 * attempt);
    }
  }
}

function problems(c, full) {
  const shown = full.match(/SHOW\s*:\s*([a-z0-9-]+)\s*$/)?.[1] ?? "none";
  const reply = full.replace(/\s*SHOW\s*:.*$/, "").replaceAll("**", "");
  const bold = (markResults(full).match(/\*\*[^*]+\*\*/g) ?? []).join(" ");
  const has = (p) => new RegExp(p, "i").test(reply);
  return [
    ...(c.bold && !new RegExp(c.bold, "i").test(bold) ? [`not highlighted: ${c.bold}`] : []),
    ...(/^[^.!?]*\?/.test(reply) ? ["opens by repeating the question"] : []),
    ...(c.show && !c.show.split("|").includes(shown) ? [`showed ${shown}, expected ${c.show}`] : []),
    ...(c.must ?? []).filter((p) => !has(p)).map((p) => `missing: ${p}`),
    ...[...(c.mustNot ?? []), ...always.mustNot].filter(has).map((p) => `should not say: ${p}`),
  ];
}

// a few at a time, with a breath between: about a minute, and gentle on the
// free tier's per-minute quota, which the live chat may share
const AT_ONCE = 3;
const results = Array(list.length);
let nextUp = 0;
await Promise.all(
  Array.from({ length: AT_ONCE }, async () => {
    for (let i; (i = nextUp++) < list.length; ) {
      const c = list[i];
      const tries = [];
      for (let r = 0; r < RUNS; r++) {
        const { reply, error } = await ask(c, i * RUNS + r);
        tries.push({ reply: reply ?? "", error, why: error ? [] : problems(c, reply) });
        await sleep(1500);
      }
      // a model outage says nothing about the answers: left out of the score
      const scored = tries.filter((t) => !t.error);
      results[i] = { ...c, tries, status: !scored.length ? "no reply" : scored.every((t) => !t.why.length) ? "pass" : "fail" };
    }
  }),
);
for (const r of results) {
  console.log(`${{ pass: "✓", fail: "✗", "no reply": "–" }[r.status]} ${r.topic} · ${r.q}`);
  for (const w of new Set(r.tries.flatMap((t) => t.why))) console.log(`    ${w}`);
}

const scored = results.filter((r) => r.status !== "no reply");
const passed = scored.filter((r) => r.status === "pass");
const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : "–");
const summary = [`Success rate: ${pct(passed.length, scored.length)} (${passed.length} of ${scored.length})`];
if (scored.length < results.length) summary.push(`No reply from the model: ${results.length - scored.length} (not scored)`);
for (const t of new Set(results.map((r) => r.topic))) {
  const s = scored.filter((r) => r.topic === t);
  summary.push(`  ${t}: ${s.filter((r) => r.status === "pass").length} of ${s.length}`);
}
const moved = (a, b) => scored.filter((r) => last[key(r)] === a && r.status === b).map((r) => r.q);
const broke = moved("pass", "fail");
const fixed = moved("fail", "pass");
if (fixed.length) summary.push(`Fixed since last run: ${fixed.join(" / ")}`);
if (broke.length) summary.push(`Broke since last run: ${broke.join(" / ")}`);
console.log(`\n${summary.join("\n")}`);

const md = [`# Chat evals`, ``, new Date().toLocaleString(), ``, ...summary.map((s) => `- ${s.trim()}`), ``];
for (const r of [...results].sort((a, b) => (a.status === "fail" ? 0 : 1) - (b.status === "fail" ? 0 : 1))) {
  md.push(`## ${r.status.toUpperCase()} · ${r.q}`, `_${r.topic} · ${r.page}_${r.why ? ` · ${r.why}` : ""}`, ``);
  for (const t of r.tries) md.push(...t.why.map((w) => `- ${w}`), ``, t.error ? `(no reply: ${t.error})` : t.reply, ``);
}
writeFileSync(at("chat-eval-results.md"), md.join("\n"));
writeFileSync(LAST, JSON.stringify({ ...last, ...Object.fromEntries(results.map((r) => [key(r), r.status])) }, null, 1));
process.exitCode = passed.length === scored.length ? 0 : 1;
