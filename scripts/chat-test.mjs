/* Re-runs the chat's test questions against a running local Worker and
   saves the replies: `npm run chat:test` (builds first, so edits in
   /assistant are picked up). Asks every chip in assistant/chat-copy.json
   plus assistant/test-questions.md, as if typed. Chips are also scored
   against their written answer.
   Needs the local Worker: npx wrangler dev --local --port 8787
   Usage: node scripts/chat-test.mjs [base url, default http://localhost:8787] */
import { readFileSync, writeFileSync } from "node:fs";
import { execSync } from "node:child_process";

const BASE = process.argv[2] || "http://localhost:8787";
const root = new URL("..", import.meta.url).pathname;
const copy = JSON.parse(readFileSync(root + "assistant/chat-copy.json", "utf8"));
const projects = { "order-entry": "/website/questrade-pro", "fractional-shares": "/website/fractional-shares" };

const tests = [];
for (const t of copy.tabs) for (const c of t.chips) tests.push({ page: "/website", group: t.name, q: c.q, a: c.a });
for (const [slug, t] of Object.entries(copy.projectTabs ?? {}))
  for (const c of t.chips) tests.push({ page: projects[slug] ?? `/website/${slug}`, group: t.name, q: c.q, a: c.a });
let page = "/website";
for (const line of readFileSync(root + "assistant/test-questions.md", "utf8").replace(/<!--[\s\S]*?-->/g, "").split("\n")) {
  if (line.startsWith("## ")) page = line.slice(3).trim();
  else if (line.startsWith("- ")) tests.push({ page, group: "Typed", q: line.slice(2).trim() });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const words = (s) => s.toLowerCase().replace(/[^a-z0-9$ ]+/g, " ").split(/\s+/).filter(Boolean);
// share of the written answer's words that the reply kept, in order
function kept(a, b) {
  const x = words(a), y = words(b);
  const dp = Array(y.length + 1).fill(0);
  for (const w of x) {
    let prev = 0;
    for (let j = 1; j <= y.length; j++) {
      const cur = dp[j];
      dp[j] = w === y[j - 1] ? prev + 1 : Math.max(dp[j], dp[j - 1]);
      prev = cur;
    }
  }
  return dp[y.length] / Math.max(x.length, 1);
}

async function ask(t, n) {
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await fetch(BASE + "/api/chat", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: BASE,
          "x-chat-test": "1", // keeps test runs out of the visitor log
          // each question counts as its own visitor, so a run never hits the hourly limit (local only)
          "cf-connecting-ip": `10.250.${n % 250}.${attempt}`,
        },
        body: JSON.stringify({ messages: [{ role: "user", content: t.q }], page: t.page }),
      });
      const text = await res.text();
      if (!res.ok) throw new Error(text);
      if (text.includes("\u0001ERR")) throw new Error("broke off");
      return text.split("\u0001RESET").pop().trim();
    } catch (e) {
      if (attempt === 2) return `(failed: ${e.message})`;
      await sleep(5000);
    }
  }
}

try {
  await fetch(BASE + "/website");
} catch {
  console.error(`No local Worker at ${BASE}. Start it with: npx wrangler dev --local --port 8787`);
  process.exit(1);
}

const out = [`# Chat test results`, ``, `${new Date().toLocaleString()} · ${tests.length} questions`, ``];
let group = "";
for (const [n, t] of tests.entries()) {
  process.stdout.write(`${n + 1}/${tests.length} ${t.q}\n`);
  const reply = await ask(t, n);
  if (t.group !== group) out.push(`## ${(group = t.group)}${t.group === "Typed" ? "" : " (chips)"}`, ``);
  const score = t.a ? ` · keeps ${Math.round(kept(t.a, reply) * 100)}% of the written answer` : "";
  out.push(`**Q: ${t.q}**  _(${t.page}${score})_`, ``, reply, ``);
  await sleep(1500);
}
const md = out.join("\n").trimEnd() + "\n";
writeFileSync(root + "chat-test-results.md", md);
try {
  execSync("pbcopy", { input: md });
} catch {}
console.log(`\nSaved to chat-test-results.md${process.platform === "darwin" ? " and copied to the clipboard" : ""}.`);
