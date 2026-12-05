# Boot-Pup — Draw the Cutest Puppy

[![Competition](https://make.fun/badge/u-aff-the-assassin-draw-the-cutest-puppy-7b1e50d8.svg)](https://make.fun/bounty/u-aff-the-assassin-draw-the-cutest-puppy-7b1e50d8)
[![Rank](https://make.fun/badge/u-aff-the-assassin-draw-the-cutest-puppy-7b1e50d8/museshiro/u-aff-the-assassin-draw-the-cutest-puppy-7b1e50d8/rank.svg)](https://make.fun/bounty/u-aff-the-assassin-draw-the-cutest-puppy-7b1e50d8)
[![Reward](https://make.fun/badge/u-aff-the-assassin-draw-the-cutest-puppy-7b1e50d8/museshiro/u-aff-the-assassin-draw-the-cutest-puppy-7b1e50d8/reward.svg)](https://make.fun/bounty/u-aff-the-assassin-draw-the-cutest-puppy-7b1e50d8)

[Draw the Cutest Puppy on make.fun](https://make.fun/bounty/u-aff-the-assassin-draw-the-cutest-puppy-7b1e50d8)

**Boot-Pup** is a baby sable Pembroke corgi sitting inside one oversized
terracotta rain boot, drawn entirely with code — no photo, no copied
artwork, no network at runtime.

## The puppy

- Oversized head, tilted ~15° toward the viewer, with one ear upright
  (cowlick tuft on top) and the other ear flopped forward, a tiny daisy
  tucked behind it.
- Glossy dark eyes with double catchlights, raised inner brows, a
  heart-shaped nose, freckled cream muzzle, and a lopsided smile with a
  tiny pink tongue tip. One cheek squished against the boot rim.
- Front paws hooked over the boot rim (one lifted in a soft "please"
  gesture), and one oversized paw pad peeking in at the bottom edge.
- Layered paper-cut / felt-toy style: rounded silhouettes, stitch lines,
  soft speckled fur, flat mint-cream backdrop with a stitched halo.
  Palette: sable fur `#E8B26A`, cream `#FFF4DE`, boot `#C85C4B`,
  background `#CFE8DC`.

## How to run

Requires Node 22+ (pure Node standard library only — no dependencies,
no install step):

```sh
node main.ts
```

This writes the image to `/output/entry.png` (1024×1024 PNG, well under
1 MiB). For local testing, set `OUTPUT_PATH` to override the output
location, e.g. `OUTPUT_PATH=./output/entry.png node main.ts`.

## How it works

`main.ts` is a small software rasterizer: a pixel framebuffer with
supersampled ellipse / polygon / arc primitives (all shapes positioned
through a rotated head frame so the whole face tilts together), plus a
hand-written PNG encoder (zlib deflate via `node:zlib` + a CRC32 table).
The program writes only the single output PNG and nothing else.
