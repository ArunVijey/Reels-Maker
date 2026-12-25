export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a: number, b: number, p: number) => a + (b - a) * p;
export const smooth = (p: number) => p * p * (3 - 2 * p);
export const outE = (p: number) => 1 - (1 - p) ** 4;
export const inE = (p: number) => p ** 3;
export const inOut = (p: number) => (p < 0.5 ? 8 * p ** 4 : 1 - 8 * (1 - p) ** 4);
export const back = (p: number) => 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2;
/** 0 to 1 between two moments. */
export const ramp = (t: number, a: number, b: number, e: (p: number) => number = smooth) => e(clamp((t - a) / (b - a)));
export const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
/** Smooth wandering, about -1 to 1. */
export const drift = (t: number, seed = 0) => { const i = Math.floor(t), f = smooth(t - i); return mix(rnd(i + seed * 57.3), rnd(i + 1 + seed * 57.3), f) * 2 - 1; };
/** Values that hold and then move: keys are [time, value, seconds to get there]. */
export const keys = (t: number, k: [number, number, number?][], e = smooth) => { let v = k[0][1]; for (let i = 1; i < k.length; i++) v = mix(v, k[i][1], ramp(t, k[i][0], k[i][0] + (k[i][2] ?? 0.25), e)); return v; };
/** Poses that blend from one to the next, the same way. */
export const poses = <T extends Record<string, number>>(t: number, k: [number, T, number?][], e = smooth): T => {
  const out = { ...k[0][1] };
  for (let i = 1; i < k.length; i++) { const p = ramp(t, k[i][0], k[i][0] + (k[i][2] ?? 0.22), e); if (p > 0) for (const q in out) (out as Record<string, number>)[q] = mix(out[q], k[i][1][q], p); }
  return out;
};
