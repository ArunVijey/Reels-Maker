import { clamp, drift, mix } from "../rocket3d/ease";
import { AMBER, BLACK, NAVY, PAPER, SHADE, TEAL, curve, dot, fill, go, line, oval, poly, slab, step, type C, type P } from "./pen";

/** Echo, redrawn flat: the same round dish, one amber eye, one brow, headset, tie and floating mitts. */
export type Mood = { yaw: number; pitch: number; roll: number; lean: number; hop: number; squash: number; stretch: number; gx: number; gy: number; lid: number; under: number; pupil: number; wide: number; brow: number; tilt: number; bend: number; lx: number; ly: number; la: number; rx: number; ry: number; ra: number; open: number; mouth: number; smile: number; sweat: number; fear: number; blush: number };
export const CALM: Mood = { yaw: 0, pitch: 0, roll: 0, lean: 0, hop: 0, squash: 0, stretch: 0, gx: 0, gy: 0, lid: 0.16, under: 0.04, pupil: 1, wide: 0, brow: 0, tilt: 0, bend: 0, lx: -205, ly: -95, la: -0.2, rx: 205, ry: -95, ra: 0.2, open: 0.35, mouth: 0, smile: 0.4, sweat: 0, fear: 0, blush: 0 };
export const mood = (o: Partial<Mood> = {}): Mood => ({ ...CALM, ...o });
export type Act = [number, Mood, number?][];
/** Snaps past the pose and settles, like a drawn character. */
export const snap = (p: number) => (p >= 1 ? 1 : 1 - Math.exp(-6.5 * p) * Math.cos(8.6 * p));
/** The pose at a moment. The first number is when the move starts, the last how long it takes to settle. */
export const acting = (t: number, k: Act): Mood => {
  const out = { ...k[0][1] } as Record<string, number>;
  for (let i = 1; i < k.length; i++) { const [at, to, len = 0.42] = k[i]; if (t < at) continue; const p = len < 0.03 ? 1 : snap(clamp((t - at) / len)), dip = len < 0.03 ? 0 : Math.max(0, 1 - (t - at) / 0.07) * clamp((t - at) / 0.03); for (const q in out) out[q] = mix(out[q], (to as Record<string, number>)[q], p); out.squash -= dip * 0.05; }
  return out as Mood;
};
const R = 190, E = 88, K = 6;

export type Hand = { x: number; y: number; a: number; open: number; side: number; grip?: number; s?: number; flat?: string };
export const drawHand = (c: C, { x, y, a, open, side, grip = 0, s = 1, flat }: Hand) => go(c, () => {
  c.translate(x, y); c.rotate(a); c.scale(side * s, s);      // drawn as the right hand, thumb on the inside
  const fingers = [-1, 0, 1].map((i) => ({ x: i * 21, r: i * (0.1 + open * 0.42), l: (54 - Math.abs(i) * 5) * (1 - grip * 0.55) }));
  const shape = (d: number, color: string) => {
    slab(c, -27 - d, 26 - d, 54 + d * 2, 26 + d * 2, 7 + d); fill(c, color); oval(c, 0, 2, 38 + d, 39 + d); fill(c, color);
    go(c, () => { c.translate(-30, 4); c.rotate(-0.55 - open * 0.55); slab(c, -13 - d, -34 - d, 26 + d * 2, 44 + d * 2, 13 + d); fill(c, color); });
    fingers.forEach((f) => go(c, () => { c.translate(f.x * 0.9, -16); c.rotate(f.r); slab(c, -12.5 - d, -f.l + 8 - d, 25 + d * 2, f.l + 12 + d * 2, 12.5 + d); fill(c, color); }));
  };
  if (flat) { shape(K * 0.9, flat); slab(c, -31, 24, 62, 32, 5); fill(c, flat); return; } shape(K * 0.9, NAVY); shape(0, PAPER);
  fingers.slice(0, 2).forEach((f, i) => { const g = fingers[i + 1], m = (f.x + g.x) * 0.45, r = (f.r + g.r) / 2; c.beginPath(); c.moveTo(m, -12); c.lineTo(m + Math.sin(r) * 16, -12 - 18 * (1 - grip * 0.5)); line(c, NAVY, 4.5); });
  slab(c, -29, 40, 58, 13, 4); fill(c, AMBER); slab(c, -31, 28, 62, 14, 5); fill(c, PAPER); line(c, NAVY, 4.5);
});

export type EchoOpt = { power?: number; loop?: number; hands?: { l?: Hand; r?: Hand }; noHands?: boolean; backTo?: boolean; keepBlink?: boolean };
/** Draws Echo standing at 0,0. `act` gives the pose at any moment, so loose parts can trail a little behind. */
export const drawEcho = (c: C, act: (t: number) => Mood, t: number, o: EchoOpt = {}) => {
  const m = act(t), late = act(t - 0.075), later = act(t - 0.13), { power = 1, backTo = false } = o, q = step(t, 30), f = m.fear, lt = o.loop ?? t;
  const jx = drift(q * 21, 6) * 4.5 * f, jy = drift(q * 24, 7) * 3 * f, b = (((lt * 0.27 + 0.13) % 1) + 1) % 1, blink = o.keepBlink === false ? 0 : b < 0.045 ? Math.sin((b / 0.045) * Math.PI) : 0, breathe = Math.sin(lt * 2.4) * 0.008;
  const sq = m.squash + breathe, head = (k: Mood) => ({ x: Math.sin(k.lean) * 250 + k.yaw * 26 + Math.sin(k.roll) * 150, y: -385 - k.hop * 300 - k.squash * 300 - k.stretch * 60 }), h = head(m), hl = head(late), dx = hl.x - h.x, dy = hl.y - h.y;
  /* ---- body ---- */
  go(c, () => {
    oval(c, 0, 6, 150 * (1 - m.hop), 16); fill(c, NAVY); c.translate(0, -m.hop * 300); c.transform(1, 0, -Math.tan(m.lean * 0.7), 1, 0, 0); c.scale(1 - sq * 0.75, 1 + sq * 1.25);
    const shirt: P[] = [[-118, 0], [-130, -36], [-124, -106], [-96, -172], [-48, -212], [0, -219], [48, -212], [96, -172], [124, -106], [130, -36], [118, 0], [0, 7]];
    curve(c, shirt, true, 0.95); fill(c, PAPER); line(c, NAVY, K); go(c, () => { curve(c, shirt, true, 0.95); c.clip(); c.beginPath(); c.moveTo(66, -240); c.bezierCurveTo(116, -160, 92, -60, 58, 20); c.lineTo(180, 20); c.lineTo(180, -240); fill(c, SHADE); });
    if (!backTo) {
      const sway = (late.yaw - m.yaw) * 34 + (late.lean - m.lean) * 120 + (dx * 0.12), sh = m.yaw * 34;
      go(c, () => { c.translate(sh, 0); curve(c, [[-13, -196], [13, -196], [20 + sway * 0.6, -92], [sway, -66], [-20 + sway * 0.6, -92]], true, 0.35); fill(c, BLACK); slab(c, -17, -212, 34, 25, 8); fill(c, BLACK); go(c, () => { c.translate(sway * 0.3, -132); c.rotate(-sway * 0.003); slab(c, -27, -4, 54, 9, 3); fill(c, AMBER); });
        poly(c, [[-14, -208], [-52, -214], [-40, -182]]); fill(c, PAPER); line(c, NAVY, 4.5); poly(c, [[14, -208], [52, -214], [40, -182]]); fill(c, PAPER); line(c, NAVY, 4.5);
        slab(c, 52, -140, 11, 42, 4); fill(c, AMBER); slab(c, 69, -138, 11, 40, 4); fill(c, NAVY); poly(c, [[44, -116], [90, -114], [87, -66], [47, -68]]); fill(c, PAPER); line(c, NAVY, 4.5); });
    }
  });
  /* ---- head ---- */
  go(c, () => {
    c.translate(h.x + jx, h.y + jy); c.rotate(m.roll + clamp(dx * -0.0016, -0.1, 0.1));
    const v = clamp(Math.hypot(dx, dy) / 420, 0, 0.12), an = Math.atan2(dy, dx); c.rotate(an); c.scale(1 + v, 1 - v * 0.7); c.rotate(-an); c.scale(1 - clamp(m.stretch, -1, 1) * 0.05 + sq * -0.2, 1 + clamp(m.stretch, -1, 1) * 0.07 + sq * 0.3);
    c.beginPath(); c.moveTo(0, 130); c.lineTo(-h.x * 0.25, 205); line(c, BLACK, 46, "butt");
    const sy = Math.sin(m.yaw), cy = Math.cos(m.yaw), sp = Math.sin(m.pitch), cp = Math.cos(m.pitch), at = (d: number): P => [d * sy, d * sp], z = (r: number) => -17 + 80 * r * r, flip = backTo ? -1 : 1;
    const ring = (r: number, d: number) => { const [x, y] = at(d * flip); oval(c, x, y, R * r * cy, R * r * cp); };
    /* antenna lamp: trails behind the head */
    const lx = (hl.x - h.x) * 0.3 + (head(later).x - hl.x) * 0.25 + (late.roll - m.roll) * -70, top = -R - 40; c.beginPath(); c.moveTo(12 * sy, top + 22); c.quadraticCurveTo(12 * sy, top - 14, 12 * sy + lx, top - 36); line(c, PAPER, 13); line(c, NAVY, 7);
    dot(c, 12 * sy + lx, top - 48, 21, NAVY); dot(c, 12 * sy + lx, top - 48, 16, power > 0.5 ? AMBER : power > 0.1 ? ink2 : SHADE); if (power > 0.5) dot(c, 12 * sy + lx - 5, top - 53, 5, PAPER);
    /* headset */
    const band = (w: number, color: string) => { c.beginPath(); c.ellipse(25 * sy * flip, 0, (R + 27) * cy, (R + 27) * cp, 0, Math.PI, 0); line(c, color, w, "butt"); }; band(27, PAPER); band(19, BLACK);
    for (const s of [-1, 1]) go(c, () => { c.translate(s * (R + 27) * cy + 25 * sy * flip, 0); const near = 0.55 + 0.45 * Math.abs(sy); slab(c, -25 * 1 - 3, -47, 56, 94, 17); fill(c, PAPER); slab(c, -22, -43, 50, 86, 14); fill(c, BLACK); slab(c, s > 0 ? 20 : -32, -31, 20 * near + 6, 62, 8); fill(c, AMBER); });
    /* the bowl, back to front */
    const steps = 7; for (let i = 0; i <= steps; i++) { const r = 0.3 + (0.7 * i) / steps; ring(r + K / R, z(r)); fill(c, NAVY); } for (let i = 0; i <= steps; i++) { const r = 0.3 + (0.7 * i) / steps; ring(r, z(r)); fill(c, TEAL); }
    if (backTo) {
      ring(1, z(1)); fill(c, PAPER); line(c, NAVY, K); go(c, () => { ring(1, z(1)); c.clip(); const [x, y] = at(-60); oval(c, x - 34, y - 34, R * 0.98, R * 0.98); c.rect(400, -400, -800, 800); fill(c, SHADE); oval(c, x - 34, y - 34, R * 0.98, R * 0.98); fill(c, PAPER); }); ring(1, z(1)); line(c, NAVY, K);
      for (const k of [0.8, 0.55]) { ring(k, 0); line(c, NAVY, 4); } poly(c, [[-62, -34], [-40, -62], [40, -62], [62, -34], [62, 44], [40, 66], [-40, 66], [-62, 44]]); fill(c, TEAL); line(c, NAVY, K); for (let i = 0; i < 4; i++) { slab(c, -38, -36 + i * 22, 76, 10, 5); fill(c, NAVY); } c.beginPath(); c.moveTo(0, 66); c.bezierCurveTo(-8, 120, 22, 150, 0, 212); line(c, NAVY, 17); c.beginPath(); c.moveTo(0, 66); c.bezierCurveTo(-8, 120, 22, 150, 0, 212); line(c, AMBER, 8); return;
    }
    ring(1, z(1)); fill(c, PAPER); line(c, NAVY, K); ring(0.905, z(0.93)); fill(c, SHADE); line(c, NAVY, 3.5);
    go(c, () => { ring(0.905, z(0.93)); c.clip(); const [x, y] = at(z(0.93)); oval(c, x + 26 * cy, y + 30, R * 0.9 * cy, R * 0.9); fill(c, PAPER); });
    for (let i = 0; i < 12; i++) { if (i === 2 || i === 3) continue; const a = (i / 12) * Math.PI * 2 + 0.26, p = (r: number): P => { const [x, y] = at(z(r)); return [x + Math.cos(a) * r * R * cy, y + Math.sin(a) * r * R * cp]; }; c.beginPath(); c.moveTo(...p(0.66)); c.lineTo(...p(0.85)); line(c, NAVY, 4); }
    /* mouth */
    go(c, () => { const [x, y] = at(z(0.6)); c.translate(x, y + 122 * cp); c.scale(0.45 + 0.55 * cy, 1); c.rotate(m.tilt * 0.25); const w = 46 - m.mouth * 13 + Math.max(0, m.smile) * 8, s = m.smile * 21, op = 6 + Math.max(0, m.mouth) * 27, wob = f * 4 * Math.sin(q * 60);
      const up: P[] = [], lo: P[] = []; for (let i = 0; i <= 10; i++) { const u = i / 5 - 1, bend = -u * u * s + s * 0.5, r = Math.sqrt(Math.max(0, 1 - u * u)), n = i % 2 ? wob : -wob; up.push([u * w, bend - op * r * 0.8 + n * r]); lo.unshift([u * w, bend + op * r + n * r * 0.5]); } curve(c, [...up, ...lo.slice(1, -1)], true, 0.9); fill(c, BLACK); line(c, BLACK, 5);
      if (m.mouth > 0.35) go(c, () => { curve(c, [...up, ...lo.slice(1, -1)], true, 0.9); c.clip(); oval(c, 0, s * 0.5 + op * 1.05, w * 0.6, op * 0.62); fill(c, AMBER); }); });
    /* eye */
    const e = E * (1 + m.wide * 0.13), [ex, ey0] = at(46), ey = ey0 - 24; go(c, () => {
      c.translate(ex, ey); oval(c, 0, 0, e * 1.2 * (0.86 + 0.14 * cy), e * 1.2); fill(c, PAPER); oval(c, 0, 0, e * 1.15 * (0.86 + 0.14 * cy), e * 1.15); fill(c, BLACK); const bx = 22 * sy, by = 14 * sp; c.translate(bx, by); dot(c, 0, 0, e, PAPER);
      go(c, () => { oval(c, 0, 0, e); c.clip(); oval(c, -12, -14, e * 1.02, e * 1.02); c.rect(200, -200, -400, 400); fill(c, SHADE); oval(c, -10, -12, e * 1.0, e * 1.0); fill(c, PAPER);
        const ax = clamp(m.yaw * 0.85 + m.gx * 0.62, -1.25, 1.25), ay = clamp(m.pitch * 0.8 - m.gy * 0.62, -1.1, 1.1), px = Math.sin(ax) * e * 0.8 + jx * 0.7, py = Math.sin(ay) * e * 0.8 + jy * 0.7, far = Math.min(0.95, Math.hypot(px, py) / e), ph = Math.atan2(py, px);
        go(c, () => { c.translate(px, py); c.rotate(ph); c.scale(Math.sqrt(1 - far * far * 0.8), 1); const ir = e * (0.6 - m.wide * 0.05); dot(c, 0, 0, ir, AMBER); oval(c, 0, 0, ir); line(c, NAVY, 5); dot(c, 0, 0, Math.min(ir * 0.86, e * 0.5 * m.pupil), BLACK); });
        dot(c, px * 0.55 - e * 0.27, py * 0.55 - e * 0.33, e * 0.17, PAPER); dot(c, px * 0.7 + e * 0.24, py * 0.7 + e * 0.27, e * 0.08, PAPER);
        /* lids */
        const lid = clamp(Math.max(m.lid, blink)), yl = mix(-1.35, 0.95, lid) * e, un = clamp(Math.max(m.under, blink * 0.4)), yu = mix(1.3, -0.1, un) * e, tl = m.tilt * 0.5;
        go(c, () => { c.rotate(tl); c.beginPath(); c.moveTo(-e * 1.3, -e * 1.6); c.lineTo(e * 1.3, -e * 1.6); c.lineTo(e * 1.3, yl - e * 0.12); c.quadraticCurveTo(0, yl + e * 0.3, -e * 1.3, yl - e * 0.12); c.closePath(); fill(c, TEAL); line(c, NAVY, 7); });
        c.beginPath(); c.moveTo(-e * 1.3, e * 1.6); c.lineTo(e * 1.3, e * 1.6); c.lineTo(e * 1.3, yu + e * 0.2); c.quadraticCurveTo(0, yu - e * 0.25, -e * 1.3, yu + e * 0.2); c.closePath(); fill(c, TEAL); line(c, NAVY, 7); });
      oval(c, 0, 0, e); line(c, NAVY, 5); });
    /* brow: a plain bar, the shape the whole story turns on */
    go(c, () => { const [x, y] = at(104); c.translate(x, y - 136 - m.brow * 34 - m.wide * 6 + clamp(m.lid, 0, 1) * 12 + (late.brow - m.brow) * 14); c.rotate(m.tilt); const w = 74 * (0.72 + 0.28 * cy) * (1 + Math.abs(m.brow) * 0.06), bow = m.bend * 26, p: P[] = Array.from({ length: 9 }, (_, i) => { const u = i / 4 - 1; return [u * w, u * u * bow - bow * 0.4]; }); poly(c, p, false); line(c, PAPER, 39); poly(c, p, false); line(c, BLACK, 28); });
    /* mic, in front of the face */
    const [mx, my] = at(110), ms = dx * 0.14; c.beginPath(); c.moveTo(-(R + 24) * cy + 25 * sy, 30); c.quadraticCurveTo(-(R + 12) * cy + 40 * sy, 130, -96 * cy + mx + ms, 158 + my * 0.6 + dy * 0.1); line(c, PAPER, 15); line(c, BLACK, 8); oval(c, -94 * cy + mx + ms, 158 + my * 0.6 + dy * 0.1, 24, 18, 0.35); fill(c, PAPER); oval(c, -94 * cy + mx + ms, 158 + my * 0.6 + dy * 0.1, 19, 14, 0.35); fill(c, BLACK);
    /* sweat */
    if (m.sweat > 0.02) for (let i = 0; i < 4; i++) { const u = ((t * 1.25 + i * 0.27) % 1), s = m.sweat * Math.min(1, u * 6) * (1 - Math.max(0, u - 0.8) * 5), side = i % 2 ? 1 : -1, x = side * ((R + 62) * cy + u * 105) + at(40)[0], y = -120 - i * 22 - 120 * u + 330 * u * u; if (s <= 0) continue; go(c, () => { c.translate(x, y); c.rotate(Math.atan2(-90 + 660 * u, side * 110) - Math.PI / 2 + Math.PI); c.scale(s, s); curve(c, [[0, -40], [17, 8], [0, 26], [-17, 8]], true, 0.8); fill(c, PAPER); line(c, NAVY, 5); curve(c, [[2, -10], [11, 9], [0, 19], [-2, 8]], true, 0.8); fill(c, TEAL); }); }
  });
  if (o.noHands) return;
  const hand = (side: -1 | 1): Hand => { const k = act(t - (side < 0 ? 0.02 : 0.045)), s = side < 0; return { x: (s ? k.lx : k.rx) + drift(q * 22, s ? 8 : 9) * 6 * f, y: (s ? k.ly : k.ry) + drift(q * 25, s ? 3 : 4) * 6 * f - m.hop * 260 + Math.sin(lt * 2.4 + (s ? 0 : 0.6)) * 3, a: s ? k.la : k.ra, open: k.open, side }; };
  drawHand(c, o.hands?.l ?? hand(-1)); drawHand(c, o.hands?.r ?? hand(1));
};
const ink2 = "rgb(115 0 0)";
