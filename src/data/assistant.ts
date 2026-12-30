/* The case studies the chat assistant knows and links to — one per
   /assistant/projects/<slug>.md (order-entry is the /website/questrade-pro page). `title` is the name the assistant is told
   to use, and the panel turns that name into a link to `url`, labelled
   "Learn more about <link>" (the user, 2026-12-17). */
export const ASSISTANT_PROJECTS = [
  { slug: "order-entry", title: "Order entry", link: "order entry", url: "/website/questrade-pro" },
  { slug: "fractional-shares", title: "Fractional Shares", link: "fractional shares", url: "/website/fractional-shares" },
  { slug: "edgemobile", title: "EdgeMobile", link: "EdgeMobile", url: "/website/edgemobile" },
  { slug: "level-2", title: "Level 2", link: "Level 2", url: "/website/level-2" },
] as const;

export type AssistantProject = (typeof ASSISTANT_PROJECTS)[number];

/* The prototypes the chat can show in its panel (the user, 2026-12-30:
   "learn prototypes to link out and show work in the side bar when asked
   about specifics"). The model ends a reply with "SHOW: <slug>", choosing by
   `about`. `asks` (a pattern on the question) settles the clear cases in the
   Worker, since the model forgets now and then; where two match, the one from
   the case study (`project`) being read wins. The panel hides that line and draws the piece's gallery clip
   (public/thumbs/<slug>.mp4, or `still`), linked to the live page. A chip in
   chat-copy.json can name one too (`show`). */
export const ASSISTANT_PROTOTYPES: { slug: string; title: string; url: string; about: string; project: string; asks: string; still?: string }[] = [
  { slug: "chain-to-order", project: "order-entry", asks: "from the (option )?chain|15 steps|fewer steps|steps to (7|seven)", title: "Option chain to order", url: "/work/chain-to-order", about: "Order entry on Questrade Pro: picking a price on the option chain starts the order. Trading from the chain, 15 steps to 7, combining several options." },
  { slug: "option-chain", project: "order-entry", asks: "option chain", title: "Option chain", url: "/work/option-chain", about: "What an option chain is or looks like: the table of prices traders compare." },
  { slug: "options-strategy-builder", project: "order-entry", asks: "strateg(y|ies) builder|options? (order|strateg)|max (profit|loss)|breakeven", title: "Options order", url: "/work/options-strategy-builder", about: "The options order form on Questrade Pro: max profit, max loss and breakeven; options strategies." },
  { slug: "stock-order-entry", project: "order-entry", asks: "bracket|input field|inputs?\\b|shares and dollars|dollars and shares|buy (and|/|or) sell button|design system|vertical|single.column", title: "Stock order entry", url: "/work/stock-order-entry-cycle", about: "The stock order form on Questrade Pro: input fields, switching shares and dollars inside the field, Buy and Sell buttons, bracket orders, the single-column layout, the design system for inputs." },
  { slug: "fractional-order-flow", project: "fractional-shares", asks: "four screens|one screen|shares and dollars|dollars and shares|place a fractional", title: "Fractional order flow", url: "/work/fractional-order-flow", about: "Placing a fractional order in the everyday app: four screens into one, dollars and shares." },
  { slug: "fractional-shares-banner", project: "fractional-shares", asks: "banner|find out|discover", title: "Fractional shares banner", url: "/work/fractional-shares-banner", about: "How people find out a stock can be bought in fractions: the message on the stock page." },
  { slug: "limit-order-error", project: "fractional-shares", asks: "\\berrors?\\b|limit order", title: "Limit order hint", url: "/work/limit-order-error", about: "Fractional shares errors: pointing to the order type when limit orders don't support fractions." },
  { slug: "alert-creation", project: "edgemobile", asks: "\\balerts?\\b|chart", title: "Alert creation", url: "/work/alert-creation", about: "EdgeMobile: price alerts, the stock page and its live chart, charting." },
  { slug: "order-placement-boxed", project: "edgemobile", asks: "(trade|order).*(phone|mobile)|(phone|mobile).*(trade|order)", title: "Mobile order placement", url: "/work/order-placement-boxed", about: "EdgeMobile: placing a trade in the active trader app on a phone." },
  { slug: "order-placed-animation", project: "", asks: "motion|animat|micro.?interaction", title: "Order placed animation", url: "/work/order-placed-animation", about: "Motion and animation, micro-interactions, the confirmation after an order." },
  { slug: "trading-ladder", project: "level-2", asks: "level ?(2|two|ii)\\b|market depth|ladder", title: "Level 2 ladder", url: "/work/trading-ladder?v=tip&s=regular&w=534&p=pills", still: "/website/case/level2/hero.png", about: "Level 2: the ladder, market depth, managing orders and positions from it." },
];

export type AssistantPrototype = (typeof ASSISTANT_PROTOTYPES)[number];
