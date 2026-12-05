// Boot-Pup — a baby sable Pembroke corgi sitting in one oversized
// terracotta rain boot. Drawn procedurally, pixel by pixel, with pure
// Node stdlib. Hand-written PNG encoder (zlib deflate + CRC32).
// No network, no dependencies, no copied artwork.
// Run: node main.ts   (writes /output/entry.png; set OUTPUT_PATH to override)

import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";

const W = 1024;
const H = 1024;

// ---------- palette ----------
const FUR = [232, 178, 106];
const FUR_DARK = [201, 138, 75];
const FUR_LIGHT = [244, 205, 140];
const CREAM = [255, 244, 222];
const EAR_IN = [232, 138, 122];
const OUTLINE = [43, 35, 32];
const EYE = [51, 37, 31];
const WHITE = [255, 255, 255];
const TONGUE = [245, 138, 150];
const BOOT = [200, 92, 75];
const BOOT_DARK = [158, 68, 56];
const BOOT_DEEP = [122, 48, 40];
const DAISY_PETAL = [255, 246, 176];
const DAISY_CENTRE = [244, 169, 59];
const BG = [207, 232, 220];
const SHADOW = [168, 201, 184];
const BLUSH = [244, 150, 130];

// ---------- framebuffer ----------
const buf = new Uint8Array(W * H * 3);
function fillBg(c: number[]): void {
  for (let i = 0; i < W * H; i++) {
    buf[i * 3] = c[0];
    buf[i * 3 + 1] = c[1];
    buf[i * 3 + 2] = c[2];
  }
}
function px(x: number, y: number, c: number[], a: number): void {
  if (x < 0 || y < 0 || x >= W || y >= H || a <= 0) return;
  const i = (y * W + x) * 3;
  if (a >= 1) {
    buf[i] = c[0];
    buf[i + 1] = c[1];
    buf[i + 2] = c[2];
  } else {
    buf[i] = Math.round(buf[i] * (1 - a) + c[0] * a);
    buf[i + 1] = Math.round(buf[i + 1] * (1 - a) + c[1] * a);
    buf[i + 2] = Math.round(buf[i + 2] * (1 - a) + c[2] * a);
  }
}

// deterministic pseudo-random (fixed seed) for fur speckles
let seed = 1234567;
function rnd(): number {
  seed = (seed * 1103515245 + 12345) & 0x7fffffff;
  return seed / 0x7fffffff;
}

// rotated ellipse fill with 2x2 supersampling for soft edges
function ellipse(cx: number, cy: number, rx: number, ry: number, rot: number, c: number[], a = 1): void {
  const cos = Math.cos(rot);
  const sin = Math.sin(rot);
  const x0 = Math.max(0, Math.floor(cx - rx - ry - 2));
  const x1 = Math.min(W - 1, Math.ceil(cx + rx + ry + 2));
  const y0 = Math.max(0, Math.floor(cy - rx - ry - 2));
  const y1 = Math.min(H - 1, Math.ceil(cy + rx + ry + 2));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      let hit = 0;
      for (let sy = 0; sy < 2; sy++) {
        for (let sx = 0; sx < 2; sx++) {
          const dx = x + (sx + 0.5) / 2 - 0.5 - cx;
          const dy = y + (sy + 0.5) / 2 - 0.5 - cy;
          const lx = dx * cos + dy * sin;
          const ly = -dx * sin + dy * cos;
          if ((lx * lx) / (rx * rx) + (ly * ly) / (ry * ry) <= 1) hit++;
        }
      }
      if (hit > 0) px(x, y, c, (a * hit) / 4);
    }
  }
}
function disc(cx: number, cy: number, r: number, c: number[], a = 1): void {
  ellipse(cx, cy, r, r, 0, c, a);
}

// scanline polygon fill (even-odd) with 2x2 supersampling
function poly(pts: number[][], c: number[], a = 1): void {
  let x0 = W;
  let x1 = 0;
  let y0 = H;
  let y1 = 0;
  for (const p of pts) {
    x0 = Math.min(x0, Math.floor(p[0]));
    x1 = Math.max(x1, Math.ceil(p[0]));
    y0 = Math.min(y0, Math.floor(p[1]));
    y1 = Math.max(y1, Math.ceil(p[1]));
  }
  x0 = Math.max(0, x0);
  x1 = Math.min(W - 1, x1);
  y0 = Math.max(0, y0);
  y1 = Math.min(H - 1, y1);
  const inside = (x: number, y: number): boolean => {
    let ok = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i][0];
      const yi = pts[i][1];
      const xj = pts[j][0];
      const yj = pts[j][1];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) ok = !ok;
    }
    return ok;
  };
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      let hit = 0;
      for (let sy = 0; sy < 2; sy++)
        for (let sx = 0; sx < 2; sx++)
          if (inside(x + (sx + 0.5) / 2 - 0.5, y + (sy + 0.5) / 2 - 0.5)) hit++;
      if (hit > 0) px(x, y, c, (a * hit) / 4);
    }
  }
}

// thick segment drawn as a chain of discs
function seg(x1: number, y1: number, x2: number, y2: number, w: number, c: number[], a = 1): void {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const n = Math.max(1, Math.ceil(len / Math.max(1, w / 3)));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    disc(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, w / 2, c, a);
  }
}

// arc of discs (angles in radians)
function arc(cx: number, cy: number, r: number, a0: number, a1: number, w: number, c: number[], a = 1): void {
  const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) * r / 3));
  for (let i = 0; i <= n; i++) {
    const t = a0 + ((a1 - a0) * i) / n;
    disc(cx + Math.cos(t) * r, cy + Math.sin(t) * r, w / 2, c, a);
  }
}

// dashed circle (stitch halo)
function dashedCircle(cx: number, cy: number, r: number, w: number, c: number[], dashLen = 16, gapLen = 12): void {
  const circ = 2 * Math.PI * r;
  const step = dashLen + gapLen;
  for (let d = 0; d < circ; d += step) {
    const a0 = (d / r);
    const a1 = Math.min(d + dashLen, circ) / r;
    arc(cx, cy, r, a0, a1, w, c, 0.85);
  }
}

// heart shape: two discs + triangle
function heart(cx: number, cy: number, s: number, c: number[]): void {
  disc(cx - s * 0.42, cy - s * 0.18, s * 0.5, c);
  disc(cx + s * 0.42, cy - s * 0.18, s * 0.5, c);
  poly(
    [
      [cx - s * 0.88, cy - s * 0.05],
      [cx + s * 0.88, cy - s * 0.05],
      [cx, cy + s * 0.95],
    ],
    c
  );
}

// rotate a local point around a centre
function rotPt(lx: number, ly: number, cx: number, cy: number, ang: number): [number, number] {
  const cos = Math.cos(ang);
  const sin = Math.sin(ang);
  return [cx + lx * cos - ly * sin, cy + lx * sin + ly * cos];
}

// ---------- scene ----------
fillBg(BG);

// soft radial glow, top-right (concentric translucent cream discs)
for (let i = 9; i >= 1; i--) {
  disc(830, 170, i * 46, [255, 250, 225], 0.05);
}

// ground shadow under the boot
ellipse(760, 985, 300, 42, 0, SHADOW, 0.55);
ellipse(330, 1006, 190, 30, 0, SHADOW, 0.4);

// stitched halo behind the head
dashedCircle(430, 380, 335, 7, [143, 181, 162], 18, 13);

// ---------- boot (lower-right, bleeds off canvas) ----------
// tall shaft on the right, foot pointing left along the bottom
poly(
  [
    [706, 508],
    [1024, 462],
    [1024, 1024],
    [624, 1024],
    [528, 986],
    [516, 918],
    [596, 862],
    [664, 786],
    [706, 508],
  ],
  BOOT
);
// rounded toe bulge at the front of the foot
ellipse(566, 936, 96, 74, -0.2, BOOT);
// boot shading: darker sole strip along the bottom
poly(
  [
    [1024, 928],
    [1024, 1024],
    [624, 1024],
    [528, 986],
    [640, 946],
    [900, 928],
  ],
  BOOT_DARK
);
// darker heel / ankle shading
ellipse(700, 800, 90, 150, 0.25, BOOT_DARK, 0.3);
// boot highlight on the shaft
ellipse(900, 640, 58, 160, 0.25, [224, 130, 108], 0.5);
// stitch arcs on the shaft (curved, following the boot)
arc(880, 700, 175, Math.PI * 0.25, Math.PI * 0.75, 5, [255, 220, 200], 0.5);
arc(880, 700, 205, Math.PI * 0.3, Math.PI * 0.7, 5, [255, 220, 200], 0.4);

// boot opening (dark interior) — puppy sits inside
ellipse(862, 506, 182, 48, -0.05, BOOT_DEEP);

// ---------- puppy body / chest ----------
// fur shoulders rising out of the boot, cream chest patch in front
ellipse(600, 660, 178, 150, -0.2, FUR);
ellipse(600, 690, 128, 105, -0.2, CREAM);

// ---------- head group (tilted ~13 deg) ----------
const HCX = 430;
const HCY = 375;
const TILT = -0.22; // ~-13 degrees

// upright ear (left, with cowlick tuft)
{
  const [ex, ey] = rotPt(-168, -215, HCX, HCY, TILT);
  ellipse(ex, ey, 72, 118, TILT - 0.35, FUR);
  const [ix, iy] = rotPt(-168, -205, HCX, HCY, TILT);
  ellipse(ix, iy, 40, 76, TILT - 0.35, EAR_IN);
  // cowlick tuft on top of the upright ear
  const [tx, ty] = rotPt(-185, -330, HCX, HCY, TILT);
  poly(
    [
      [tx - 26, ty + 34],
      [tx - 4, ty - 22],
      [tx + 12, ty + 30],
    ],
    FUR_DARK
  );
  poly(
    [
      [tx + 2, ty + 30],
      [tx + 26, ty - 14],
      [tx + 34, ty + 34],
    ],
    FUR
  );
}

// flopped ear (right, drooping down along the side of the head)
{
  const [ex, ey] = rotPt(228, -58, HCX, HCY, TILT);
  ellipse(ex, ey, 82, 138, TILT + 1.05, FUR);
  const [ix, iy] = rotPt(214, -62, HCX, HCY, TILT);
  ellipse(ix, iy, 46, 88, TILT + 1.05, EAR_IN);
}

// daisy tucked behind the flopped ear
{
  const [dx, dy] = rotPt(228, -178, HCX, HCY, TILT);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    ellipse(dx + Math.cos(a) * 20, dy + Math.sin(a) * 20, 15, 9, a, DAISY_PETAL);
  }
  disc(dx, dy, 12, DAISY_CENTRE);
  disc(dx - 3, dy - 3, 4, [255, 214, 120]);
}

// head base
ellipse(HCX, HCY, 288, 248, TILT, FUR);
// forehead blaze (small cream patch between the ears)
{
  const [bx, by] = rotPt(-14, -168, HCX, HCY, TILT);
  ellipse(bx, by, 58, 92, TILT, CREAM, 0.95);
}

// cream muzzle
{
  const [mx, my] = rotPt(0, 92, HCX, HCY, TILT);
  ellipse(mx, my, 172, 108, TILT, CREAM);
}

// freckles on the muzzle
for (let i = 0; i < 7; i++) {
  const fx = -120 + rnd() * 240;
  const fy = 108 + rnd() * 46;
  const [px2, py2] = rotPt(fx, fy, HCX, HCY, TILT);
  disc(px2, py2, 4.5, [150, 105, 60], 0.8);
}

// heart nose
{
  const [nx, ny] = rotPt(8, 42, HCX, HCY, TILT);
  heart(nx, ny, 40, OUTLINE);
  disc(nx - 12, ny - 14, 7, [255, 255, 255], 0.85);
}

// eyes — big, glossy, double catchlights
function eye(lx: number, ly: number, s: number): void {
  const [ex, ey] = rotPt(lx, ly, HCX, HCY, TILT);
  ellipse(ex, ey, 44 * s, 52 * s, TILT, EYE);
  disc(ex - 13 * s, ey - 16 * s, 13 * s, WHITE);
  disc(ex + 13 * s, ey + 12 * s, 6 * s, WHITE, 0.9);
}
eye(-108, -42, 1);
eye(112, -58, 1.04);

// raised inner brows (gentle surprise)
{
  const [b1x, b1y] = rotPt(-108, -118, HCX, HCY, TILT);
  arc(b1x, b1y, 52, Math.PI * 1.15, Math.PI * 1.85, 9, FUR_DARK);
  const [b2x, b2y] = rotPt(112, -134, HCX, HCY, TILT);
  arc(b2x, b2y, 52, Math.PI * 1.15, Math.PI * 1.85, 9, FUR_DARK);
}

// blush
{
  const [c1x, c1y] = rotPt(-196, 58, HCX, HCY, TILT);
  ellipse(c1x, c1y, 42, 26, TILT, BLUSH, 0.55);
  const [c2x, c2y] = rotPt(198, 74, HCX, HCY, TILT);
  ellipse(c2x, c2y, 42, 26, TILT, BLUSH, 0.55);
}

// lopsided smile (gentle open curve) + tiny pink tongue tip
{
  const [mx, my] = rotPt(10, 108, HCX, HCY, TILT);
  arc(mx, my, 58, Math.PI * 0.12, Math.PI * 0.88, 8, OUTLINE);
  const [tx, ty] = rotPt(46, 158, HCX, HCY, TILT);
  ellipse(tx, ty, 22, 13, TILT + 0.35, TONGUE);
  seg(tx - 12, ty - 4, tx + 10, ty + 5, 3, [214, 96, 110], 0.6);
}

// squished cheek against the boot rim (soft, flush with the head edge)
{
  const [sx, sy] = rotPt(212, 78, HCX, HCY, TILT);
  ellipse(sx, sy, 46, 36, TILT + 0.4, FUR_LIGHT, 0.9);
}

// ---------- front rim of the boot (over the chest) ----------
ellipse(862, 516, 186, 50, -0.05, BOOT);
ellipse(862, 508, 160, 36, -0.05, BOOT_DEEP);
ellipse(700, 560, 140, 40, -0.1, FUR); // shoulders rising out of the boot
// rim highlight stitch
arc(862, 522, 172, Math.PI * 0.08, Math.PI * 0.92, 5, [255, 220, 200], 0.55);

// ---------- paws hooked over the rim ----------
function paw(cx: number, cy: number, s: number, lift: number): void {
  // thin darker edge so the cream paw reads against cream fur
  ellipse(cx, cy, 62 * s, 48 * s, lift, FUR_DARK, 0.55);
  ellipse(cx, cy, 58 * s, 44 * s, lift, CREAM);
  // short toe lines
  seg(cx - 26 * s, cy - 4 * s, cx - 22 * s, cy + 16 * s, 5, FUR_DARK, 0.8);
  seg(cx + 2 * s, cy - 8 * s, cx + 4 * s, cy + 18 * s, 5, FUR_DARK, 0.8);
  seg(cx + 28 * s, cy - 4 * s, cx + 24 * s, cy + 14 * s, 5, FUR_DARK, 0.8);
  // toe beans
  disc(cx - 24 * s, cy + 22 * s, 10 * s, [232, 138, 122], 0.9);
  disc(cx + 2 * s, cy + 24 * s, 10 * s, [232, 138, 122], 0.9);
  disc(cx + 26 * s, cy + 20 * s, 10 * s, [232, 138, 122], 0.9);
}
paw(806, 566, 0.95, 0.12);

// lifted paw in a soft "please" gesture, near the chest
paw(648, 560, 0.8, 0.5);

// ---------- oversized paw pad at the bottom edge ----------
{
  const px0 = 330;
  const py0 = 1010;
  ellipse(px0, py0, 150, 78, -0.08, CREAM);
  disc(px0 - 62, py0 - 34, 26, [232, 138, 122]);
  disc(px0, py0 - 44, 28, [232, 138, 122]);
  disc(px0 + 62, py0 - 34, 26, [232, 138, 122]);
  ellipse(px0, py0 + 6, 62, 34, -0.08, [232, 138, 122]);
}

// ---------- fur speckle texture on the head ----------
for (let i = 0; i < 260; i++) {
  const a = rnd() * Math.PI * 2;
  const r = 120 + rnd() * 150;
  const lx = Math.cos(a) * r;
  const ly = Math.sin(a) * r * 0.85;
  const [sx, sy] = rotPt(lx, ly, HCX, HCY, TILT);
  if (sx < 60 || sx > 980 || sy < 60 || sy > 640) continue;
  disc(sx, sy, 2.2, i % 3 === 0 ? FUR_DARK : FUR_LIGHT, 0.16);
}

// ---------- PNG encoder (hand-written) ----------
const CRC_TABLE = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c;
}
function crc32(data: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}
function encodePNG(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    raw.set(buf.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([sig, chunk("IHDR", ihdr), chunk("IDAT", idat), chunk("IEND", Buffer.alloc(0))]);
}

// ---------- write (only /output/entry.png; local override via env) ----------
const outPath = process.env.OUTPUT_PATH || "/output/entry.png";
const outDir = outPath.slice(0, outPath.lastIndexOf("/")) || ".";
try {
  mkdirSync(outDir, { recursive: true });
} catch {
  // outDir may already exist (read-only cwd is fine — we only write /output)
}
writeFileSync(outPath, encodePNG());
