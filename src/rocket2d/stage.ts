import { drift, mix, rnd } from "../rocket3d/ease";
import type { C, P } from "./pen";
/** A multiplane camera: flat artwork on sheets of glass at different depths. A sheet at z = 0 is life size when d = 1000. */
export type Cam = { x: number; y: number; d: number; roll?: number; shake?: number };
export const lerpCam = (a: Cam, b: Cam, p: number): Cam => ({ x: mix(a.x, b.x, p), y: mix(a.y, b.y, p), d: Math.exp(mix(Math.log(a.d), Math.log(b.d), p)), roll: mix(a.roll ?? 0, b.roll ?? 0, p), shake: mix(a.shake ?? 0, b.shake ?? 0, p) });
export class Stage {
  cam: Cam = { x: 0, y: 0, d: 1000 }; private j: P = [0, 0];
  constructor(public c: C, public r: C, public k: number) {}
  look(cam: Cam, t: number) { this.cam = cam; const s = cam.shake ?? 0, q = Math.floor(t * 30) / 30; this.j = [drift(q * 15, 1) * s, drift(q * 16, 2) * s]; }
  scale(z = 0) { return 1000 / Math.max(1, z + this.cam.d); }
  toScreen(x: number, y: number, z = 0): P { const s = this.scale(z), r = this.cam.roll ?? 0, a = (x - this.cam.x) * s, b = (y - this.cam.y) * s; return [540 + this.j[0] + a * Math.cos(r) - b * Math.sin(r), 860 + this.j[1] + a * Math.sin(r) + b * Math.cos(r)]; }
  private put(c: C, z: number, f: (c: C) => void) { if (z + this.cam.d < 40) return; const s = this.scale(z), { x, y, roll = 0 } = this.cam; c.save(); c.setTransform(this.k, 0, 0, this.k, 0, 0); c.translate(540 + this.j[0], 860 + this.j[1]); c.rotate(roll); c.scale(s, s); c.translate(-x, -y); f(c); c.restore(); }
  at(z: number, f: (c: C) => void) { this.put(this.c, z, f); }
  /** The second sheet carries the red ink, and any amber that must not run dry. */
  extra(z: number, f: (c: C) => void) { this.put(this.r, z, f); }
  flat(f: (c: C) => void, c = this.c) { c.save(); c.setTransform(this.k, 0, 0, this.k, 0, 0); f(c); c.restore(); }
  fill(color: string) { this.flat((c) => { c.fillStyle = color; c.fillRect(-10, -10, 1100, 1940); }); }
}
export const wobble = (seed: number) => rnd(seed) * 2 - 1;
