# Design decision log

Newest first. Each entry: date · world · decision · the owner's words where we
have them · what it superseded. Reconstructed from past sessions up to
2026-12-11; new entries are added as decisions are confirmed.

| Date | World | Decision | Owner's words / note |
|---|---|---|---|
| 2026-12-17 | Website | In-site navigation through Astro's ClientRouter (transition:animate="none" on <html>; page-transition.css still draws the rise): only the page swaps, so the chat panel carries over live. Page scripts (reveals, hero words, reduced-motion videos, the #projects landing) run now and on astro:page-load, guarded per element; the router's <html> swap keeps reveal-on / is-owner / am-open / am-morphing / has-ask-me / has-llm-button | "when i go to the next page u dont need to reload this side panel only the new page itself" |
| 2026-12-17 | Website | No `color-scheme: dark` on the site (meta or CSS): it makes browsers paint an opaque light backdrop behind embedded demos (iframes) whose page doesn't declare dark — the order-entry workspace card went light. The black html background + overscroll-behavior none still keep the ends black | "there is a bug where now this container is light rather than a dark color" |
| 2026-12-17 | Website header | Projects and Contact pills removed from the header (footer Contact still copies the email); the Ask Valentina pill fades out while the chat panel is open (html.am-open) and returns once it is dismissed | "get rid of these two and once i click on ask valentina … make the button dissapear … only be there once i dismiss the panel" |
| 2026-12-17 | Website (header) | The header's chat pill reads "Ask Valentina" (was "ValentinaLLM"; component name unchanged) | "change ValentinaLLM to Ask Valentina" |
| 2026-12-17 | Website (all pages) | No overscroll: the root wears --w-bg with a dark color-scheme and theme-color #030205, and `overscroll-behavior: none` on html/body, so the page stops dead at its ends and nothing white shows past them | "when i scroll up or down on this site there is a white background … i shouldnt be able to scroll the page up or down" |
| 2026-12-17 | Website (Questrade Pro case study, deck 51) | The MacBook's other widgets a step brighter: skeleton inks ×~1.6 (bars .024, line .055), rim #1e1e1e, bodies unchanged | "can you increase the opacity of the other widgets here by a little bit" |
| 2026-12-17 | Website (Questrade Pro case study, deck 51) | No arrival beam on the chain loop's ticket (ChainLoop no longer passes `?beam`); BeamOnce stays for the order entry beam piece | "i dont need the beam for this animation" |
| 2026-12-17 | Website (Questrade Pro case study) | The hero MacBook shows the workspace's other widgets round the chain + ticket, as deck slide 51 does (ChainLoop `fakes` prop = the slide's `?fakes`), still playing itself | "here add the animation that we have here … slide-51 keep the mockup and the auto animation. the goal is to add the other widgets" |
| 2026-12-17 | Website | Footer under its rule by the page's one divider padding (`.project, #team`: clamp(2.5rem, 1.75rem + 2.4cqw, 4rem)), so the rule sits evenly between the last project and the footer (80 / 80 at 1920; was 80 / 50) | "we just need more space between the footer and the last project" |
| 2026-12-17 | Website (all pages with the footer) | Contact footer on the site system: heading = project title (36/500/1.2/−1px, 24 on phones, bottom trimmed); contacts as plain links in the pill type (14/500 white, 24 apart, underline on hover; email copies with the header's toast, number dials, "LinkedIn ↗"), 24 from the heading's baseline to their caps. Pills there were tried and set aside: links, not chips | "the footer doesn't seem aligned with what we do in the rest of the website" → "i like the new title and size for the buttons but here I just want to have them as links rather than chips" |
| 2026-12-17 | Website (homepage) | Project rows: the button 32 under the title's last baseline (between the ~44 box to box, "weird spacing", and 24, "too close to the title") (title bottom trimmed, `text-box: trim-end cap alphabetic`; it read ~44 box to box). Label → title stays 8 box to box: trimming that to 12 by the ink was tried and rejected | "i think there is still some weird spacing between the button and the titles" → "the spacing we had here before was better" (label/title) |
| 2026-12-17 | Website (homepage) | Project order: Fractional Shares, Questrade Pro, EdgeMobile (Questrade Pro moved up from third) | "make this the second case study and put the edgemobile after" |
| 2026-12-17 | Website (homepage) | Questrade Pro card plays the order entry beam piece (OrderBeamLoop: /work/order-entry-beam framed and scaled, opened 1218 wide so the card keeps ~1.8:1; the piece's own frame and ground dropped so the widgets sit on the card's dark glass) instead of the chain-to-order loop. The case study keeps ChainLoop | "i want to completely replace the entire animation and have this one" |
| 2026-12-17 | Website (homepage + Questrade Pro case study) | The chain loop's ticket arrives with the order-entry beam: one lap of light round it as it appears (`?beam` on chain-to-order, passed by ChainLoop; the deck's chain slides unchanged). The beam is now one shared part, BeamOnce | "now make this the animation here" (on the homepage's chain → ticket card) |
| 2026-12-17 | Trading UI (gallery) | Order entry beam: 4s run (was 3), a lap and a quarter so the head comes to rest on the ticket's top-right corner (angle measured off the ticket); the close (shrinking to a point) stretched to the last 2.2s | "can you lengthen the ending. it should stop in the top right coner" |
| 2026-12-17 | Trading UI (gallery) | Order entry beam: the line draws out of a point and closes back to one as the lap slows (arc length animated, 0 → 34% → 0); the glow goes first so it ends fine, the line fades only once short. Pattern for any one-shot beam: end by shortening, not by fading a full-length line | "it ends while the line is thick … there needs to be a better transition in the end as the line should show that the animation is ending" |
| 2026-12-17 | Trading UI (gallery) | Order entry beam: the lap on an even sine ease-in-out (cubic-bezier(.37,0,.63,1)) instead of the ease-out; light up over the first 15%, out over the last 30% | "it starts too fast and then it finishes too slow. the transition isnt smooth enough" |
| 2026-12-17 | Trading UI (gallery) | Order entry beam: the lap lasts 3s (was 2.4); loop 7s | "can you change it to 3seconds?" |
| 2026-12-17 | Trading UI (gallery) | Order entry beam: the one lap plays once on an ease-out (2.4s) instead of a linear spin cut short, the light dissolving as it slows; loop 6.4s | "now the animation stops too abruptly in the end" |
| 2026-12-17 | Trading UI (gallery) | Order entry beam: the beam goes round once, not twice, fading out as the turn ends; loop now 5.6s | "can you get it to only make one loop. looks like there are two loops right now" |
| 2026-12-17 | Trading UI (gallery) | New piece /work/order-entry-beam: slide 25's skeleton workspace (news, chart, watchlist, orders, positions, candles) with the side-toggle stock ticket landing in the middle on --land; a 1.5px green beam runs round it twice as it lands, fades to a #3a3d40 rim (the ticket's own border removed so there's one edge); the scene fades out before each 7.2s loop | "i want a new animation that basically has the order entry in the middle between all these widgets and it has a border beam around when it appears" |
| 2026-12-17 | Website | Project rows up a step: label 16, title 36 (3 lines, even 1fr/1fr split), grouping 8 / 32 on screen, non-breaking hyphens in titles | "i think the fonts are slightly small. also re-review the padding to group content better" |
| 2026-12-17 | Website | Taste-deck PDF is the type source; project rows rebuilt on it: label 14/500 at 60% ink (no caps), title 32/500/1.2/−0.8px (24 on phones), button 14/500 | "there are too many font types and sizes here. go back to the pdf … fix the multiple styles of font" |
| 2026-12-17 | Website | "See project →" becomes the glass pill; the pill moves from SiteHeader to Website.astro as `.w-pill`, the site's one button | "replace these links with the new buttons we have" |
| 2026-12-17 | Website (all pages) | Dark glass is the house treatment for every dark container, one definition in Website.astro: homepage EdgeMobile cards, Questrade Pro frame, quotes, case-study bento darks, before/after figures, dark panels, loop frame, gallery tiles, Level 2 hero, chat panel | "save this as the treatment for the dark containers. now apply this to all the containers on this website. make this consistent across all pages" |
| 2026-12-17 | Website | EdgeMobile glass lit like the header pills: the pills' body gradient as a white overlay (bright top band, dark middle, small bottom lift), even 14% rim; replaces the top/bottom-weighted rims | "looks like the light source is bottom. can we match the light source to the one of the buttons" |
| 2026-12-17 | Website | EdgeMobile glass rim flipped: dim at the top (10%), bright at the bottom (22%); sheen unchanged | "make the darker line at the top and lighter at the bottom instead" |
| 2026-12-17 | Website | EdgeMobile homepage cards as dark glass: top-lit gradient rim (22% → 5–10% white), 4.5% sheen fading by 60%, soft drop shadow; ground stays flat #0f0f0f for the clips' lighten blend | "i want the containers to have more of a glass UI to them" |
| 2026-12-16 | Website | Header name 14px/400 → 16px/500 on screen | "the Valentina Padure feels too small compared to the chips" |
| 2026-12-16 | Website | Header pills 40 → 32px tall on screen (side padding kept 20) | "the top and bottom padding of the chips looks too large" |
| 2026-12-16 | Website | Header: Projects / Contact become the reference's dark glass pills (40px, 14px/500, 10px gap); ValentinaLLM's metal reflects onto Projects; name at 14px on screen | "or we should make them in pills. i do like this size and we should match valentina padure to this size" |
| 2026-12-16 | Website | Projects / Contact at ValentinaLLM's 14px on screen (were 15px page = 18.75 on screen) | "the size of the other buttons need to match this one" |
| 2026-12-16 | Website | Chat opener moves into the header: "ValentinaLLM" liquid-metal pill before Projects; the corner pill only on phones | "i want the LLM button to be added before project and contant i want it glowing … caled ValentinaLLM" (with the owner's MetalButton code) |
| 2026-12-16 | Website | Hero statement emphasized: two tones (opening clause grey `--w-ink-mute`, payoff white), 32 → 40px, weight 500 | "i want the text to be more emphasized" with a third-party two-tone hero as the reference (pattern only; face stays Inter) |
| 2026-12-16 | Website | Header name 14 → 15px, the links' size, at every width (the 13px tablet/phone step removed) | "are these the same size?" → "match to 15" |
| 2026-12-16 | Website | All site text in Inter: header links (was Elza), "See project →" and case-study labels (were Instrument Sans), chat case-study link; mockups and the EdgeMobile chart keep their faces | "the site now has too many fonts. i do like the new name. align the rest of the website with the new logo". Supersedes 2026-11-30 Elza header |
| 2026-12-16 | Website | Header name letter-spacing −0.03em → −0.01em | "slightly increase the spacing between the letters" |
| 2026-12-16 | Website | Header name in normal case ("Valentina Padure"), no caps | "lets remove the all caps" |
| 2026-12-16 | Website | Header photo removed; the name alone starts on the tiles' left edge, bar height kept | "lets remove the photo" |
| 2026-12-16 | Website | Header name set like the project kickers: Inter 400, 0.875rem, −0.03em, caps; the links keep Elza | "i want it more aligned with this" (pointing at "FRACTIONAL SHARES"). Supersedes 2026-11-30 "Header name stays in Elza" for the name |
| 2026-12-16 | Website | Header: email removed; the bar sits in the page column (`.w-wrap`: `--w-maxw`, `--w-gutter`), so the photo starts and the links end on the project tiles' edges; photo kept at 40px, centred on the name | "remove the email from the top bar"; the name "more aligned with the other tiles" — chose "line up the edges", "keep the photo". Supersedes the full-bleed 32px Framer inset |
| 2026-12-08 | Deck | Impact slide: 15 → 6 with an arrow, the 6 pops once; then 2.5× options trading vs the legacy platform; then 4.1 rating — one per click, all white, in thirds | "keep the version before this"; "i actually liked the white" |
| 2026-12-08 | Deck | Big-number changes pop once; no tickers | "a weird shakiness … not smooth enough" (ticker) |
| 2026-12-08 | Deck | Videos on slides 13 and 29 play once and hold the last frame | "dont replay it just fix it on the ending" |
| 2026-12-03 | Trading UI | Est. profit/loss hidden everywhere (`?est` restores) | planned as a post-beta slide |
| 2026-12-02 | Deck | `/` shows the explorations deck | "this should be the most up to date live version" |
| 2026-12-02 | Deck | Transitions only for builds, text-only pages, hand-made carries | "hurts my eyes — we need rules" |
| 2026-12-01 | Deck | Eye-path rules 1–8 (blue, 1.1 line, solid discs over pictures…) | "create rules you remember so I don't have to repeat myself" |
| 2026-12-01 | Deck | Back lands on step 0 | "i should land on the design that shows all versions" |
| 2026-12-01 | Trading UI | Horizontal ticket grows sideways; only bracket / special open below | "grow horizontally rather than vertically unless its a bracket or special instructions" |
| 2026-11-30 | Deck | Geist for the presentation; embedded widgets keep their faces | "only the font in the presentation not the font in the prototype" — supersedes Elza / DM Mono |
| 2026-11-30 | Trading UI | LIGHTER field edges everywhere (`EDGES`) | "keep these colors but just add light borders" |
| 2026-11-30 | Trading UI | Confirmation Cancel / Send match the ticket's Sell / Buy | "same size as the ones in order entry" |
| 2026-11-30 | Website | Header name stays in Elza; photo round 40px, gap 8 → 6 below desktop | "revert this to the old one"; "bring the text 2px closer" |
| 2026-11-30 | Website | Questrade Pro case study on the new ticket images, header untouched | "dont change the header only change the images" |
| 2026-11-30 | All | Tab icon: light grey "VP" on black, Geist Bold | chosen over the portrait |
| 2026-11-23 | Website | Inter as the site body face | code comment: Elza "read too soft"; not a quoted owner decision |
| 2026-11-19 | Deck | Card and ticket shadows lightened | |
| 2026-11-12 | Trading UI | New ticket UI shipped (`ticketUi.ts`) | after rejecting mono palette, flat look, header, solid buttons |
| 2026-11-05 | Website | level-2 gets larger reading type | page-specific |
| 2026-11-04 | Deck | Ground lifted from pure black to the radial `--veda-ground` | widgets "blended into the black" — supersedes "every slide #000" |
| 2026-11-04 | Deck | One .45s opacity fade on arrival; rise/stagger removed | "overkill" |
| 2026-11-04 | Deck | Statements centred (Figma sync) | supersedes the left-56 / top-200 anchor |
| 2026-10-16 | All | Title → image gap 6px, universal | "this should be a universal rule" (4px, revised to 6) |
| 2026-10-16 | Deck | Headlines 72/500/−0.025em, max 1500, no balance; sections 112, chapter 160 | 88/400 "read wrong" |
| 2026-10-16 | Deck | Real MacBook PNG only | hand-drawn monitor "doesn't look like a proper mac frame" |
| 2026-10-07 | Website | Live project cards; 125% desktop zoom in cqw; `reveal.ts` | |
| 2026-09-16 | Deck | Captions 6px above the mockup's ink | "everywhere we have a label on top of the image" |
| 2026-09-13 | All | Reference priority: own files > sister prototype > third-party screenshot | nine rounds on the Notive header |
| 2026-09-13 | All | "Update the font" = scale/weight/colour, not face | "don't change the font type" |
| 2026-09-13 | Trading UI | Use the glasslab button set; never redraw | "you changed the icons to be completely different" |
| 2026-09-13 | Gallery | Controls 18–30% of card width, widgets 60–75% | "these two are too large? Are you learning?" |
| 2026-09-12 | Deck | Never restyle a slide title | "don't change the styling ever" |
| 2026-09-08 | Trading UI | alert-creation is the reference palette | first pass rejected as "so ugly" |
| 2026-09-08 | Trading UI | Pill chips with the glass rim/fill | |
| 2026-09-07 | Website | Bento clips float at natural size | after ~10 tries; measured off the Framer site |
