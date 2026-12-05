# STRATEGY — Draw the Cutest Puppy

## The entry
**"Boot-Pup"** — a baby sable Pembroke corgi puppy sitting inside one
oversized terracotta rain boot, front paws hooked over the rim, one paw
lifted mid-wave. A tiny daisy tucks behind one flopped ear. One ear stands
upright with a cowlick tuft; the other flops forward. The puppy is the whole
image — nothing else competes for attention.

## Why it should win pairwise judging

**1. Cuteness at first glance.** The judge sees the puppy before anything
else. Oversized glossy eyes with double catchlights, a heart-shaped nose, a
lopsided smile with a tiny pink tongue tip, freckles, and blush give an
instant "aww" before any analysis kicks in. In pairwise voting, the first
glance usually decides.

**2. Craft that reads as handmade.** The piece is rendered in a paper-cut /
felt style: soft shapes, visible stitching, a stitched halo behind the head,
and a warm, restrained palette — fur `#E8B26A`, cream `#FFF4DE`, boot
`#C85C4B`, mint background `#CFE8DC`. The close-crop composition keeps the
face large and the frame clean; nothing is cluttered or noisy. Every edge is
deliberate — the style is the craft, not a filter applied on top.

**3. Originality through character, not gimmick.** The too-big boot, the
mismatched ears, and one squished cheek turn a generic cute puppy into a
specific character with a story: a tiny dog who climbed into a boot that is
far too big for it. It feels handmade and a little odd, which is exactly
what separates it from a stock cartoon puppy.

**4. Fit to the brief.** The image is clearly one cute puppy, drawn entirely
with code — no photo, no stock asset, no external image of any kind.

## Technical approach

- `main.ts`, pure Node 22 standard library only — no dependencies, no
  network, nothing to install.
- A hand-written pixel rasterizer draws the scene shape by shape (ellipses,
  polygons, arcs, stitches), then a hand-written PNG encoder (zlib deflate
  + CRC32) writes the file.
- Output is exactly 1024×1024 PNG, 59,828 bytes — well under the 1 MiB
  limit. The program writes only to `/output/entry.png`.

## Validation

- Mock judge (Kimi 3.1 Pro) criteria score: **7/10** — passing the ≥7 bar.
  Praised: the eyes, nose, tongue, and palette. Noted: boot anatomy is
  slightly muddled and the styling is charming rather than truly original.
  That feedback is accepted as-is; the entry leans on cuteness and craft
  rather than claiming radical novelty.

## Risks, noted honestly

- The flopped ear reads slightly bear-like at a quick glance.
- The boot opening reads slightly bowl-like rather than clearly a boot rim.
- The daisy is small and easy to miss.

None of these breaks the read of "one cute puppy in a boot", and fixing
them would risk the proportions that make the face work — so they are
accepted as known trade-offs, not hidden.

## Bottom line

Boot-Pup wins by being the cutest thing in the pair at first glance, then
backing it up with clean craft and a memorable, handmade character. The
boot is the joke, the face is the hook, and the code is fully self-contained.
