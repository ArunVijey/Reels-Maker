import * as THREE from "three";
import { back, clamp, drift, inE, inOut, keys, mix, outE, poses, ramp, rnd, smooth } from "./ease";
import type { Cam, Scene, World } from "./film";
import { buildBlast, buildButton, buildCode, buildEmbers, buildLetter, buildPlanet, buildProbe, buildSign } from "./extras";
import { AMBER, CALM, mat, mesh, type Mood } from "./props";
import { word, line } from "./words";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const mood = (o: Partial<Mood>): Mood => ({ ...CALM, ...o });
const lin = (x: number) => x;
export const TAIL = 0.45;        // a breath after the last word, then the film starts again

/** Lines 4 to 12: the missing bar, the panic, the blast, the silence, and the second try. */
export const buildSecond = (W: World) => {
  const { T, scene, camera, echo, con, ship, HIGH, PAD, SPOT, DESK, bar, barM, sky } = W, w = (n: number, s: string, k = 0) => word(T, n, s, k), L = (n: number) => line(T, n), END = T.dur + TAIL;
  /* ---- when things happen ---- */
  const code = L(4).start - 0.16, tiny = w(4, "tiny"), missing = w(4, "missing"), alarm = L(5).start - 0.1, ghost = w(5, "problems") - 0.1, gone1 = w(5, "aren't"), steer = L(6).start - 0.06, s1 = w(6, "steers"), s2 = w(6, "steers", 1), swerve = w(6, "rocket") - 0.12, sw = w(6, "swerves"),
    clock = L(7).start - 0.08, press = w(7, "launch") + 0.42, blow = w(7, "blow"), loss = L(8).start - 0.12, off = L(8).end + 0.2, alone = w(9, "Gone") - 0.42, mend = L(10).start - 0.16, set = w(10, "they") - 0.12, again = w(10, "they") - 0.02, go = w(10, "try") + 0.02, probe = L(11).start - 0.12, fly = w(11, "fly") - 0.12, check = L(12).start - 0.24;
  /* ---- new things to look at ---- */
  const CODE = V(0, -600, 0), SPACE = V(0, 1100, 0);
  const letter = buildLetter(), lines = buildCode(), codeSet = new THREE.Group(); codeSet.position.copy(CODE); letter.g.position.set(-0.62, 0, 0); codeSet.add(letter.g, lines); const floor = mesh(new THREE.PlaneGeometry(120, 120), mat("#0c1322", { roughness: 0.6 }), [0, 0, 0], [-Math.PI / 2, 0, 0]); floor.castShadow = false; codeSet.add(floor); scene.add(codeSet);
  const signs = [[-3.6, 3.4, 1.5, 0], [4.3, 1.4, 1.2, 0.2], [-4.4, -2.6, 1.05, 0.42], [1.4, 6.6, 1.15, 0.5], [3.9, -4.2, 1.5, 0.62], [-1.2, 8.6, 0.8, 0.3]].map(([x, y, s, late]) => { const q = buildSign(); scene.add(q.g); return { ...q, x, y, s, late }; });
  const dots = Array.from({ length: 9 }, (_, i) => { const o = mesh(new THREE.SphereGeometry(0.1, 14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(AMBER).multiplyScalar(1.4) }), [0, 0, 0], [0, 0, 0], false); scene.add(o); return { o, i }; });
  const button = buildButton(); button.g.position.set(1.0, 0, 0.55); W.room.add(button.g);
  const blast = buildBlast(); scene.add(blast.g); const embers = buildEmbers(70); scene.add(embers.inst);
  const craft = buildProbe(); scene.add(craft.g); const planet = buildPlanet(40); scene.add(planet.o);
  const sun = new THREE.DirectionalLight("#ffe2b0", 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02; scene.add(sun, sun.target); const sunAt = V(0, 0, 0), aim = (from: THREE.Vector3, to: THREE.Vector3, r: number, k: number) => { sunAt.copy(from); sun.position.copy(from); sun.target.position.copy(to); sun.intensity = k; sun.visible = true; const c = sun.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.near = 0.5; c.far = from.distanceTo(to) + r * 3; c.updateProjectionMatrix(); };
  const extra = [codeSet, button.g, blast.g, embers.inst, craft.g, planet.o, sun, ...signs.map((s) => s.g), ...dots.map((d) => d.o)];

  /* ---- where the rocket goes: a heading that is steered, added up step by step ---- */
  const heading = (t: number) => keys(t, [[0, -0.5], [s1 - 0.1, 0.28, 0.42], [s2 - 0.1, -1.15, 0.38]]) + 0.3 * ramp(t, s1 + 0.3, s2 - 0.1) * (1 - ramp(t, s2 - 0.1, s2 + 0.28)) - 0.3 * ramp(t, s2 + 0.25, swerve + 0.1) + drift(t * 6, 11) * 0.05 * ramp(t, s1, s1 + 0.3) + ramp(t, swerve + 0.05, sw + 0.55, (p) => p * p * (1.6 - 0.6 * p)) * -3.3 + Math.max(0, t - sw - 0.55) * -3.4, SPEED = 8, STEP = 1 / 240, T0 = ghost - 6, path: THREE.Vector3[] = [V(0, 0, 0)];
  for (let t = T0; t < blow + 0.1; t += STEP) { const a = heading(t); path.push(path[path.length - 1].clone().add(V(-Math.sin(a), Math.cos(a), 0).multiplyScalar(SPEED * STEP))); }
  const P = (t: number) => { const f = clamp((t - T0) / STEP, 0, path.length - 1.001), i = Math.floor(f); return path[i].clone().lerp(path[i + 1], f - i).add(HIGH); }, dir = (t: number) => { const a = heading(t); return V(-Math.sin(a), Math.cos(a), 0); };
  const BOOM = P(blow), rise = (t: number) => { const u = Math.max(0, t - go); return 6.5 * u * u + 5 * u ** 3; };

  /* ---- cameras ---- */
  const cams: [string, number, boolean, (t: number) => Cam][] = [
    ["code", code, true, (t) => { const p = ramp(t, code, tiny - 0.05, (x) => 1 - (1 - x) ** 2.6), q = ramp(t, tiny - 0.4, missing + 0.1, smooth), r = ramp(t, missing - 0.02, missing + 0.5, outE); return { at: V(mix(-3.0, 4.6, p) - 1.1 * q, mix(3.4, 1.0, p) + 0.9 * q + 0.5 * r, mix(32, 13.4, p) - 0.5 * q - 1.3 * r).add(CODE), to: V(mix(0, 0.1, p) - 0.1 * q - 0.12 * r, mix(2.2, 1.12, p) + 0.25 * r, 0).add(CODE), fov: 39, focus: mix(14, 13.2, p) - 0.9 * q - 1.2 * r, aperture: 0.07, roll: mix(-0.12, 0, p) }; }],
    ["alarm", alarm, true, (t) => { const u = t - alarm; return { at: V(0.02 - u * 0.05, 0.72, 3.35 - u * 0.25), to: V(-0.04 - u * 0.02, 0.5, 0), fov: 37, focus: 3.05 - u * 0.23, aperture: 0.016, roll: -0.02 - u * 0.02 }; }],
    ["ghost", ghost, false, (t) => { const u = t - ghost; return { at: P(t).add(V(3.5 - u * 1.4, -3 + u * 0.6, 27 - u * 1.2)), to: P(t).add(V(0.4, -0.4, 0)), fov: 44, focus: 26, aperture: 0.03 }; }],
    ["steer", steer, false, (t) => { const u = t - steer; return { at: P(t - 0.1).add(V(5.5 - u * 2.2, -1.5 - u * 0.5, 17.5 + u * 1.6)), to: P(t - 0.07).add(V(0.2, -1.9, 0)), fov: 54, focus: 18, aperture: 0.04, shake: 0.1, roll: heading(t - 0.12) * 0.22 }; }],
    ["swerve", swerve, false, (t) => { const u = t - swerve, c = P(sw + 0.1); return { at: c.clone().add(V(-4 + u * 2, -5 + u * 2.2, 31 + u * 3)), to: c.clone().lerp(P(t - 0.15), 0.55).add(V(0, -2.2, 0)), fov: 48, focus: 31, aperture: 0.03, shake: 0.12, roll: 0.12 - u * 0.16 }; }],
    ["clock", clock, true, (t) => { const u = t - clock, p = ramp(t, w(7, "minutes") - 0.1, w(7, "after") + 0.3, inOut); return { at: V(mix(-0.44, 0.72, p), mix(0.68, 0.66, p), mix(2.15, 3.15, p) - u * 0.08), to: V(mix(-0.5, 0.74, p), mix(0.5, 0.42, p), 0.1), fov: 37, focus: mix(1.95, 2.75, p) - u * 0.08, aperture: 0.016, roll: mix(0.05, -0.08, p), shake: 0.006 + 0.004 * p }; }],
    ["press", press, true, (t) => { const u = t - press; return { at: V(1.2 - u * 0.05, 0.46 - u * 0.05, 1.47 - u * 0.24), to: V(0.985, 0.13, 0.55), fov: 32, focus: 0.98 - u * 0.24, aperture: 0.012, roll: -0.05, shake: 0.004 }; }],
    ["blast", blow, false, (t) => { const u = t - blow; return { at: BOOM.clone().add(V(-3, -4, 39 + 5 * outE(clamp(u / 1.1)))), to: BOOM.clone().add(V(0, -1.8, 0)), fov: 46, focus: 42, aperture: 0.03, shake: 1.1 * Math.exp(-u * 3.2), roll: 0.05 * drift(u * 15, 9) * Math.exp(-u * 3) }; }],
    ["loss", loss, true, (t) => { const u = t - loss; return { at: V(0.04, 0.78, 5.1 - u * 0.24), to: V(0.03, 0.72 + u * 0.015, 0), fov: 40, focus: 4.9 - u * 0.24, aperture: 0.014 }; }],
    ["alone", alone, true, (t) => { const u = t - alone; return { at: V(0.62, 0.6, 2.75 - u * 0.13), to: V(0.53, 0.47, 0.1), fov: 34, focus: 2.35 - u * 0.13, aperture: 0.02 }; }],
    ["mend", mend, true, (t) => { const p = ramp(t, mend + 0.28, set + 0.05, inOut); return { at: V(mix(-0.1, -0.05, p), mix(0.36, 0.78, p), mix(2.15, 3.1, p)), to: V(mix(-0.16, -0.2, p), mix(-0.05, 0.5, p), mix(0.4, 0, p)), fov: 36, focus: mix(1.6, 2.85, p), aperture: 0.014 }; }],
    ["again", again, false, (t) => { const u = t - again, y = rise(t); return { at: V(10.5 - u * 1.2, 7 + u * 2.2, 19 - u * 0.5).add(PAD), to: V(0.4, 4.2 + y * 0.7, 0).add(PAD), fov: 46, focus: 21, aperture: 0.04, shake: 0.05, roll: 0.06 - u * 0.04 }; }],
    ["probe", probe, false, (t) => { const u = t - probe, a = -0.85 + u * 0.42; return { at: V(Math.sin(a) * 8.2, 0.7 - u * 0.35, Math.cos(a) * 8.2).add(SPACE), to: V(0, -0.35, 0).add(SPACE), fov: 40, focus: 8, aperture: 0.03, roll: 0.12 - u * 0.05 }; }],
    ["fly", fly, false, (t) => { const u = t - fly; return { at: V(-1.5 + u * 0.9, 1.6 - u * 0.15, 15).add(SPACE), to: V(-0.4 + u * 0.35, -1.5, 0).add(SPACE), fov: 44, focus: 15, aperture: 0.03, roll: -0.06 + u * 0.04 }; }],
    ["check", check, true, (t) => { const p = ramp(t, check + 0.55, END - 0.03, inOut), f = W.first(), u = Math.min(1, (t - check) / 0.9); return { at: V(0.12, 0.66, 5.2 - 0.3 * outE(u)).lerp(f.at, p), to: V(0.1, 0.46, 0).lerp(f.to, p), fov: mix(39, f.fov, p), focus: mix(4.8, f.focus!, p), aperture: mix(0.012, f.aperture!, p) }; }],
  ];

  /* ---- what the console shows ---- */
  const draw = (c: CanvasRenderingContext2D, t: number) => {
    const small = (s: string, x: number, y: number, a = 0.6, px = 30) => { c.globalAlpha = a; c.fillStyle = "#FFB43C"; c.font = `600 ${px}px 'IBM Plex Mono'`; c.textAlign = "left"; c.fillText(s, x, y); }, big = (s: string, y: number, px: number, a = 1) => { c.globalAlpha = a; c.fillStyle = "#FFC04A"; c.textAlign = "center"; c.font = `700 ${px}px 'IBM Plex Mono'`; c.fillText(s, 512, y); };
    if (t < clock) { small("FLIGHT PATH", 84, 98); c.globalAlpha = 0.9; c.strokeStyle = "#FFB43C"; c.lineWidth = 8; c.setLineDash([22, 16]); c.beginPath(); for (let x = 0; x <= 850; x += 10) c.lineTo(84 + x, 600 - 300 * Math.sin((x / 850) * 1.4)); c.stroke(); c.setLineDash([]);
      [["TOO FAST", 90, 170, 0.1], ["OFF COURSE", 330, 330, w(5, "computer") - alarm], ["TOO LOW", 170, 490, w(5, "sees") - alarm - 0.02]].forEach(([s, x, y, at], i) => { const u = t - alarm - (at as number); if (u < 0) return; const k = back(clamp(u / 0.18)), W2 = (s as string).length * 58 + 150; c.save(); c.translate((x as number) + W2 / 2, (y as number) + 60); c.scale(k, k); c.globalAlpha = 1; c.fillStyle = Math.floor(u * 7 + i) % 2 && u > 0.25 ? "#FFD27A" : "#FFAE22"; c.beginPath(); c.roundRect(-W2 / 2, -62, W2, 124, 16); c.fill(); c.fillStyle = "#120a00"; c.font = "700 90px 'IBM Plex Mono'"; c.textAlign = "left"; c.fillText("!", -W2 / 2 + 26, 32); c.fillText(s as string, -W2 / 2 + 98, 32); c.restore(); }); }
    else if (t < loss) { small("MISSION CLOCK", 84, 98); big(`4:${50 + Math.min(3, Math.floor((t - clock) * 1.45))}`, 430, 300); if (Math.floor((t - clock) * 5) % 2 === 0) { c.globalAlpha = 1; c.fillStyle = "#FFAE22"; c.fillRect(84, 520, 856, 120); c.fillStyle = "#120a00"; c.textAlign = "center"; c.font = "700 96px 'IBM Plex Mono'"; c.fillText("OFF COURSE", 512, 614); } }
    else if (t < alone) { const k = clamp((t - off) / 0.16); if (k <= 0) { const n = Math.min(18, Math.ceil(18 * outE(clamp((t - loss - 0.05) / 1.1)))); small("COST OF MARINER 1", 84, 98); big("OVER", 270, 100, 0.8); big(`$${n},000,000`, 440, 142); const f = Math.floor(t * 9); if (rnd(f) > 0.8) { c.globalAlpha = 0.5; c.fillRect(0, rnd(f + 3) * 700, 1024, 26); } } else if (k < 1) { c.globalAlpha = 1; c.fillStyle = "#FFE0A0"; const ww = mix(960, 14, inE(k)); c.fillRect(512 - ww / 2, 366, ww, 8); } }
    else if (t < set) { W.showR(c, t, true, 0.32 * ramp(t, mend, mend + 0.2)); }
    else W.showR(c, t, false, 1);
  };

  /* ---- Echo ---- */
  const scared = { brow: 1.2, browTilt: -0.24, pupil: 0.48, lid: 0, mouth: 0.6, smile: -0.9 };
  const acts: [number, Mood, number?][] = [
    [code, mood({ yaw: 0.1, pitch: -0.2, gx: 0.1, gy: 0.5, lid: 0.05, brow: 0.6, pupil: 0.8, smile: -0.1 })],
    [tiny - 0.1, mood({ yaw: 0.25, pitch: -0.42, gx: 0.25, gy: 0.75, lid: 0, brow: 0.8, pupil: 0.85, mouth: 0.15, smile: 0, lx: -0.28, ly: 0.3, lz: 0.2, rx: 0.42, ry: 0.86, rz: 0.12 }), 0.35],
    [missing, mood({ yaw: 0.3, pitch: -0.42, gx: 0.25, gy: 0.8, ...scared, lx: -0.2, ly: 0.42, lz: 0.3, rx: 0.22, ry: 0.42, rz: 0.3, squash: 0.04 }), 0.18],
    [alarm - 0.02, mood({ yaw: -0.55, gx: -0.8, gy: 0.15, lid: 0, brow: 1.0, browTilt: -0.15, pupil: 0.6, mouth: 0.3, smile: -0.6, lx: -0.36, ly: 0.46, lz: 0.24, rx: 0.36, ry: 0.42, rz: 0.24 }), 0.01],
    [w(5, "computer"), mood({ yaw: -0.6, gx: -0.8, gy: 0.0, ...scared, hop: 0.02, lx: -0.38, ly: 0.52, lz: 0.22, rx: 0.36, ry: 0.5, rz: 0.24, lean: -0.08 }), 0.12],
    [w(5, "sees"), mood({ yaw: -0.5, gx: -0.85, gy: -0.3, ...scared, brow: 1.35, lx: -0.28, ly: 0.56, lz: 0.28, rx: 0.34, ry: 0.56, rz: 0.26, lean: -0.14 }), 0.12],
    [clock - 0.02, mood({ yaw: -0.35, gx: -0.6, gy: 0, ...scared, lx: -0.33, ly: 0.66, lz: 0.12, rx: 0.33, ry: 0.66, rz: 0.12 }), 0.01],
    [w(7, "after") - 0.15, mood({ yaw: 0.35, pitch: 0.22, gx: 0.65, gy: -0.7, ...scared, brow: 1.0, browTilt: -0.32, mouth: 0.35, smile: -1, lx: -0.2, ly: 0.36, lz: 0.32, rx: 0.4, ry: 0.4, rz: 0.24 }), 0.3],
    [w(7, "launch") + 0.1, mood({ yaw: 0.3, pitch: 0.18, gx: 0.6, gy: -0.7, lid: 0.42, under: 0.3, brow: 0.6, browTilt: -0.36, pupil: 0.55, mouth: 0.1, smile: -1, lx: -0.2, ly: 0.34, lz: 0.32, rx: 0.45, ry: 0.46, rz: 0.24 }), 0.22],
    [loss - 0.02, mood({ yaw: 0.0, pitch: -0.12, gy: 0.4, lid: 0, lx: -0.33, ly: 0.2, lz: 0.12, rx: 0.33, ry: 0.2, rz: 0.12 }), 0.01],
    [loss + 0.9, mood({ yaw: 0.0, pitch: 0.12, gy: 0.0, lid: 0.3, squash: -0.05, lx: -0.29, ly: 0.12, lz: 0.12, rx: 0.29, ry: 0.12, rz: 0.12 }), 1.5],
    [alone - 0.02, mood({ yaw: 0.08, pitch: 0.06, gx: 0.05, gy: -0.1, lid: 0.34, under: 0.12, brow: 0.7, browTilt: -0.3, pupil: 0.95, smile: -0.8, squash: -0.03, lx: -0.27, ly: 0.12, lz: 0.16, rx: 0.27, ry: 0.12, rz: 0.16 }), 0.01],
    [w(9, "Gone") + 0.15, mood({ yaw: -0.1, pitch: 0.1, roll: 0.05, gx: -0.15, gy: -0.7, lid: 0.6, under: 0.12, brow: 0.35, browTilt: -0.3, pupil: 1, smile: -1, squash: -0.05, lx: -0.25, ly: 0.09, lz: 0.17, rx: 0.25, ry: 0.09, rz: 0.17 }), 0.7],
    [mend - 0.45, mood({ yaw: -0.5, pitch: 0.1, gx: -0.7, gy: -0.7, lid: 0.3, under: 0.1, brow: 0.6, browTilt: -0.1, pupil: 0.95, smile: -0.2, lx: -0.25, ly: 0.1, lz: 0.17, rx: 0.25, ry: 0.1, rz: 0.17 }), 0.3],
    [mend + 0.4, mood({ yaw: -0.75, pitch: 0, gx: -0.75, gy: 0.2, lid: 0.18, under: 0.15, brow: 0.2, browTilt: 0.1, pupil: 0.95, smile: 0.3 }), 0.4],
    [set, mood({ yaw: -0.6, gx: -0.7, gy: 0.2, lid: 0.15, under: 0.35, brow: 0.8, browTilt: 0.05, pupil: 1, mouth: 0.15, smile: 1, squash: 0.03 }), 0.15],
    [check - 0.02, mood({ yaw: 0.0, gx: 0.05, gy: 0.05, lid: 0.12, under: 0.4, brow: 0.7, smile: 1, mouth: 0.12, pupil: 1.05, lx: -0.36, ly: 0.4, lz: 0.24, rx: 0.34, ry: 0.2, rz: 0.2 }), 0.01],
    [w(12, "work") - 0.1, mood({ yaw: -0.7, gx: -0.75, gy: 0.25, lid: 0.15, under: 0.25, brow: 0.5, smile: 0.9, pupil: 0.95, lx: -0.46, ly: 0.58, lz: 0.16, rx: 0.3, ry: 0.2, rz: 0.16, lean: 0.06 }), 0.25],
    [w(12, "Then"), mood({ yaw: 0.05, roll: 0.06, gx: 0.05, gy: 0.05, lid: 0.18, under: 0.45, brow: 0.55, smile: 1, pupil: 1.05, lx: -0.34, ly: 0.32, lz: 0.22, rx: 0.3, ry: 0.2, rz: 0.16 }), 0.22],
    [w(12, "check", 0) > w(12, "Then") ? w(12, "check") + 0.1 : w(12, "again") - 0.35, { ...W.firstMood }, 0.5],
  ];
  const hold = (h: THREE.Object3D, at: THREE.Vector3, p: number, rot: [number, number, number]) => { h.parent!.updateWorldMatrix(true, false); h.position.lerp(h.parent!.worldToLocal(at.clone()), p); h.rotation.set(mix(h.rotation.x, rot[0], p), mix(h.rotation.y, rot[1], p), mix(h.rotation.z, rot[2], p)); };

  const play = (name: string, t: number) => {
    const { key, rim, crt, dome, fire, flood, flame, smoke, trail, rocket } = W, inside = ["alarm", "clock", "press", "loss", "alone", "mend", "check"].includes(name), high = ["ghost", "steer", "swerve", "blast"].includes(name), space = name === "probe" || name === "fly", pad = name === "again";
    for (const o of [ship, W.out, W.room, W.board, W.link, W.earth, W.venus.g, smoke.inst, trail.inst, fire, key, rim, crt, bar, ...flood.flatMap((f) => [f.l, f.b.o])]) o.visible = false;
    const u = sky.u, s0 = (fire0: number, base: number, dy: number, stars: number, low: string) => { u.fire.value = fire0; u.base.value = base; u.dir.value.set(0, dy, -1); u.stars.value = stars; u.low.value.set(low); }; s0(0, 0.25, 0.12, 0.8, "#1d2a44"); W.flash(1);
    const fogOn = (c: string, d: number) => { scene.fog = new THREE.FogExp2(c, d); }; scene.fog = null; dome.color.set("#7e95c9"); W.crew(t); scene.environmentIntensity = 0.22; let fear = 0;
    /* Echo is in the room, or at the foot of the letter */
    const m = poses<Mood>(t, acts); if (["alarm", "clock"].includes(name)) fear = 1; if (name === "code") fear = ramp(t, missing, missing + 0.15) * 0.6;
    m.yaw += drift(t * 19, 6) * 0.014 * fear; m.lx += drift(t * 21, 7) * 0.012 * fear; m.rx += drift(t * 23, 8) * 0.012 * fear; m.ly += drift(t * 22, 9) * 0.01 * fear; if (name === "alarm") m.gx += 0.25 * Math.sign(Math.sin(t * 15)) * 0.4;
    echo.root.visible = inside || name === "code"; echo.root.scale.setScalar(1); echo.root.rotation.y = -0.12; echo.root.position.set(0.56, 0, 0.12);
    const loopT = name === "check" ? t - END + 3 / 0.27 : t;         // the last frame blinks and breathes like the first
    echo.set(m, loopT, name === "loss" || name === "alone" ? 0.03 : name === "mend" ? 0.1 + 0.9 * ramp(t, set, set + 0.2) : 1);

    if (name === "code") { codeSet.visible = true; scene.add(echo.root); echo.root.position.set(1.62, 0, 0.9).add(CODE); echo.root.rotation.y = -0.75; const here = ramp(t, tiny - 0.02, tiny + 0.3, outE), fade = ramp(t, missing - 0.02, missing + 0.42);
      letter.bar.visible = here > 0.01 && fade < 0.99; letter.bar.scale.set(here * (1 - 0.0 * fade), 1, 1); letter.barM.opacity = (rnd(Math.floor(t * 28)) > 0.35 + 0.0 * t || fade === 0 ? 1 : 0.15) * (1 - fade); letter.barM.emissiveIntensity = 2.0 + 1.2 * Math.sin((t - tiny) * 9) * (1 - fade); letter.bar.position.y = letter.y + drift(t * 30, 2) * 0.03 * ramp(t, w(4, "is"), missing);
      const slotOn = 1 - here + ramp(t, missing + 0.1, missing + 0.4); letter.slotM.color.set(AMBER).multiplyScalar(clamp(slotOn) * (0.9 + 0.7 * Math.sin(t * 8))); letter.slot.visible = slotOn > 0.02; lines.children.forEach((o, i) => { o.position.x += 0; o.visible = rnd(Math.floor(t * 5 + i * 0.7) + i * 13) > 0.06; });
      aim(V(-6, 9, 9).add(CODE), V(0, 1.4, 0).add(CODE), 6, 1.9); W.stage(V(0, 1.6, 0).add(CODE), 6, 0.55); fire.visible = true; fire.position.set(0.2, 2.6, 2.6).add(CODE); fire.intensity = 7 + 4 * here * (1 - fade); fogOn("#05080f", 0.028); s0(0, 0.2, 0.1, 0, "#05080f"); scene.environmentIntensity = 0.03; return; }

    if (inside) { W.room.visible = true; key.visible = rim.visible = crt.visible = true; W.out.visible = true; fogOn("#0c1424", 0.0065); crt.position.set(-0.3, 0.6, 0.75); W.stage(V(0, 0.4, 0), 2.4, 0.55); key.intensity = 58; rim.intensity = 30; crt.intensity = 1.1; bar.visible = true; bar.position.copy(DESK); bar.rotation.set(0, 0.75, 0); barM.emissiveIntensity = 1.0; W.lit(t, 1);
      if (name === "alarm") { echo.root.position.x = 0.44; const f = 0.5 + 0.5 * Math.sin((t - alarm) * 26); crt.intensity = 1.6 + 1.1 * f; key.intensity = 34; }
      if (name === "clock" || name === "press") { button.g.visible = true; const f = Math.floor((t - clock) * 5) % 2 === 0 ? 1 : 0; crt.intensity = 0.9 + 1.0 * f; key.intensity = 30; button.red.emissiveIntensity = 0.75 + 0.5 * Math.max(0, Math.sin(t * 13)); fire.visible = true; fire.position.set(1.0, 0.42, 0.95); fire.color.set("#ff2a14"); fire.intensity = 0.13 + 0.08 * Math.max(0, Math.sin(t * 13)); button.top.position.y = 0.105;
        const B = V(1.0, 0, 0.55); W.mug.visible = false; if (name === "clock") hold(echo.hands[1], B.clone().add(V(-0.05 + drift(t * 17, 3) * 0.012, 0.42 + drift(t * 19, 4) * 0.012, -0.02)), ramp(t, w(7, "after") + 0.05, w(7, "launch") + 0.15), [0.1, 0.2, -1.7]);
        else { const hit = blow - 0.09, y = keys(t, [[0, 0.3], [hit - 0.2, 0.36, 0.13]]) - (t > hit - 0.07 ? ramp(t, hit - 0.07, hit, inE) * (0.36 - 0.212) : 0), k = ramp(t, hit - 0.012, hit + 0.004, lin); button.top.position.y = 0.105 - 0.024 * k; button.red.emissiveIntensity = mix(button.red.emissiveIntensity, 0.8, k); hold(echo.hands[1], B.clone().add(V(0, y - 0.024 * k + drift(t * 21, 3) * 0.006 * (1 - k), 0.0)), 1, [0.15, 0.3, -1.85]); } }
      if (name === "loss") { const a = t - loss, g = Math.exp(-a * 0.75); echo.root.rotation.y = Math.PI + 0.12; s0(0.1 + 0.85 * g, 0.45, 0.28, 1, "#1d2a44"); scene.fog = new THREE.FogExp2(new THREE.Color("#0c1424").lerp(new THREE.Color("#c06a10"), 0.5 * g).getHex(), 0.0065); key.intensity = 13; rim.color.set("#ffb45e"); rim.intensity = 12 + 105 * g; rim.position.set(0.3, 3.6, -3.4); crt.intensity = t < off ? 0.8 : 0.8 * (1 - clamp((t - off) / 0.16)); W.stage(V(0, 0.4, 0), 2.4, 0.22); W.lit(t, t < off ? 0.7 : 0.0);
        blast.g.visible = true; blast.g.position.set(1.5, 21.5, -74); blast.g.scale.setScalar(1.0); blast.set(0.95 + a * 0.4); embers.inst.visible = true; embers.set(t, 1.2 * g + 0.4); }
      if (name === "alone") { const a = t - alone; key.intensity = 9; crt.intensity = 0; rim.intensity = 24; W.stage(V(0, 0.4, 0), 2.4, 0.2); W.lit(t, 0); embers.inst.visible = true; embers.set(loss + (t - loss) * 0.6, 0.55 * Math.exp(-a * 0.7), 0.045); s0(0.05, 0.3, 0.2, 1, "#1a2438"); }
      if (name === "mend") { const on = ramp(t, set - 0.01, set + 0.14), pick = mend + 0.3, p = ramp(t, pick, set, inOut); key.intensity = mix(11, 44, on); crt.intensity = 0.05 + 2.4 * on * (1 + 0.8 * Math.exp(-(t - set) * 6) * on); rim.intensity = 26; W.stage(V(0, 0.4, 0), 2.4, mix(0.24, 0.55, on)); W.lit(t, on); echo.root.position.x = 0.36;
        const grab = ramp(t, mend - 0.1, pick - 0.02, smooth), at = DESK.clone().lerp(SPOT, p).add(V(0.05 * Math.sin(p * Math.PI), 0.05 * Math.sin(p * Math.PI), 0.1 * Math.sin(p * Math.PI))); bar.position.copy(at); bar.rotation.set(0, mix(0.75, 0.2, p), 0.12 * Math.sin(p * Math.PI)); barM.emissiveIntensity = 1.0 + 0.9 * p + 5 * on * Math.exp(-(t - set) * 7) * on + 0.4 * on;
        const away = ramp(t, set + 0.06, set + 0.32); hold(echo.hands[0], at.clone().add(V(0.09 + (1 - grab) * 0.3 + away * 0.2, mix(0.045, -0.05, p) + (1 - grab) * 0.24 - away * 0.12, 0.05)), 1, [-0.35, 0.2, 0.75]); }
      if (name === "check") { const q = ramp(t, w(12, "Then") - 0.1, END - 0.1, inOut); echo.root.position.x = mix(0.56, 0.4, q); key.intensity = mix(60, 34, q); bar.position.copy(SPOT); bar.rotation.set(0, 0.2, 0); barM.emissiveIntensity = 2.3 + 2.2 * Math.exp(-(((t - w(12, "again")) / 0.12) ** 2)); }
      if (name === "check" || name === "alarm" || name === "clock") { flood.forEach((f) => { f.l.visible = f.b.o.visible = name === "check"; f.l.intensity = 300; f.b.m.uniforms.k.value = 0.2; }); W.venus.g.visible = true; W.venus.g.position.copy(V(-46, 92, -190).add(PAD)); W.venus.g.scale.setScalar(0.3); W.venus.g.lookAt(camera.position); }
      if (name === "check") { ship.visible = true; ship.position.copy(V(0, 0.42, 0).add(PAD)); ship.rotation.set(0, 0, 0); flame.set(t, 0); rocket.beacon.color.set(AMBER).multiplyScalar(2 + 1.5 * Math.sin((t - END) * 6)); W.gantry.arms.forEach((a) => { a.rotation.y = 0; }); W.gantry.tip.color.set(AMBER).multiplyScalar(1 + 1.6 * Math.max(0, Math.sin((t - END) * 3.4))); }
      return; }

    if (high) { const c = P(Math.min(t, blow)); W.earth.visible = true; W.earth.position.copy(c.clone().sub(HIGH).multiplyScalar(0.82).add(V(HIGH.x + 18, HIGH.y - 326, HIGH.z - 60))); s0(0, 0.25, 0.12, 1, "#0c1426"); dome.color.set("#8ea3d4"); W.stage(c, 12, 1.5);
      if (name !== "blast") { ship.visible = true; const d = dir(t), turn = (heading(t + 0.06) - heading(t - 0.06)) / 0.12; ship.rotation.set(0, 0.5 + 0.3 * ramp(t, swerve, sw + 0.5), heading(t) + drift(t * 9, 3) * 0.02); ship.position.copy(c).addScaledVector(d, -5); flame.set(t, 0.9 + 0.08 * Math.sin(t * 61), 0.95); flame.g.rotation.z = clamp(-turn * 0.09, -0.42, 0.42); rocket.beacon.color.set(AMBER).multiplyScalar(0.05); fire.visible = true; fire.color.set("#ff9a2a"); fire.position.copy(c).addScaledVector(d, -6.5).add(V(0, 0, 2.5)); fire.intensity = 150;
        smoke.inst.visible = true; const age0 = t - 0.02; smoke.set((n) => { const j = Math.floor(age0 / 0.013) - n, b = j * 0.013, a = t - b; if (a < 0.05) return { x: 0, y: -50, z: 0, s: 0 }; const q = P(b).addScaledVector(dir(b), -9.4), r = 0.16 + a * 0.45; return { x: q.x + (rnd(j) - 0.5) * r * 2, y: q.y + (rnd(j + 31) - 0.5) * r * 2, z: q.z + (rnd(j + 77) - 0.5) * r * 2, s: (0.42 + rnd(j + 13) * 0.42) * (0.55 + 1.15 * (1 - Math.exp(-a * 1.8))) * clamp((5.4 - a) * 1.2) }; }); }
      if (name === "ghost") { signs.forEach((s, i) => { const q = t - ghost - 0.02 - s.late * 0.75, out = ramp(t, gone1 + 0.05 + i * 0.045, gone1 + 0.2 + i * 0.045), k = q > 0 ? back(clamp(q / 0.2)) * (1 - out) : 0; s.g.visible = k > 0.01 && !(out > 0 && rnd(Math.floor(t * 34) + i) > 0.55); s.g.position.copy(c).add(V(s.x, s.y - 1.4, 1.5)); s.g.scale.set(k * s.s * (1 + 0.6 * out), k * s.s, k * s.s); s.g.lookAt(camera.position); s.m.color.set(AMBER).multiplyScalar(1.3 + 0.5 * Math.sin((t - ghost) * 24 + i)); });
        const d = dir(t); dots.forEach(({ o, i }) => { o.visible = true; o.position.copy(c).addScaledVector(d, 6.4 + ((i * 1.25 - (t * SPEED)) % 11.25 + 11.25) % 11.25); }); }
      if (name === "blast") { const a = t - blow; blast.g.visible = true; blast.g.position.copy(BOOM); blast.g.scale.setScalar(1); blast.set(a + 0.012); fire.visible = true; fire.color.set("#ffa040"); fire.position.copy(BOOM).add(V(0, 0, 14)); fire.intensity = 900 * Math.exp(-a * 3) + 60; W.flash(1 + 7 * Math.exp(-a * 26)); dome.color.set("#ffca8c"); W.stage(BOOM, 16, 1.2 + 2.2 * Math.exp(-a * 3)); }
      return; }

    if (pad) { const on = 1, y = rise(t); W.out.visible = ship.visible = smoke.inst.visible = fire.visible = true; fogOn("#8f5210", 0.0065); s0(0.9, 0.35, 0.16, 0.5, "#2a3350"); ship.position.copy(V(drift(t * 9, 8) * 0.012, 0.42 + y, 0).add(PAD)); ship.rotation.set(0, -0.3, 0); flame.g.rotation.z = 0; flame.set(t, on * (0.94 + 0.06 * Math.sin(t * 71)), 1.05); fire.color.set("#ff9a2a"); fire.position.copy(ship.position).add(V(0.2, -1.2, 1.6)); fire.intensity = 170 * (1 + 0.17 * Math.sin(t * 47)); rocket.beacon.color.set(AMBER).multiplyScalar(3); W.gantry.arms.forEach((a) => { a.rotation.y = 1.25; });
      const T1 = again - 0.75; smoke.set((n) => { const born = T1 + (n / 420) * 1.9, a = t - born; if (a <= 0) return { x: 0, y: -50, z: 0, s: 0 }; const th = rnd(n) * 6.283, reach = (2.2 + rnd(n + 300) * 9.5) * (1 - Math.exp(-a * 1.7)); return { x: PAD.x + Math.cos(th) * (1.1 + reach) * 1.2, y: PAD.y + 0.25 + (0.3 + rnd(n + 80) * 1.1) * a * 0.9, z: PAD.z + Math.sin(th) * (1.0 + reach * 0.8), s: (0.22 + rnd(n + 50) ** 2 * 0.75) * (0.5 + 1.3 * (1 - Math.exp(-a * 1.5))) }; });
      dome.color.set("#ffcb86"); W.stage(V(0, 4 + y, 1).add(PAD), 13, 1.8); return; }

    if (space) { craft.g.visible = true; s0(0, 0.2, 0.1, 1, "#070c18"); scene.environmentIntensity = 0.3; dome.color.set("#8ea3d4");
      if (name === "probe") { craft.g.position.copy(SPACE); craft.g.rotation.set(0.25, 0.35 + (t - probe) * 0.12, -0.72); aim(V(9, 6, 8).add(SPACE), SPACE, 4, 4.2); W.stage(SPACE, 4, 0.5); }
      else { const q = t - fly; planet.o.visible = true; planet.o.position.copy(V(17 - q * 5.2, -39.5 - q * 0.7, -34).add(SPACE)); planet.u.t.value = t * 0.3; planet.u.sun.value.set(-0.72, 0.6, 0.12).normalize(); const at = V(-2.4 + q * 1.9, -0.9 + q * 1.25, 0).add(SPACE); craft.g.position.copy(at); craft.g.scale.setScalar(1); craft.g.rotation.set(0.3, -0.35 + q * 0.16, -0.62 + q * 0.1); aim(at.clone().add(V(-8, 9, 7)), at, 4, 4.2); W.stage(at, 4, 0.5); fire.visible = true; fire.color.set("#ffb04a"); fire.position.copy(at).add(V(1, -5, -3)); fire.intensity = 26; } }
  };
  const scenes: Scene[] = cams.map(([name, from, inside, cam]) => ({ name, from, inside, cam }));
  /** Put everything back where the first half expects it. */
  const reset = () => { for (const o of extra) o.visible = false; echo.root.visible = W.mug.visible = true; echo.root.position.set(0.56, 0, 0.12); echo.root.rotation.y = -0.12; if (echo.root.parent !== W.room) W.room.add(echo.root); W.rim.color.set("#a9bfff"); W.rim.position.set(1.5, 3.4, -2.2); W.fire.color.set("#ff9a2a"); W.flame.g.rotation.z = 0; scene.environmentIntensity = 0.22; };
  const jitter = (a: number, r: number) => { if (sun.visible) { const k = sunAt.distanceTo(sun.target.position) * 0.12 * r; sun.position.copy(sunAt).add(V(Math.cos(a) * k, Math.sin(a) * k, 0)); } };
  return { scenes, play, draw, reset, jitter, from: code, end: END };
};
