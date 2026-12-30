/* The results worth highlighting, as they get written: the model marks most
   of them **like this**, and forgets now and then, so the panel (AskMe.tsx)
   marks these itself. Results only: team sizes, interview counts and the
   800,000 clients stay plain. Shared with scripts/chat-eval.mjs. */
const RESULTS =
  /(?:\b(?:15|fifteen) steps (?:down )?(?:to|became|into) (?:7|seven)\b|\b(?:4|four) screens (?:down )?(?:to|into|became) (?:1|one)\b|\$(?:33|45|90)(?: ?million|M)\b(?: a year)?|\b\d(?:\.\d)?(?:x| times) (?:as often|fewer errors)|\b(?:18|47|65),000 (?:people|clients|trades)|\b10,000\+? (?:more )?active traders|\b4\.5 stars|\b(?:dropped |down )?(?:by )?40%)/gi;

/** Marks results in the parts of a reply that aren't marked already. */
export function markResults(text) {
  return text
    .split("**")
    .map((part, i) => (i % 2 ? part : part.replace(RESULTS, "**$&**")))
    .join("**");
}
