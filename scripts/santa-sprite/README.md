# Santa skating sprite (chat panel)

Builds `public/chat/santa-skate.png` (13 poses, 84×71 art px each) for
`src/components/website/SantaSkate.tsx`.

- `santa-top.png`: the owner's "Pixel Santa Skiing Sprite Sheet.png" (frame 1),
  background removed and snapped to a 4px art grid, 28 colours.
- `python3 build.py`: draws the poses (top half from `santa-top.png`, legs,
  boots and skates drawn in its palette) into `santa-skate-orig.png`.
- `python3 recolor.py`: maps it onto the reference palette (dusty rose, ochre
  sack, teal gloves, off-white fur) and writes `santa-skate.png`; copy that to
  `public/chat/`. Preview images land next to the scripts; don't commit them.
