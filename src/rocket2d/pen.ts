import { clamp, mix, rnd } from "../rocket3d/ease";
/** Coverage of each ink, 0 to 1: amber, turquoise, navy. Nothing at all is bare paper. In between is a ruled tint. */
export const ink = (a = 0, t = 0, b = 0) => `rgb(${Math.round(a * 255)} ${Math.round(t * 255)} ${Math.round(b * 255)})`;
export const PAPER = ink(), NAVY = ink(0, 0, 1), NIGHT = ink(0, 1, 1), AMBER = ink(1), TEAL = ink(0, 1), MOSS = ink(1, 1), BLACK = ink(1, 0, 1), SHADE = ink(0, 0.42), GLOW = ink(0.45);
export type C = CanvasRenderingContext2D; export type P = [number, number];
export const TAU = Math.PI * 2;
/** Drawn effects move on threes, like film cartoons. */
export const step = (t: number, fps = 15) => Math.floor(t * fps + 1e-4) / fps;
export const go = (c: C, f: () => void) => { c.save(); f(); c.restore(); };
export const fill = (c: C, color: string) => { c.fillStyle = color; c.fill(); };
export const line = (c: C, color: string, w: number, cap: CanvasLineCap = "round") => { c.strokeStyle = color; c.lineWidth = w; c.lineCap = cap; c.lineJoin = "round"; c.stroke(); };
export const poly = (c: C, p: P[], close = true) => { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); if (close) c.closePath(); };
/** A smooth curve through points. */
export const curve = (c: C, p: P[], close = true, k = 0.5) => {
  const n = p.length, at = (i: number) => (close ? p[(i + n) % n] : p[clamp(i, 0, n - 1)]); c.beginPath(); c.moveTo(...p[0]);
  for (let i = 0; i < (close ? n : n - 1); i++) { const a = at(i - 1), b = at(i), d = at(i + 1), e = at(i + 2); c.bezierCurveTo(b[0] + ((d[0] - a[0]) * k) / 3, b[1] + ((d[1] - a[1]) * k) / 3, d[0] - ((e[0] - b[0]) * k) / 3, d[1] - ((e[1] - b[1]) * k) / 3, d[0], d[1]); }
  if (close) c.closePath();
};
export const oval = (c: C, x: number, y: number, rx: number, ry = rx, rot = 0) => { c.beginPath(); c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, TAU); };
export const dot = (c: C, x: number, y: number, r: number, color: string) => { oval(c, x, y, r); fill(c, color); };
/** A rectangle cut with scissors: never quite square. */
export const cut = (c: C, x: number, y: number, w: number, h: number, seed = 0, j = 4) => { const d = (n: number) => (rnd(seed + n) - 0.5) * 2 * j; poly(c, [[x + d(1), y + d(2)], [x + w + d(3), y + d(4)], [x + w + d(5), y + h + d(6)], [x + d(7), y + h + d(8)]]); };
export const slab = (c: C, x: number, y: number, w: number, h: number, r: number) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
/** A stroke that swells and thins, for smears, curls and speed lines. */
export const brush = (c: C, p: P[], w0: number, w1: number, w2 = w0) => {
  const l: P[] = [], r: P[] = [], n = p.length - 1;
  p.forEach(([x, y], i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(n, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = i / n, w = (u < 0.5 ? mix(w0, w1, u * 2) : mix(w1, w2, u * 2 - 1)) / 2, nx = (-(b[1] - a[1]) / d) * w, ny = ((b[0] - a[0]) / d) * w; l.push([x + nx, y + ny]); r.unshift([x - nx, y - ny]); });
  poly(c, [...l, ...r]);
};
export const arcPts = (x: number, y: number, r: number, a: number, b: number, n = 20, ry = r): P[] => Array.from({ length: n + 1 }, (_, i) => { const q = mix(a, b, i / n); return [x + Math.cos(q) * r, y + Math.sin(q) * ry]; });
export const CLARENDON = "900 PXpx Besley", FUTURA = "800 PXpx Jost", LISTING = "700 PXpx 'IBM Plex Mono'";
export const text = (c: C, s: string, x: number, y: number, px: number, color: string, font = FUTURA, align: CanvasTextAlign = "center", space = 0) => { c.font = font.replace("PX", String(px)); c.textAlign = align; c.textBaseline = "alphabetic"; c.letterSpacing = `${space}px`; c.fillStyle = color; c.fillText(s, x, y); c.letterSpacing = "0px"; };

/** Clouds and smoke: many puffs share one outline, one shadow and one light side, so they read as one drawn cloud. */
export type Puff = [number, number, number];
export const smoke = (c: C, puffs: Puff[], o: { light?: string; dark?: string; edge?: string; w?: number; from?: P; curls?: number; seed?: number } = {}) => {
  const { light = PAPER, dark = SHADE, edge = NAVY, w = 6, from = [-0.26, -0.3], curls = 0, seed = 0 } = o, live = puffs.filter((p) => p[2] > 0.5);
  const all = (k: number, d: number, dx: number, dy: number, color: string) => { c.beginPath(); for (const [x, y, r] of live) { const q = Math.max(0, r * k + d); c.moveTo(x + dx * r + q, y + dy * r); c.arc(x + dx * r, y + dy * r, q, 0, TAU); } fill(c, color); };
  if (w) all(1, w, 0, 0, edge); all(1, 0, 0, 0, dark); all(0.8, 0, from[0], from[1], light);
  if (curls) live.forEach(([x, y, r], i) => { if (rnd(i * 7.7 + seed) > curls || r < 34) return; const a = 0.15 + rnd(i + seed) * 0.5; brush(c, Array.from({ length: 13 }, (_, k) => { const u = k / 12, q = a + u * 1.55; return [x + Math.cos(q) * r * 0.74, y + Math.sin(q) * r * 0.74] as P; }), 1, Math.min(10, r * 0.1), 1); fill(c, edge); });
};
/** Fire: a ragged tongue. Redrawn on threes. Points down from 0,0. */
export const tongue = (c: C, w: number, len: number, t: number, seed: number, color: string, wild = 1) => {
  const n = 9, L: P[] = [], R: P[] = [], q = Math.floor(t * 18 + 1e-4);
  for (let i = 0; i <= n; i++) { const u = i / n, body = Math.sin(Math.PI * (0.3 + 0.7 * u) ** 0.9) * 1.02, lick = i % 2 ? 1.16 : 0.84, j = (k: number) => (rnd(q * 3.1 + i * 7 + seed + k) - 0.5) * 0.3 * wild * u; L.push([-w * body * (lick + j(1)) + j(5) * w, len * (u + (i % 2 ? 0.03 : 0))]); R.push([w * body * ((i % 2 ? 0.86 : 1.14) + j(2)) + j(5) * w, len * (u + (i % 2 ? 0 : 0.03))]); }
  curve(c, [...L.slice(0, n), [(rnd(q + seed) - 0.5) * w * 0.7 * wild, len * (1.04 + 0.12 * rnd(q + seed + 3) * wild)], ...R.slice(0, n).reverse()], true, 0.75); fill(c, color);
};
/** A small star snipped out of the sky. */
export const star = (c: C, x: number, y: number, r: number, color = PAPER, n = 4, inner = 0.3, rot = 0) => { poly(c, Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * TAU - Math.PI / 2 + rot, q = i % 2 ? r * inner : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q] as P; })); fill(c, color); };
