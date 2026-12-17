# Design decision log

Newest first. Each entry: date · world · decision · the owner's words where we
have them · what it superseded. Reconstructed from past sessions up to
2026-12-11; new entries are added as decisions are confirmed.

| Date | World | Decision | Owner's words / note |
|---|---|---|---|
| 2026-12-17 | Website (chat) | Santa skates on a slab of frosted glass (canvas): a milky top face 23px deep (white 4→11%, a sparse faint grain, a slow diagonal sheen), a 10% back edge, a 30% bright lip, a front face fading 10→1%; his reflection mirrored at the skates, squashed to 55%, 20% opacity, through the face; skate marks etched brighter in the frost. Replaces the frost band | "can you make santa skate on frosted glass" |
| 2026-12-17 | Website (chat) | Santa recoloured to the owner's reference (a muted pixel-art skier): dusty rose suit/hat (#5E2333→#B65466), mustard ochre sack (#6E4618→#D9A24A), teal gloves (#163F39→#43978A), off-white fur with pinkish-grey shade (#B9A7AF→#F4ECEE), near-black boots/eyes; mapped per colour family by lightness; the sack/body/pompom move as one (a counter-sway had opened a 1px seam). Rebuild: scripts/santa-sprite | "change santa's colors more to this" |
| 2026-12-17 | Website (chat) | Santa pushes more often at the same pace: glide 0.5s (was 1.2); average speed unchanged at 84.9 px/s, pushes 6.9 per 10s (was 4.7) | "show the legs moving more often but dont make the animation faster" |
| 2026-12-17 | Website (chat) | Santa slower and stroking more: speed 45–100 px/s (was 75–160), glide 1.2s (was 1.9), push out 0.42 · hold 0.08 · back 0.44, push reaches 14px back (was 12) | "now the santa is going too fast and isn't moving his legs enough" |
| 2026-12-17 | Website (chat) | Santa's strides long and flowing: per side a 0.76s stroke (ease out 0.34 · hold 0.06 · ease back 0.36, read from a smooth extension curve into 6 poses per side) then a 1.9s glide; speed 75–160 px/s, eased up through the push and ebbing slowly through the glide with no steps (≈340px per stroke, ~2.8× before); lean eased slower (rate 5) | "Make each skating glide cover significantly more distance … long, flowing skating strides" |
| 2026-12-17 | Website (chat) | Santa drawn at 80% (57px tall on screen), sprite smoothed at that fractional scale; chips scale with him | "can we make the santa 20% smaller" |
| 2026-12-17 | Website (chat) | Santa skates, not walks: 7 poses (glide; left push ×3; right push ×3), knees bent, both skates always on the ice, no lift, no bounce; a stroke slides one skate diagonally out and back (blade turned out and foreshortened, toward us for the left, away for the right), holds, slides back: 0.42s stroke + 1.1s glide per side (28% / 72%); speed surges in the stroke and coasts through the glide with no step; ice chips only while a skate pushes out; sack/pompom sway against the weight. Replaces the 4-phase walking-like cycle | "make it look like ice skating, NOT walking" |
| 2026-12-17 | Website (chat) | Santa skates a straight run with small turns (a 7px wave, no loops or spins), sliding: his place on the run moves at a speed that surges through each push and coasts through each glide (58–130 px/s), separate from the 4-phase leg cycle (left push · together · right push · together, 4 frames each, skates kept on the ice); forward lean 0.05 rad + a touch per push; strip 124 tall; frost band covers the wave | "not going in circles only in a direct line, but i want him to slide" · the 4-phase cycle · "no spins, just small turns" |
| 2026-12-17 | Website (chat) | Santa ice skates instead of skiing (SantaSkate.tsx, public/chat/santa-skate.png, 16 frames 84×71 art px, 1 art px = 1 screen px, nearest-neighbour, 14fps): top half = the owner's sheet snapped to a true pixel grid in its own palette, poles/skis removed; legs, fur cuffs, boots and blades drawn in that palette/outline, alternating glide → push (knee opens) → lift and recover, never in sync; 1px dip per push, weight shift, sack + pompom lag 2 frames, gloves counter-swing; extra lean per push. Ice: frosty band + edge line + glints, two curved fading skate marks, ice chips from the pushing blade, drifting snowflakes. Same path, guards and clipping as the skiing one (which it replaces) | "change Santa from skiing to ice skating" |
| 2026-12-17 | Website (chat) | A pixel-art Santa skis the panel's empty strip above the question bar (SantaSki.tsx, one canvas, 168 tall on screen, clipped, no pointer events): the owner's sprite sheet cut to 8 transparent frames (public/chat/santa-ski.png, 142×128 @2×, aligned on the skis), 64px tall, 12fps; in from the left, two loop-de-loops (prolate cycloid), gravity-ish speed, eased lean along the track, fading dotted trail (white 32%, 2.2s), out right, 1.6s pause, repeat. Fades out when the conversation reaches the strip; off with reduced motion | the owner's brief + "Pixel Santa Skiing Sprite Sheet.png" |
| 2026-12-17 | Website (chat) | The side panel stays open from page to page (≥641, for the visit: sessionStorage ask-me:open): a head script reserves its room before first paint (html.am-open + am-restore, no slide), the panel comes back without a slide or taking focus; closing clears it; phones don't carry it over. Chat hydrates client:load | "once open and i switch pages it should stay open at all times" |
| 2026-12-17 | Website (chat) | The chat as a full-height side panel (≥641): fixed to the right edge, 420 wide on screen, slides in from the right (0.36s, [.22,1,.36,1]); ≥1024 the body's right margin grows by the same width in step (html.am-open) so the page and sticky header reflow left; 641–1023 it slides over with a left shadow; no corners, rim cut to the left hairline; phones unchanged (full screen). Replaces the floating card under the header | "more as a side panel that opens up at the side and pushes all the content to the left. its a full height panel" |
| 2026-12-17 | Website (chat) | Panel title "Ask Valentina" (corner pill too) with a "Beta" tag after it: 20 tall, 8 in, 12/500 at 60% ink, 6% fill + 14% rim, 8 from the title, centred on it | "Change this to Ask Valentina and add a beta tag next to it" |
| 2026-12-17 | Website (chat) | No send button: Enter sends (Shift+Enter a new line), `enterkeyhint="send"` labels the phone keyboard's key; the input runs the full width, 16 in on both sides | "actually remove the button with the arrow" |
| 2026-12-17 | Website (chat) | Chat header 12 above and below the close button (56 tall), right 8 so the icon keeps the 16 line; was 8 (48) | "add a bit more top and bottom padding, the title looks crammed" |
| 2026-12-17 | Website (chat) | Chat panel corner = the site's container radius, 12px zoomed (15 on screen), as the case studies' dark containers; replaces the concentric 24 of the row below | "the radius should match the radius of the other containers within this website" |
| 2026-12-17 | Website (chat) | Chat panel tightened to the PDF's even insets + concentric corner (p6, p10, p18): inset 16 on screen everywhere; header = 32 close button + 8 all round (48 tall), icon 16 from top/right, title 16 in; panel radius 16 + 8 = 24. Supersedes the 24 inset and 64 header of the row below | "this needs to be tighter. look back at the pdf I uploaded" |
| 2026-12-17 | Website (chat) | Chat panel inside spacing, on-screen px: one 24 inset for header, conversation and question bar (title, answers, chips, input edge and close icon all 24 from the edge); header 16 vertical; turns 24 apart, 16 within, paragraphs 12; tabs 20 apart, chips 8 apart, 32 tall, 16 in; links the pill size (32 tall, 20 in); input and send 48 | "fix all the inside padding within the container" |
| 2026-12-17 | Website (chat) | Chat panel type on the site scale, on-screen px (÷ --zoom): title 18/500, answers + input 16/400/1.5, tabs 14/500, chips 14/400, case-study links 14/500, counter 12; ink 60/45/30% (was 15, 14.5, 13.5, 12.5, 11.5 page px, ×1.25 on desktop) | "align the font style and size here to the font on the other pages" |
| 2026-12-17 | Website (chat) | The "Ask me anything" panel as dark glass, frosted: the containers' sheen + 14% rim (Website.astro list names .am-panel) over a 78% surface with a 24px backdrop blur, the containers' drop shadow plus a deeper float shadow, its own inset line removed, inner dividers 7% white | "lets make this box more glass like similarly to the containers" |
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
