import type { APIRoute } from "astro";
import { ASSISTANT_PROJECTS, ASSISTANT_PROTOTYPES } from "../../data/assistant";
import copy from "../../../assistant/chat-copy.json";

/* The chat assistant's knowledge, gathered from /assistant at build time
   into dist/api/assistant-context.json. It is NOT public: wrangler.jsonc
   sends every /api/* request to the Worker first, and the Worker refuses
   this path to visitors and reads it only internally (env.ASSETS). So
   editing a file in /assistant needs a rebuild (npm run build) to take
   effect — a deploy does that. HTML comments (the placeholders' hints) are
   stripped, so an unfilled file is empty. */
const files = import.meta.glob("/assistant/**/*.md", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
const clean = (s = "") => s.replace(/<!--[\s\S]*?-->/g, "").trim();
const read = (name: string) => clean(files[`/assistant/${name}`]);

export const GET: APIRoute = () =>
  new Response(
    JSON.stringify({
      prompt: read("assistant-prompt.md"),
      strategy: read("content-strategy.md"),
      about: read("about.md"),
      answers: read("answers.md"),
      // chip answers come from chat-copy.json only: the one place they live
      chips: [
        ...copy.tabs.map((t) => ({ tab: t.name, chips: t.chips })),
        ...Object.entries(copy.projectTabs ?? {}).map(([slug, t]) => ({
          tab: `${t.name} (case study page)`,
          slug,
          chips: t.chips,
        })),
      ],
      fallback: copy.messages?.fallback ?? "",
      prototypes: ASSISTANT_PROTOTYPES.map(({ slug, title, about, project, asks }) => ({ slug, title, about, project, asks })),
      projects: ASSISTANT_PROJECTS.map((p) => ({ ...p, body: read(`projects/${p.slug}.md`) })),
    }),
    { headers: { "content-type": "application/json" } },
  );
