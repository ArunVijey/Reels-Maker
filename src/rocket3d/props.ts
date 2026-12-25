import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { clamp, mix, rnd } from "./ease";

/** Three colours: night ink, warm cream, signal amber. */
export const INK = "#0B1220", CREAM = "#F2E8D5", AMBER = "#FFAA1C";
type V3 = [number, number, number];
export const mat = (color: string, o: Partial<THREE.MeshPhysicalMaterialParameters> = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.55, metalness: 0, ...o });
export const glow = (color: string, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) });
const M = {
  desk: mat("#151d2e", { roughness: 0.42 }), steel: mat("#232d42", { roughness: 0.4, metalness: 0.25 }), dark: mat("#0c121e", { roughness: 0.5 }), wall: mat("#1a2336", { roughness: 0.9 }),
  cream: mat(CREAM, { roughness: 0.38, clearcoat: 0.35, clearcoatRoughness: 0.4 }), creamDim: mat("#cfc4ae", { roughness: 0.55 }), ink: mat("#0a0e18", { roughness: 0.32, clearcoat: 0.4 }), amber: mat(AMBER, { roughness: 0.4, clearcoat: 0.3 }),
  skin: mat("#d9ccb4", { roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.5 }), rim: mat("#fff6e4", { roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.35 }),
};
export { M as mats };
export const mesh = (g: THREE.BufferGeometry, m: THREE.Material, at: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], shade = true) => { const o = new THREE.Mesh(g, m); o.position.set(...at); o.rotation.set(...rot); o.castShadow = shade; o.receiveShadow = shade; return o; };
export const box = (w: number, h: number, d: number, m: THREE.Material, at: V3 = [0, 0, 0], r = 0.03, rot: V3 = [0, 0, 0]) => mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), m, at, rot);
export const cyl = (a: number, b: number, h: number, m: THREE.Material, at: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], seg = 48) => mesh(new THREE.CylinderGeometry(a, b, h, seg), m, at, rot);
export const lathe = (pts: [number, number][], m: THREE.Material, seg = 72) => mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg), m);
export const group = (...kids: THREE.Object3D[]) => { const g = new THREE.Group(); g.add(...kids); return g; };
export const paint = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => {
  const el = document.createElement("canvas"); el.width = w; el.height = h; const c = el.getContext("2d")!; draw(c);
  const tex = new THREE.CanvasTexture(el); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { tex, redraw: (f: (c: CanvasRenderingContext2D) => void) => { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, w, h); f(c); tex.needsUpdate = true; } };
};

/* ---------- Echo: the tracking dish who runs the desk ---------- */
export type Mood = { yaw: number; pitch: number; roll: number; lean: number; hop: number; squash: number; gx: number; gy: number; lid: number; under: number; pupil: number; brow: number; browTilt: number; lx: number; ly: number; lz: number; rx: number; ry: number; rz: number; mouth: number; smile: number };
export const CALM: Mood = { yaw: 0, pitch: 0, roll: 0, lean: 0, hop: 0, squash: 0, gx: 0, gy: 0, lid: 0.2, under: 0.05, pupil: 1, brow: 0, browTilt: 0, lx: -0.3, ly: 0.2, lz: 0.16, rx: 0.3, ry: 0.2, rz: 0.16, mouth: 0.0, smile: 0.35 };
export const buildEcho = () => {
  const root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(); root.add(body); body.add(head);
  // white shirt, thin black tie, pens in the pocket: an engineer in 1962
  const cut = new THREE.SplineCurve([[0.16, 0], [0.215, 0.006], [0.238, 0.03], [0.245, 0.08], [0.23, 0.2], [0.185, 0.33], [0.13, 0.4], [0.075, 0.425], [0, 0.43]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(64).map((p) => [Math.max(0, p.x), Math.max(0, p.y)] as [number, number]);
  body.add(lathe([[0, 0], ...cut], M.cream, 128));
  const tie = new THREE.Shape([new THREE.Vector2(-0.022, 0), new THREE.Vector2(0.022, 0), new THREE.Vector2(0.034, -0.2), new THREE.Vector2(0, -0.245), new THREE.Vector2(-0.034, -0.2)]);
  const tieM = mesh(new THREE.ExtrudeGeometry(tie, { depth: 0.012, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 3 }), M.ink, [0, 0.355, 0.178], [-0.31, 0, 0]);
  body.add(tieM, box(0.056, 0.045, 0.04, M.ink, [0, 0.368, 0.172], 0.014), box(0.1, 0.012, 0.02, M.amber, [0, 0.215, 0.24], 0.005, [-0.2, 0, 0]));
  body.add(box(0.075, 0.085, 0.012, M.creamDim, [0.115, 0.225, 0.196], 0.006, [-0.18, 0.5, 0]), cyl(0.007, 0.007, 0.07, M.amber, [0.1, 0.275, 0.198], [-0.18, 0, 0.04], 12), cyl(0.007, 0.007, 0.07, M.ink, [0.122, 0.275, 0.188], [-0.18, 0, -0.03], 12));
  for (const s of [-1, 1]) body.add(mesh(new RoundedBoxGeometry(0.1, 0.03, 0.05, 3, 0.012), M.rim, [s * 0.052, 0.4, 0.125], [-0.5, s * 0.35, s * -0.5]));
  // the head is a dish that faces what it listens to
  head.position.y = 0.45; const face = new THREE.Group(); face.position.set(0, 0.31, 0.03); head.add(cyl(0.05, 0.065, 0.09, M.ink, [0, 0.01, 0]), face);
  const R = 0.36, bowl: [number, number][] = [];
  for (let i = 0; i <= 14; i++) { const r = (i / 14) * R; bowl.push([r, 0.03 + 0.13 * (r / R) ** 2]); }
  bowl.push([R + 0.018, 0.165], [R + 0.026, 0.15], [R + 0.02, 0.13]); for (let i = 13; i >= 0; i--) { const r = (i / 14) * (R + 0.012); bowl.push([r, -0.035 + 0.15 * (r / R) ** 2]); }
  const dish = lathe(bowl.reverse(), M.skin, 96); dish.rotation.x = Math.PI / 2; face.add(dish);
  const ring = mesh(new THREE.TorusGeometry(R + 0.012, 0.017, 16, 96), M.rim, [0, 0, 0.157]); face.add(ring);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, g = box(0.005, 0.17, 0.006, M.creamDim, [Math.cos(a) * 0.265, Math.sin(a) * 0.265, 0.105], 0.002); g.rotation.set(0, 0, a - Math.PI / 2); g.rotateX(0.66); face.add(g); }
  // eye
  const eye = new THREE.Group(); eye.position.set(0, 0.03, 0.085); face.add(eye); const E = 0.165;
  eye.add(mesh(new THREE.TorusGeometry(E * 1.03, 0.022, 16, 64), M.ink, [0, 0, 0.0]));
  const ball = new THREE.Group(); eye.add(ball); ball.add(mesh(new THREE.SphereGeometry(E, 64, 48), mat("#fffaf0", { roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08, emissive: "#fff1d6", emissiveIntensity: 0.1 })));
  const cap = (r: number, a: number, m: THREE.Material) => { const c = mesh(new THREE.SphereGeometry(r, 48, 24, 0, Math.PI * 2, 0, a), m); c.rotation.x = Math.PI / 2; c.castShadow = false; return c; };
  const iris = cap(E * 1.006, 0.62, mat("#c87400", { roughness: 0.8, specularIntensity: 0, emissive: "#ff9a08", emissiveIntensity: 0.32 })), pupil = new THREE.Group(); ball.add(iris, pupil);
  const pupilM = mesh(new THREE.SphereGeometry(E * 1.012, 48, 24, 0, Math.PI * 2, 0, 0.52), M.ink); pupilM.rotation.x = Math.PI / 2; pupilM.castShadow = false; pupil.add(pupilM);
  const spark = mesh(new THREE.SphereGeometry(0.021, 20, 16), glow("#ffffff", 1.25), [-0.05, 0.062, E * 0.945], [0, 0, 0], false), spark2 = mesh(new THREE.SphereGeometry(0.01, 16, 12), glow("#ffffff", 0.9), [0.045, -0.05, E * 0.965], [0, 0, 0], false); eye.add(spark, spark2);
  const shell = () => mesh(new THREE.SphereGeometry(E * 1.05, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2), M.skin), top = new THREE.Group(), low = new THREE.Group(); top.add(shell()); low.add(shell()); eye.add(top, low); top.children[0].receiveShadow = false;
  // brow: a plain bar, the shape the whole story turns on
  const brow = box(0.27, 0.042, 0.04, M.ink, [0, 0.24, 0.215], 0.02); face.add(brow);
  // mouth: a small dark curve below the eye
  const mouth = new THREE.Group(); mouth.position.set(0, -0.205, 0.118); face.add(mouth); let curve: THREE.Mesh | null = null, last = "";
  const setMouth = (open: number, smile: number) => { const k = open.toFixed(2) + smile.toFixed(2); if (k === last) return; last = k; if (curve) { mouth.remove(curve); curve.geometry.dispose(); }
    const pts: THREE.Vector3[] = []; const w = 0.088 - open * 0.02; for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI * 2, x = Math.cos(a) * w, bend = (x / w) ** 2 * smile * 0.045; pts.push(new THREE.Vector3(x, Math.sin(a) * (0.008 + open * 0.05) + bend - smile * 0.02, 0)); }
    const s = new THREE.Shape(pts.map((p) => new THREE.Vector2(p.x, p.y))); curve = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2 }), M.ink); curve.rotation.x = -0.28; mouth.add(curve); };
  // headset
  const band = mesh(new THREE.TorusGeometry(R + 0.055, 0.017, 14, 72, Math.PI), M.ink, [0, 0, 0.05]); face.add(band);
  for (const s of [-1, 1]) face.add(cyl(0.085, 0.085, 0.06, M.ink, [s * (R + 0.05), 0, 0.05], [0, 0, Math.PI / 2]), cyl(0.06, 0.06, 0.02, M.amber, [s * (R + 0.088), 0, 0.05], [0, 0, Math.PI / 2]));
  const boom = new THREE.CatmullRomCurve3([[-R - 0.05, -0.04, 0.06], [-R + 0.02, -0.2, 0.17], [-0.19, -0.3, 0.24]].map((p) => new THREE.Vector3(...(p as V3)))); face.add(mesh(new THREE.TubeGeometry(boom, 24, 0.009, 10), M.ink), mesh(new THREE.SphereGeometry(0.03, 24, 18), M.ink, [-0.185, -0.3, 0.242]));
  const lamp = mesh(new THREE.SphereGeometry(0.026, 24, 18), glow(AMBER, 2.2), [0, R + 0.115, 0.05], [0, 0, 0], false); face.add(cyl(0.008, 0.012, 0.06, M.ink, [0, R + 0.075, 0.05]), lamp);
  // floating hands with shirt cuffs
  const hand = (s: number) => { const g = new THREE.Group(), palm = mesh(new THREE.SphereGeometry(0.072, 32, 24), M.rim); palm.scale.set(0.92, 1.05, 0.72); const thumb = mesh(new THREE.SphereGeometry(0.03, 20, 16), M.rim, [-s * 0.058, 0.026, 0.018]); thumb.scale.set(0.9, 1.35, 0.9);
    g.add(palm, thumb); for (let i = 0; i < 3; i++) { const f = mesh(new THREE.CapsuleGeometry(0.021, 0.036, 6, 14), M.rim, [(i - 1) * 0.037, 0.078 - Math.abs(i - 1) * 0.007, 0.004], [0, 0, -(i - 1) * 0.17]); g.add(f); } g.add(cyl(0.05, 0.056, 0.05, M.cream, [0, -0.085, 0]), cyl(0.053, 0.053, 0.012, M.amber, [0, -0.107, 0])); return g; };
  const L = hand(-1), Rh = hand(1); body.add(L, Rh);
  const lampM = lamp.material as THREE.MeshBasicMaterial;
  const set = (m: Mood, t: number, power = 1) => {
    const b = (t * 0.27 + 0.13) % 1, blink = b < 0.045 ? Math.sin((b / 0.045) * Math.PI) : 0, breathe = Math.sin(t * 2.4) * 0.006;
    body.position.y = m.hop; body.rotation.set(m.lean * 0.5, m.yaw * 0.35, -m.roll * 0.3); const q = m.squash + breathe; body.scale.set(1 - q * 0.5, 1 + q, 1 - q * 0.5);
    head.rotation.set(m.pitch, m.yaw * 0.65, m.roll); ball.rotation.set(-m.gy * 0.62, m.gx * 0.62, 0);
    pupilM.scale.setScalar(1); pupilM.scale.x = pupilM.scale.z = m.pupil; iris.scale.set(1, 1, 1);
    const lid = clamp(Math.max(m.lid, blink)); top.rotation.x = mix(-1.0, 0.12, lid); low.rotation.x = Math.PI + mix(1.05, -0.1, Math.max(clamp(m.under), blink * 0.9)); top.rotation.z = m.browTilt * 0.3;
    brow.position.y = 0.24 + m.brow * 0.075 - lid * 0.03; brow.rotation.z = m.browTilt; brow.position.z = 0.2 + Math.abs(m.brow) * 0.004;
    setMouth(Math.max(0, m.mouth), m.smile);
    L.position.set(m.lx, m.ly, m.lz); Rh.position.set(m.rx, m.ry, m.rz); L.rotation.set(-0.2, 0.25, 0.22 + clamp(m.ly - 0.3, 0, 0.5) * -0.6); Rh.rotation.set(-0.2, -0.25, -0.22 + clamp(m.ry - 0.3, 0, 0.5) * 0.6);
    lampM.color.set(AMBER).multiplyScalar(0.05 + 2.6 * power);
  };
  return { root, set, face, hands: [L, Rh] };
};

/* ---------- the machine on the desk ---------- */
export const buildConsole = () => {
  const g = new THREE.Group(), W = 1.18, H = 0.98; g.add(box(W, H, 0.78, M.steel, [0, H / 2 + 0.05, -0.16], 0.09), box(W * 0.94, 0.07, 0.7, M.dark, [0, 0.035, -0.14], 0.02));
  const glass = new THREE.PlaneGeometry(0.94, 0.68, 40, 30), p = glass.attributes.position, uv = glass.attributes.uv;
  // a bulging tube with round corners
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 0.47, y = p.getY(i) / 0.34, k = 1 - 0.055 * (x * x * y * y); p.setXYZ(i, p.getX(i) * (1 - 0.045 * y * y) * k, p.getY(i) * (1 - 0.05 * x * x) * k, 0.055 * (1 - 0.5 * (x * x + y * y))); } glass.computeVertexNormals(); uv.needsUpdate = true;
  const screen = paint(1024, 740, () => {}), sm = new THREE.MeshStandardMaterial({ color: "#04070d", emissive: "#ffffff", emissiveMap: screen.tex, emissiveIntensity: 1.5, roughness: 1 });
  const tube = mesh(glass, sm, [0, 0.61, 0.235]); tube.castShadow = false; g.add(tube);
  const hole = new THREE.Shape(); const rr = (s: THREE.Shape | THREE.Path, w: number, h: number, r: number) => { s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h); };
  rr(hole, 0.53, 0.39, 0.09); const cut = new THREE.Path(); rr(cut, 0.445, 0.31, 0.09); hole.holes.push(cut);
  g.add(mesh(new THREE.ExtrudeGeometry(hole, { depth: 0.05, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.014, bevelSegments: 4, curveSegments: 20 }), M.dark, [0, 0.61, 0.215]));
  for (let i = 0; i < 3; i++) g.add(cyl(0.032, 0.036, 0.04, M.creamDim, [0.29 + i * 0.1, 0.14, 0.245], [Math.PI / 2, 0, 0], 32), box(0.007, 0.028, 0.012, M.ink, [0.29 + i * 0.1, 0.15, 0.268], 0.003, [0, 0, 0.5 - i * 0.6]));
  const lights: THREE.MeshBasicMaterial[] = []; for (let i = 0; i < 10; i++) { const m = glow(AMBER, 1); lights.push(m); g.add(mesh(new THREE.CircleGeometry(0.015, 24), m, [-0.47 + (i % 5) * 0.062, 0.165 - Math.floor(i / 5) * 0.055, 0.2335], [0, 0, 0], false)); }
  for (let i = 0; i < 7; i++) g.add(box(0.5, 0.012, 0.02, M.dark, [0, H + 0.052, -0.36 + i * 0.05], 0.005));
  const lit = (t: number, k = 1) => lights.forEach((m, i) => m.color.set(AMBER).multiplyScalar(rnd(Math.floor(t * 3.3 + i * 0.37) * 13 + i * 7) > 0.45 ? 1.7 * k : 0.09));
  return { g, screen, sm, lit };
};
/** Two big tape reels turning at the back of the room. */
export const buildTape = () => {
  const g = new THREE.Group(), reels: THREE.Group[] = []; g.add(box(1.25, 2.9, 0.7, M.steel, [0, 1.45, 0], 0.05), box(1.08, 1.5, 0.04, M.dark, [0, 2.0, 0.345], 0.03));
  for (const s of [-1, 1]) { const r = group(cyl(0.225, 0.225, 0.03, M.creamDim, [0, 0, 0], [Math.PI / 2, 0, 0], 64), cyl(0.15, 0.15, 0.045, M.ink, [0, 0, 0], [Math.PI / 2, 0, 0], 48), cyl(0.05, 0.05, 0.06, M.amber, [0, 0, 0], [Math.PI / 2, 0, 0], 32)); for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; r.add(cyl(0.032, 0.032, 0.05, M.creamDim, [Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0], [Math.PI / 2, 0, 0], 24)); } r.position.set(s * 0.26, 2.3, 0.385); reels.push(r); g.add(r); }
  const lights: THREE.MeshBasicMaterial[] = []; for (let i = 0; i < 24; i++) { const m = glow(AMBER); lights.push(m); g.add(mesh(new THREE.CircleGeometry(0.022, 20), m, [-0.42 + (i % 8) * 0.12, 0.98 - Math.floor(i / 8) * 0.12, 0.353], [0, 0, 0], false)); }
  return { g, spin: (t: number) => { reels[0].rotation.z = -t * 2.1; reels[1].rotation.z = -t * 2.6; lights.forEach((m, i) => m.color.set(AMBER).multiplyScalar(rnd(Math.floor(t * 4 + i * 0.61) * 17 + i * 3) > 0.55 ? 1.5 : 0.07)); } };
};

/* ---------- outside ---------- */
/** Atlas-Agena B, simplified: engine skirt, steel tank, stepped neck, nose cone. Base at 0, about 10 tall. */
export const buildRocket = () => {
  const g = new THREE.Group(), steel = mat("#e9e0cf", { roughness: 0.3, metalness: 0.35, clearcoat: 0.3 });
  g.add(lathe([[0, 0.35], [0.62, 0.35], [0.86, 0.38], [0.88, 0.46], [0.82, 1.3], [0.7, 1.9], [0.68, 2.0], [0.68, 5.9], [0.66, 6.0], [0.4, 6.65], [0.38, 6.7]], steel, 96), lathe([[0.385, 6.7], [0.385, 8.3], [0.4, 8.32], [0.4, 8.42], [0.38, 8.44]], M.cream, 96), lathe([[0.385, 8.44], [0.42, 8.6], [0.42, 9.1], [0.37, 9.5], [0.2, 10.0], [0.08, 10.2], [0, 10.25]], M.cream, 96));
  for (const [y, r, h] of [[2.0, 0.695, 0.16], [5.75, 0.695, 0.1], [8.5, 0.425, 0.12]]) g.add(cyl(r, r, h, M.amber, [0, y, 0], [0, 0, 0], 96)); g.add(cyl(0.69, 0.69, 0.05, M.ink, [0, 4.0, 0], [0, 0, 0], 96), cyl(0.392, 0.392, 0.34, M.ink, [0, 7.0, 0], [0, 0, 0], 96));
  for (const s of [-1, 1]) { const pod = lathe([[0, 0.1], [0.3, 0.1], [0.33, 0.2], [0.33, 1.2], [0.24, 1.75], [0.1, 2.05], [0, 2.1]], steel, 48); pod.position.x = s * 0.72; g.add(pod); }
  for (const x of [-0.72, 0, 0.72]) g.add(lathe([[0.12, 0.4], [0.16, 0.2], [0.27, -0.12], [0.285, -0.12], [0.18, 0.2], [0.14, 0.4]], M.ink, 48).translateX(x));
  const text = paint(128, 1024, (c) => { c.fillStyle = "#0B1220"; c.font = "800 104px Archivo"; c.textAlign = "center"; c.textBaseline = "middle"; "UNITED STATES".split("").forEach((ch, i) => c.fillText(ch, 64, 46 + i * 77)); });
  const words = mesh(new THREE.CylinderGeometry(0.684, 0.684, 3.0, 24, 1, true, -0.29, 0.58), new THREE.MeshStandardMaterial({ map: text.tex, transparent: true, roughness: 0.5 }), [0, 3.72, 0]); words.castShadow = false; g.add(words);
  const beacon = glow(AMBER, 2); g.add(mesh(new THREE.SphereGeometry(0.07, 20, 16), beacon, [0, 8.75, 0.43], [0, 0, 0], false));
  return { g, beacon };
};
/** Fire: three soft shells that flicker, bright inside. */
export const buildFlame = () => {
  const m = (inner: string, outer: string, k: number) => new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, k: { value: k }, a: { value: new THREE.Color(inner) }, b: { value: new THREE.Color(outer) }, on: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `varying vec2 v; varying float f; uniform float t; void main(){ v = uv; vec3 p = position; float w = 1. - uv.y; p.xz *= 1. + w*.16*sin(t*31. + uv.y*21.) + w*.1*sin(t*53. + uv.y*37. + atan(p.x,p.z)*3.); vec4 q = modelViewMatrix*vec4(p,1.); f = abs(dot(normalize(normalMatrix*normal), normalize(-q.xyz))); gl_Position = projectionMatrix*q; }`,
    fragmentShader: `varying vec2 v; varying float f; uniform vec3 a, b; uniform float k, on; void main(){ float up = v.y; float e = pow(up, 1.5)*smoothstep(0., .55, f); gl_FragColor = vec4(mix(b, a, up*f)*e*k*on, 1.); }` });
  const shape = (r: number, l: number) => { const g = new THREE.LatheGeometry(Array.from({ length: 33 }, (_, i) => { const u = i / 32; return new THREE.Vector2(r * Math.sin(Math.PI * Math.min(1, 0.14 + (1 - u) * 0.0 + u * 0.42)) * (0.12 + 0.88 * Math.min(1, u * 1.6)) + 0.001, -l * (1 - u)); }), 48); return g; };
  const layers = [m("#ffb347", "#ff7a10", 1.1), m("#ffe0a0", "#ffab2e", 1.8), m("#fffdf4", "#ffe6b0", 4)], g = new THREE.Group();
  g.add(...[[0.95, 7.5], [0.66, 5.2], [0.36, 3.2]].map(([r, l], i) => mesh(shape(r, l), layers[i], [0, 0, 0], [0, 0, 0], false)));
  return { g, set: (t: number, on: number, len = 1) => { g.visible = on > 0.01; g.scale.set(0.8 + 0.2 * on, Math.max(0.01, on * len), 0.8 + 0.2 * on); layers.forEach((l) => { l.uniforms.t.value = t; l.uniforms.on.value = on; }); } };
};
/** Launch smoke: round puffs that roll outwards along the ground, worked out from the clock alone. */
export const buildSmoke = (n: number, m: THREE.Material) => {
  const inst = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 28, 20), m, n); inst.castShadow = inst.receiveShadow = true; inst.frustumCulled = false;
  const o = new THREE.Object3D();
  return { inst, set: (f: (i: number) => { x: number; y: number; z: number; s: number }) => { for (let i = 0; i < n; i++) { const p = f(i); o.position.set(p.x, p.y, p.z); o.scale.setScalar(Math.max(1e-4, p.s)); o.rotation.set(i, i * 2, 0); o.updateMatrix(); inst.setMatrixAt(i, o.matrix); } inst.instanceMatrix.needsUpdate = true; } };
};
const beam = (a: THREE.Vector3, b: THREE.Vector3, r: number) => { const g = new THREE.BoxGeometry(r, a.distanceTo(b), r), o = new THREE.Object3D(); o.position.copy(a).lerp(b, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); o.updateMatrix(); return g.applyMatrix4(o.matrix); };
export const buildGantry = () => {
  const parts: THREE.BufferGeometry[] = [], w = 0.75, H = 12, step = 1.2, P = (x: number, y: number, z: number) => new THREE.Vector3(x * w, y, z * w), c: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  c.forEach(([x, z], i) => { const [x2, z2] = c[(i + 1) % 4]; parts.push(beam(P(x, 0, z), P(x, H, z), 0.13)); for (let y = 0; y < H - 0.1; y += step) { parts.push(beam(P(x, y + step, z), P(x2, y + step, z2), 0.08), (Math.round(y / step) + i) % 2 ? beam(P(x, y, z), P(x2, y + step, z2), 0.055) : beam(P(x2, y, z2), P(x, y + step, z), 0.055)); } });
  const g = group(mesh(mergeGeometries(parts)!, M.steel)); const arms: THREE.Group[] = [];
  for (const y of [4.6, 7.0, 8.9]) { const a = group(mesh(mergeGeometries([beam(new THREE.Vector3(0, 0, 0.18), new THREE.Vector3(2.0, 0, 0.18), 0.07), beam(new THREE.Vector3(0, 0, -0.18), new THREE.Vector3(2.0, 0, -0.18), 0.07), beam(new THREE.Vector3(0, 0.34, 0), new THREE.Vector3(2.0, 0.12, 0), 0.07), ...Array.from({ length: 5 }, (_, i) => beam(new THREE.Vector3(i * 0.4, 0, i % 2 ? 0.18 : -0.18), new THREE.Vector3(i * 0.4 + 0.4, 0, i % 2 ? -0.18 : 0.18), 0.045))])!, M.steel), box(0.2, 0.3, 0.5, M.amber, [2.03, 0.05, 0], 0.03)); a.position.set(0.7, y, 0); arms.push(a); g.add(a); }
  const tip = glow(AMBER, 2); g.add(cyl(0.03, 0.05, 1.6, M.steel, [0, H + 0.8, 0], [0, 0, 0], 12), mesh(new THREE.SphereGeometry(0.12, 20, 16), tip, [0, H + 1.65, 0], [0, 0, 0], false));
  return { g, arms, tip };
};
/** A cone of light in haze. */
export const buildBeam = (len: number, r: number, k: number) => { const geo = new THREE.CylinderGeometry(r * 0.1, r, len, 48, 1, true); geo.translate(0, -len / 2, 0); geo.rotateX(-Math.PI / 2);
  const m = new THREE.ShaderMaterial({ uniforms: { k: { value: k }, c: { value: new THREE.Color("#ffe9c4") } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: `varying float y, f; void main(){ y = uv.y; vec4 q = modelViewMatrix*vec4(position,1.); f = abs(dot(normalize(normalMatrix*normal), normalize(-q.xyz))); gl_Position = projectionMatrix*q; }`, fragmentShader: `varying float y, f; uniform float k; uniform vec3 c; void main(){ gl_FragColor = vec4(c*k*pow(y, 2.2)*pow(f, 1.6), 1.); }` });
  const o = new THREE.Mesh(geo, m); return { o, m }; };
/** The sky: ink above, a warm band at the horizon that a launch can fill with light. */
export const buildSky = () => {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new THREE.Color("#070c18") }, low: { value: new THREE.Color("#1d2a44") }, hot: { value: new THREE.Color("#ff9a14") }, fire: { value: 0 }, base: { value: 0.25 }, dir: { value: new THREE.Vector3(0, 0, -1) }, t: { value: 0 }, stars: { value: 1 } },
    vertexShader: `varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position = p.xyww; }`,
    fragmentShader: `varying vec3 d; uniform vec3 top, low, hot, dir; uniform float fire, base, t, stars; float h(vec3 p){ p = fract(p*.3183+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      void main(){ vec3 n = normalize(d); float y = max(n.y, 0.); vec3 c = mix(low, top, pow(y, .45)); float g = max(dot(n, normalize(dir)), 0.); c = mix(c, hot*(.75+.35*g), clamp(fire*(base+.95*pow(g, 3.)), 0., 1.));
        vec3 q = n*90., i = floor(q), f = fract(q)-.5; float r = h(i); vec3 o = (vec3(h(i+3.1), h(i+7.7), h(i+1.3))-.5)*.6; float s = r > .955 ? smoothstep(.13*(.4+r2(r)), .0, length(f-o)) : 0.; c += vec3(1.,.95,.85)*s*stars*(.35+1.4*h(i+5.))*(1.-clamp(fire*1.4,0.,1.))*smoothstep(-.02,.2,n.y); gl_FragColor = vec4(c, 1.); }`.replace("r2(r)", "fract(r*173.)") });
  const o = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), m); o.renderOrder = -10; o.frustumCulled = false; return { o, u: m.uniforms };
};
export const buildVenus = (r: number) => {
  const tex = paint(1024, 512, (c) => { c.fillStyle = "#f3d9a2"; c.fillRect(0, 0, 1024, 512); for (let i = 0; i < 260; i++) { const y = rnd(i) * 512, h = 4 + rnd(i + 400) * 26; c.fillStyle = ["#ffe9bd", "#e8b865", "#d99a3c", "#fff3d6"][i % 4]; c.globalAlpha = 0.1; c.beginPath(); for (let x = 0; x <= 1024; x += 16) c.lineTo(x, y + Math.sin((x / 1024) * Math.PI * 2 * (1 + (i % 3)) + i) * 13); for (let x = 1024; x >= 0; x -= 16) c.lineTo(x, y + h + Math.sin((x / 1024) * Math.PI * 2 * (1 + (i % 3)) + i + 0.4) * 13); c.fill(); } });
  tex.tex.wrapS = THREE.RepeatWrapping; const ball = mesh(new THREE.SphereGeometry(r, 96, 64), new THREE.MeshStandardMaterial({ map: tex.tex, roughness: 0.9, emissive: "#ffe2ae", emissiveMap: tex.tex, emissiveIntensity: 1.1, fog: false }), [0, 0, 0], [0.3, 0, 0.2], false);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: paint(256, 256, (c) => { const g = c.createRadialGradient(128, 128, 30, 128, 128, 128); g.addColorStop(0, "rgba(255,190,90,.75)"); g.addColorStop(0.4, "rgba(255,170,60,.18)"); g.addColorStop(1, "rgba(255,160,40,0)"); c.fillStyle = g; c.fillRect(0, 0, 256, 256); }).tex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); halo.scale.setScalar(r * 5.4); halo.position.z = -0.1;
  const g = group(halo, ball); return { g, ball, halo };
};
