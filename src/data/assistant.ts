/* The case studies the chat assistant knows and links to — one per
   /assistant/projects/<slug>.md (order-entry is the /website/questrade-pro page). `title` is the name the assistant is told
   to use, and the panel turns that name into a link to `url`. */
export const ASSISTANT_PROJECTS = [
  { slug: "order-entry", title: "Order entry", url: "/website/questrade-pro" },
  { slug: "fractional-shares", title: "Fractional Shares", url: "/website/fractional-shares" },
  { slug: "edgemobile", title: "EdgeMobile", url: "/website/edgemobile" },
  { slug: "level-2", title: "Level 2", url: "/website/level-2" },
] as const;

export type AssistantProject = (typeof ASSISTANT_PROJECTS)[number];
