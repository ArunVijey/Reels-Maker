import * as THREE from "three";
import { back, clamp, drift, inE, inOut, keys, mix, outE, poses, ramp, rnd, smooth } from "./ease";
import type { Look, Rig, Shot } from "./lens";
import { AMBER, CALM, CREAM, INK, box, buildBeam, buildConsole, buildEcho, buildFlame, buildGantry, buildRocket, buildSky, buildSmoke, buildTape, buildVenus, cyl, glow, group, lathe, mat, mats, mesh, paint, type Mood } from "./props";
import { buildSecond } from "./second";
import { word, line, type Timing } from "./words";


const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const PAD = V(0, -1.15, -33), HIGH = V(0, 420, -80);       // the launch pad, and the place high above it
const mood = (o: Partial<Mood>): Mood => ({ ...CALM, ...o });
export type Cam = { at: THREE.Vector3; to: THREE.Vector3; fov: number; focus?: number; aperture?: number; roll?: number; shake?: number };
export type Scene = { name?: string; from: number; cam: (t: number) => Cam; inside: boolean };

export const buildFilm = (gl: THREE.WebGLRenderer, T: Timing): Rig => {
  const w = (n: number, s: string, k = 0) => word(T, n, s, k), L = (n: number) => line(T, n);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, 9 / 16, 0.05, 2000);
  scene.fog = new THREE.FogExp2("#0c1424", 0.0065);
  const sky = buildSky(); scene.add(sky.o);

  /* ---- the control room ---- */
  const room = new THREE.Group(); scene.add(room);
  room.add(box(3.6, 0.09, 1.75, mats.desk, [0, -0.045, 0.05], 0.03), box(3.4, 1.05, 1.45, mats.dark, [0, -0.61, 0.02], 0.03), box(3.6, 0.03, 0.03, mats.amber, [0, -0.115, 0.915], 0.01));
  const drawerLights: THREE.MeshBasicMaterial[] = [];
  for (let i = -2; i <= 2; i++) { room.add(box(0.6, 0.78, 0.03, mats.steel, [i * 0.66, -0.62, 0.75], 0.025), box(0.2, 0.025, 0.04, mats.creamDim, [i * 0.66, -0.34, 0.775], 0.01)); for (let k = 0; k < 8; k++) { const m = glow(AMBER); drawerLights.push(m); room.add(mesh(new THREE.CircleGeometry(0.015, 20), m, [i * 0.66 - 0.18 + (k % 4) * 0.12, -0.5 - Math.floor(k / 4) * 0.1, 0.767], [0, 0, 0], false)); } }
  const wall = new THREE.Shape([[-6, -1.15], [6, -1.15], [6, 6], [-6, 6]].map(([x, y]) => new THREE.Vector2(x, y))), open = new THREE.Path([[-1.75, 0.3], [-1.75, 4.6], [1.75, 4.6], [1.75, 0.3]].map(([x, y]) => new THREE.Vector2(x, y))); wall.holes.push(open);
  room.add(mesh(new THREE.ExtrudeGeometry(wall, { depth: 0.22, bevelEnabled: false }), mats.wall, [0, 0, -2.75])); const frame = mats.steel;
  room.add(box(3.8, 0.12, 0.42, frame, [0, 0.26, -2.62], 0.03), box(3.8, 0.12, 0.42, frame, [0, 4.64, -2.62], 0.03), box(0.12, 4.5, 0.42, frame, [-1.8, 2.45, -2.62], 0.03), box(0.12, 4.5, 0.42, frame, [1.8, 2.45, -2.62], 0.03));
  room.add(mesh(new THREE.PlaneGeometry(14, 9), mat("#111929", { roughness: 0.55 }), [0, -1.15, 1.6], [-Math.PI / 2, 0, 0]));
  const tape = buildTape(); tape.g.position.set(-2.35, -1.15, -2.0); tape.g.rotation.y = 0.42; room.add(tape.g);
  const tape2 = buildTape(); tape2.g.position.set(2.45, -1.15, -2.0); tape2.g.rotation.y = -0.42; room.add(tape2.g);
  const con = buildConsole(); con.g.position.set(-0.52, 0, -0.3); con.g.rotation.y = 0.2; room.add(con.g);
  const echo = buildEcho(); echo.root.position.set(0.56, 0, 0.12); room.add(echo.root); echo.root.rotation.y = -0.12;
  // coffee, and a listing with the equation on it
  const mug = group(lathe([[0, 0], [0.068, 0], [0.075, 0.01], [0.075, 0.15], [0.069, 0.156], [0.064, 0.15], [0.064, 0.02], [0, 0.02]], mats.cream), mesh(new THREE.TorusGeometry(0.042, 0.011, 12, 32), mats.cream, [0.085, 0.08, 0]), mesh(new THREE.CircleGeometry(0.064, 32), mat("#2a1608", { roughness: 0.15 }), [0, 0.13, 0], [-Math.PI / 2, 0, 0])); mug.position.set(1.16, 0, 0.5); mug.rotation.y = 0.5; room.add(mug);
  const sheet = paint(512, 700, (c) => { c.fillStyle = "#efe4cd"; c.fillRect(0, 0, 512, 700); c.fillStyle = "#dccfae"; for (let i = 0; i < 9; i++) c.fillRect(0, i * 84, 512, 40); c.fillStyle = INK; c.font = "600 25px 'IBM Plex Mono'"; for (let i = 0; i < 24; i++) c.fillText(["GUIDANCE EQ 4", "  RATE = R", "  IF SMOOTH", "  VEL = D/T", "  STEER = 0", "  GO TO 210"][i % 6].slice(0, 16), 34, 50 + i * 27); });
  const paper = mesh(new THREE.PlaneGeometry(0.42, 0.57), new THREE.MeshStandardMaterial({ map: sheet.tex, roughness: 0.85 }), [-0.95, 0.004, 0.56], [-Math.PI / 2, 0, 0.35]); paper.castShadow = false; room.add(paper);
  // the missing symbol: a real bar that can fall off the screen
  const barM = new THREE.MeshStandardMaterial({ color: AMBER, emissive: AMBER, emissiveIntensity: 2.2, roughness: 0.35 }), bar = mesh(box(0.25, 0.036, 0.036, barM).geometry, barM); scene.add(bar);
  const SPOT = con.g.localToWorld(V(-0.03, 0.835, 0.315)); room.updateMatrixWorld(true); SPOT.copy(con.g.localToWorld(V(-0.03, 0.8, 0.315)));
  const DESK = V(-0.2, 0.018, 0.64);

  /* ---- outside ---- */
  const out = new THREE.Group(); out.position.copy(PAD); scene.add(out);
  const ground = mat("#141c2c", { roughness: 0.62 }), concrete = mat("#2b3448", { roughness: 0.75 });
  const land = mesh(new THREE.CircleGeometry(260, 96), ground, [0, -0.02, 0], [-Math.PI / 2, 0, 0]); land.castShadow = false; out.add(land);
  out.add(cyl(5.2, 5.6, 0.35, concrete, [0, 0.12, 0], [0, 0, 0], 64), cyl(1.7, 2.0, 0.55, mats.steel, [0, 0.5, 0], [0, 0, 0], 48), mesh(new THREE.RingGeometry(4.6, 4.8, 96), glow(AMBER, 0.55), [0, 0.302, 0], [-Math.PI / 2, 0, 0], false));
  for (let i = 0; i < 26; i++) { const a = rnd(i) * 6.28, r = 26 + rnd(i + 30) * 90, h = 0.6 + rnd(i + 60) * 2.2; out.add(box(1 + rnd(i + 5) * 4, h, 1.5, mats.dark, [Math.cos(a) * r, h / 2, Math.sin(a) * r - 40], 0.05)); if (i % 2) out.add(mesh(new THREE.SphereGeometry(0.13, 12, 8), glow(i % 4 === 1 ? AMBER : CREAM, 1.6), [Math.cos(a) * r, h + 0.3, Math.sin(a) * r - 40], [0, 0, 0], false)); }
  const gantry = buildGantry(); gantry.g.position.set(-2.95, 0.25, -0.2); out.add(gantry.g);
  const rocket = buildRocket(), ship = new THREE.Group(); ship.add(rocket.g); scene.add(ship); const flame = buildFlame(); flame.g.position.y = 0.05; ship.add(flame.g);
  const flood: { l: THREE.SpotLight; b: ReturnType<typeof buildBeam>; at: THREE.Vector3 }[] = [];
  for (const [x, z] of [[-7.5, 6], [7.5, 6.5]]) { const at = V(x, 0.7, z).add(PAD), l = new THREE.SpotLight("#ffe6bd", 300, 40, 0.42, 0.7, 1.6); l.position.copy(at); l.target.position.copy(PAD).add(V(0, 6, 0)); l.castShadow = x > 0; l.shadow.mapSize.set(1024, 1024); l.shadow.radius = 3; l.shadow.bias = -0.0006; scene.add(l, l.target);
    const b = buildBeam(17, 3.1, 0.22); b.o.position.copy(at); b.o.lookAt(l.target.position); scene.add(b.o); flood.push({ l, b, at }); out.add(box(0.9, 0.7, 0.5, mats.dark, [x, 0.5, z], 0.05), mesh(new THREE.CircleGeometry(0.28, 24), glow("#fff0d2", 5), [x * 0.965, 0.72, z - 0.26], [0.3, Math.PI, 0], false)); }
  // the launch clock by the pad
  const board = new THREE.Group(), face = paint(1024, 640, () => {}); board.add(box(3.4, 2.2, 0.3, mats.dark, [0, 2.0, 0], 0.09), mesh(new THREE.PlaneGeometry(3.1, 1.94), new THREE.MeshStandardMaterial({ color: "#05080f", emissive: "#fff", emissiveMap: face.tex, emissiveIntensity: 1.25, roughness: 0.4 }), [0, 2.0, 0.156], [0, 0, 0], false), box(0.14, 3.6, 0.14, mats.steel, [-1.2, -0.7, 0]), box(0.14, 3.6, 0.14, mats.steel, [1.2, -0.7, 0])); board.position.set(3.75, 1.9, 6.5); board.rotation.y = 0.05; board.scale.setScalar(0.86); out.add(board);
  const smokeM = mat("#fff1d8", { roughness: 1, specularIntensity: 0, emissive: "#a8712a", emissiveIntensity: 0.3 }), smoke = buildSmoke(420, smokeM), trail = buildSmoke(170, smokeM); scene.add(smoke.inst, trail.inst);
  const fire = new THREE.PointLight("#ff9a2a", 0, 0, 1.7); scene.add(fire);
  const venus = buildVenus(9); scene.add(venus.g);
  // high above: the curve of the Earth and the radio link
  const earth = mesh(new THREE.SphereGeometry(300, 160, 100), new THREE.ShaderMaterial({ fog: false, uniforms: { a: { value: new THREE.Color("#0a1222") }, b: { value: new THREE.Color("#ffa01c") } }, vertexShader: `varying vec3 n, v, p; void main(){ p = position; n = normalize(normalMatrix*normal); vec4 q = modelViewMatrix*vec4(position,1.); v = normalize(-q.xyz); gl_Position = projectionMatrix*q; }`,
    fragmentShader: `varying vec3 n, v, p; uniform vec3 a, b; float h(vec3 q){ q = fract(q*.3183+.1); q *= 17.; return fract(q.x*q.y*q.z*(q.x+q.y+q.z)); } float ns(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
      void main(){ float f = 1.-max(dot(n,v),0.); vec3 q = p*.03; float c = ns(q)*.55+ns(q*2.3)*.27+ns(q*5.1)*.13+ns(q*11.)*.05; float land = smoothstep(.5,.515,c), coast = smoothstep(.03,.0,abs(c-.505)); vec3 col = mix(a*.5, a*1.5, land) + a*coast*2.2; col += b*pow(f, 7.)*1.3 + b*pow(f, 2.6)*.1; gl_FragColor = vec4(col,1.); }` }), [HIGH.x + 30, HIGH.y - 322, HIGH.z - 60], [0.4, 0.9, 0], false); scene.add(earth);
  const waves: { m: THREE.Mesh; mat: THREE.ShaderMaterial }[] = []; const link = new THREE.Group(); scene.add(link);
  for (let i = 0; i < 7; i++) { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 1 }, gap: { value: 0 }, seed: { value: i * 3.7 }, c: { value: new THREE.Color(AMBER) } }, vertexShader: `varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec2 v; uniform float k, gap, seed; uniform vec3 c; float h(float x){ return fract(sin(x*91.7+seed)*4375.5); } void main(){ float cut = step(gap, h(floor(v.x*46.))); gl_FragColor = vec4(c*k*cut, 1.); }` }); const o = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 10, 160, 1.5), m); waves.push({ m: o, mat: m }); link.add(o); }

  /* ---- light ---- */
  const env = new THREE.Scene(); env.background = new THREE.Color("#05080f"); for (const [x, y, z, sx, sy, k, c] of [[-4, 4, 4, 3, 2, 9, "#fff0d8"], [5, 2, 1, 1, 4, 3, "#ffd9a0"], [0, 6, -2, 6, 1, 2, "#8fa6d8"], [2, 3, 6, 2, 1, 4, "#fff0d8"]] as [number, number, number, number, number, number, string][]) { const o = mesh(new THREE.PlaneGeometry(sx, sy), glow(c, k), [x, y, z]); o.lookAt(0, 0, 0); (o.material as THREE.Material).side = THREE.DoubleSide; env.add(o); }
  const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(env, 0.02).texture; pm.dispose(); scene.environmentIntensity = 0.22;
  const key = new THREE.SpotLight("#ffedd0", 60, 0, 0.62, 0.85, 1.7); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.01; key.shadow.camera.near = 1; key.shadow.camera.far = 14; scene.add(key, key.target);
  const rim = new THREE.SpotLight("#a9bfff", 26, 0, 0.7, 0.9, 1.6); rim.position.set(1.5, 3.4, -2.2); rim.target.position.set(0, 0.3, 0.1); scene.add(rim, rim.target);
  const crt = new THREE.PointLight(AMBER, 0.6, 5, 1.8); scene.add(crt);
  const dome = new THREE.DirectionalLight("#7e95c9", 1); dome.castShadow = true; dome.shadow.mapSize.set(1024, 1024); dome.shadow.bias = -0.0008; dome.shadow.normalBias = 0.02; dome.shadow.radius = 4; scene.add(dome, dome.target);
  let stage = { c: V(0, 0.5, 0), r: 2.6, dome: 0.9 }; const KEY = V(-2.0, 3.4, 3.0);

  /* ---- the story, in seconds ---- */
  const drop = w(0, "symbol") + 0.12, pull = w(0, "helped") - 0.12, l1 = L(1).start - 0.1, burn = w(1, "Mariner") - 0.18, go = w(1, "lifts") - 0.02, sun = w(1, "for") - 0.06, l2 = L(2).start - 0.12, lose = w(2, "loses"), hush = w(2, "signal") - 0.1, l3 = L(3).start - 0.1, comp = w(3, "computer") - 0.1;
  const SKIP = 30;                                       // the cut to the climb jumps ahead a little
  const rise = (t: number) => { const u = Math.max(0, t - go); return 2.9 * u * u + 1.4 * u ** 3; };

  const showR = (c: CanvasRenderingContext2D, t: number, open: boolean, k = 1) => {     // the letter from the equation, with or without its bar
    const small = (s: string, x: number, y: number, a = 0.5, px = 30) => { c.globalAlpha = a * k; c.fillStyle = "#FFB43C"; c.font = `600 ${px}px 'IBM Plex Mono'`; c.textAlign = "left"; c.fillText(s, x, y); }; small("GUIDANCE  EQ. 4", 84, 98, 0.6); small("VELOCITY, SMOOTHED", 84, 668, 0.45); small("n", 640, 540, 1, 130);
    c.globalAlpha = k; c.fillStyle = "#FFC04A"; c.font = "700 440px 'IBM Plex Mono'"; c.textAlign = "center"; c.fillText("R", 478, 560); c.beginPath(); c.arc(478, 226, 22, 0, 7); c.fill();
    if (open) { c.globalAlpha = (0.5 + 0.35 * Math.sin((t - drop) * 9)) * Math.min(1, k * 2); c.setLineDash([16, 14]); c.lineWidth = 6; c.strokeStyle = "#FFB43C"; c.strokeRect(340, 142, 276, 42); c.setLineDash([]); }
  };
  const draw = (c: CanvasRenderingContext2D, t: number) => {     // what the console shows
    c.fillStyle = "#0a0a0c"; c.fillRect(0, 0, 1024, 740); const g = c.createRadialGradient(512, 370, 60, 512, 370, 620); g.addColorStop(0, "rgba(255,150,20,.13)"); g.addColorStop(1, "rgba(255,150,20,0)"); c.fillStyle = g; c.fillRect(0, 0, 1024, 740); c.textBaseline = "alphabetic"; c.textAlign = "left";
    const small = (s: string, x: number, y: number, a = 0.5, px = 30) => { c.globalAlpha = a; c.fillStyle = "#FFB43C"; c.font = `600 ${px}px 'IBM Plex Mono'`; c.fillText(s, x, y); };
    if (t < hush) showR(c, t, t > drop + 0.05);
    else if (t >= second.from) second.draw(c, t);
    else if (t < comp) { const n = clamp((t - hush) / 0.25); for (let i = 0; i < 900; i++) { const f = Math.floor(t * 24); c.globalAlpha = 0.55 * rnd(i + f * 91) * (1.1 - 0.75 * n); c.fillStyle = "#FFB43C"; c.fillRect(rnd(i * 3 + f) * 1024, Math.floor(rnd(i * 7 + f * 3) * 74) * 10, 10 + rnd(i + f) * 60, 5); }
      c.globalAlpha = Math.floor((t - hush) * 3.2) % 2 ? 0.25 : 1; c.fillStyle = "#FFC04A"; c.textAlign = "center"; c.font = "700 128px 'IBM Plex Mono'"; c.fillText("NO", 512, 340); c.fillText("SIGNAL", 512, 480); }
    else { small("ONBOARD COMPUTER", 84, 98, 0.7); const s = "IN CONTROL".slice(0, Math.floor((t - comp) * 16)); c.globalAlpha = 1; c.fillStyle = "#FFC04A"; c.font = "700 122px 'IBM Plex Mono'"; c.fillText(s, 84, 330); if (Math.floor(t * 3) % 2) c.fillRect(92 + s.length * 73, 240, 60, 96); c.strokeStyle = "#FFB43C"; c.lineWidth = 9; c.beginPath(); for (let x = 0; x <= 850; x += 6) { const u = x / 850; if (u > (t - comp) * 0.8) break; c.lineTo(84 + x, 590 - 90 * Math.sin(u * 1.5) + 6 * Math.sin(u * 40 + t * 9) * u); } c.stroke(); }
    c.globalAlpha = 0.16; c.fillStyle = "#000"; for (let y = 0; y < 740; y += 6) c.fillRect(0, y, 1024, 3); c.globalAlpha = 1;
  };

  const firstMood = mood({ yaw: -0.75, gx: -0.75, gy: 0.25, lid: 0.12, browTilt: 0.05 }); let flash = 1;
  const second = buildSecond({ T, scene, camera, room, out, con, echo, bar, barM, SPOT, DESK, ship, rocket, flame, smoke, trail, earth, sky, venus, fire, key, rim, crt, dome, flood, gantry, board, link, mug, PAD, HIGH, firstMood, showR, first: () => scenes[0].cam(0), flash: (k) => { flash = k; }, stage: (c, r, d) => { stage = { c, r, dome: d }; },
    crew: (t) => { tape.spin(t); tape2.spin(t + 3); }, lit: (t, k) => { con.lit(t, k); drawerLights.forEach((q, i) => q.color.set(AMBER).multiplyScalar(k * (rnd(Math.floor(t * 2.6 + i * 0.43) * 11 + i * 5) > 0.62 ? 1.1 : 0.05))); } });
  const scenes: Scene[] = [
    // 1. the bar over the letter drops; we pull back to who saw it, and what it will cost
    { from: 0, inside: true, cam: (t) => { const p = ramp(t, pull - 0.25, pull + 1.5, inOut), q = ramp(t, 0, pull, smooth), f = ramp(t, drop + 0.2, drop + 0.75);
      const a = V(mix(-0.03, -0.05, q), mix(0.8, 0.86, f), mix(3.05, 2.8, q)), b = V(0.06, 0.62, 5.7 - 0.25 * ramp(t, pull + 1.2, pull + 4));
      return { at: a.lerp(b, p), to: V(mix(-0.13, 0.02, p), mix(mix(0.5, 0.36, f), 0.46, p), 0), fov: mix(37, 40, p), focus: mix(mix(2.75, 2.3, f), 5.5, p), aperture: mix(0.018, 0.012, p) }; } },
    // 2. the pad at night
    { from: l1, inside: false, cam: (t) => { const p = ramp(t, l1, l1 + 0.75, outE) * 0.35 + ramp(t, l1, burn + 0.3, (x) => x) * 0.65; return { at: V(mix(8.4, 3.6, p), mix(0.7, 3.0, p), mix(21.5, 23, p)).add(PAD), to: V(mix(4.0, 1.6, p), mix(3.3, 4.4, p), 0).add(PAD), fov: 38, focus: mix(14, 20, p), aperture: 0.04, roll: mix(-0.05, 0.015, p) }; } },
    { from: burn, inside: false, cam: (t) => { const y = rise(t), k = ramp(t, burn, go + 0.3); return { at: V(4.2, 0.9, 15.5 - 0.8 * k).add(PAD), to: V(-0.2, mix(2.4, 3.0, k) + Math.min(y * 0.86, 26), 0).add(PAD), fov: 46, focus: 15.5 + y * 0.6, aperture: 0.03, shake: 0.05 * ramp(t, burn + 0.1, go) }; } },
    { from: sun, inside: false, cam: (t) => { const y = rise(t) + SKIP, u = t - sun; return { at: V(-6.8 + u * 2.4, y - 2.6 - u * 1.5, 13.8 - u * 0.5).add(PAD), to: V(1.5 - u * 0.5, y + 4.5 + u * 0.8, -2.0).add(PAD), fov: 50, focus: 15.5, aperture: 0.03, shake: 0.05, roll: -0.1 + u * 0.05 }; } },
    // 3. the link breaks
    { from: l2, inside: false, cam: (t) => { const u = t - l2, p = ramp(t, lose - 0.2, hush + 0.2); return { at: V(9.6 - u * 0.8, 4.0 - u * 0.3, 27 - u * 0.9 - p * 1.5).add(HIGH), to: V(1.7, -2.4, 0).add(HIGH), fov: 41, focus: 24, aperture: 0.03, roll: 0.03 * u }; } },
    { from: hush, inside: true, cam: (t) => { const p = ramp(t, hush, hush + 0.9, outE); return { at: V(mix(0.32, 0.42, p), 0.82, mix(2.75, 2.35, p)), to: V(mix(0.36, 0.44, p), 0.56, 0.1), fov: 35, focus: mix(2.45, 2.0, p), aperture: 0.02, roll: 0.04 * p }; } },
    // 4. "that's okay"
    { from: l3, inside: true, cam: (t) => { const p = ramp(t, comp - 0.35, comp + 0.6, inOut), u = t - l3; return { at: V(mix(0.95, 0.12, p) - u * 0.02, mix(0.7, 0.75, p), mix(3.1, 5.0, p) - u * 0.06), to: V(mix(0.5, -0.03, p), mix(0.42, 0.38, p), 0), fov: 36, focus: mix(3.0, 4.85, p) - u * 0.05, aperture: 0.02 }; } },
    ...second.scenes,
  ];
  const dim = V(0, 0, 0);
  const pose = (t: number): Shot => {
    let i = 0; while (i + 1 < scenes.length && t >= scenes[i + 1].from) i++; const S = scenes[i], c = S.cam(t);
    const wander = i >= 7 ? (t - second.end) * ramp(second.end - t, 0, 1) : t;     // the last frame stands exactly where the first one does
    const s = c.shake ?? 0; camera.position.copy(c.at).add(dim.set(drift(t * 13, 1) * s + drift(wander * 0.7, 4) * 0.012, drift(t * 14, 2) * s + drift(wander * 0.6, 5) * 0.012, 0));
    camera.up.set(Math.sin(c.roll ?? 0), Math.cos(c.roll ?? 0), 0); camera.lookAt(c.to); camera.fov = c.fov; camera.near = S.inside ? 0.05 : 0.3; camera.far = 2000; camera.updateMatrixWorld(true);
    flash = 1; second.reset(); if (S.name) { second.play(S.name, t); return { focus: c.focus ?? 5, aperture: c.aperture ?? 0 }; }
    /* rocket, fire and smoke */
    const y = rise(t) + (i === 3 ? SKIP : 0), on = ramp(t, burn, burn + 0.18) * (0.75 + 0.25 * ramp(t, go - 0.1, go + 0.3)), high = i === 4;
    ship.visible = i < 5; ship.position.copy(high ? V(-0.4 + (t - l2) * 0.5, -5.6 + (t - l2) * 1.1, 0).add(HIGH) : V(drift(t * 9, 8) * 0.012 * on, 0.42 + y, 0).add(PAD)); ship.rotation.set(0, high ? 0.5 : 0, high ? -0.62 + ramp(t, lose, hush + 0.6) * drift(t * 3, 3) * 0.05 : 0);
    flame.set(t, high ? 0.62 + 0.05 * Math.sin(t * 50) : i < 4 ? on * (0.94 + 0.06 * Math.sin(t * 71)) : 0, high ? 0.75 : mix(0.5, 1.1, ramp(t, burn, go + 0.6)));
    const dead = ramp(t, lose, lose + 0.12); rocket.beacon.color.set(AMBER).multiplyScalar(high ? mix(5 + 3 * Math.sin(t * 22), 0.02, dead) : 2 + 1.5 * Math.sin(t * 6));
    fire.position.copy(ship.position).add(high ? V(-3.2, -3, 1.5) : V(0.2, -1.2, 1.6)); fire.intensity = i < 4 ? on * (i === 3 ? 60 : 170) * (1 + 0.17 * Math.sin(t * 47) + 0.11 * Math.sin(t * 83)) : high ? 90 : 0;
    board.visible = i < 2; smoke.inst.visible = i === 1 || i === 2 || i === 3; trail.inst.visible = i === 2 || i === 3;
    if (i === 3) smoke.set((n) => { const k = Math.floor(n / 14), c = n % 14, u = t - sun, y0 = SKIP + 13 + k * 5.2 - u * 15; if (k > 9) return { x: 0, y: -50, z: 0, s: 0 }; const cx = -1.5 + rnd(k) * 2.5, cz = -8 - rnd(k + 9) * 9; return { x: PAD.x + cx + (c / 13 - 0.5) * 8 + rnd(n) * 0.6, y: PAD.y + y0 + (rnd(n + 40) - 0.35) * 0.8, z: PAD.z + cz + (rnd(n + 90) - 0.5) * 3, s: (0.8 + rnd(n + 13) * 0.7) * (1.1 - 1.9 * Math.abs(c / 13 - 0.5)) }; });
    else if (smoke.inst.visible) smoke.set((n) => { const born = burn + 0.06 + (n / 420) * 2.2, a = t - born; if (a <= 0) return { x: 0, y: -50, z: 0, s: 0 }; const th = rnd(n) * 6.283, reach = (2.2 + rnd(n + 300) * 9.5) * (1 - Math.exp(-a * 1.7)), side = Math.cos(th) * 1.25; return { x: PAD.x + side * (1.1 + reach), y: PAD.y + 0.25 + (0.3 + rnd(n + 80) * 1.1) * a * 0.9, z: PAD.z + Math.sin(th) * (1.0 + reach * 0.62) - reach * 0.22, s: (0.22 + rnd(n + 50) ** 2 * 0.75) * (0.5 + 1.3 * (1 - Math.exp(-a * 1.5))) }; });
    if (i === 3) trail.set((n) => { const h = (Math.floor((y - 6) / 0.24) - n) * 0.24, a = (y - 5 - h) / 7, j = Math.round(h / 0.24), r = 0.35 + a * 0.9; return { x: PAD.x + (rnd(j) - 0.5) * r * 1.7, y: PAD.y + h, z: PAD.z + (rnd(j + 77) - 0.5) * r * 1.7, s: (0.25 + rnd(j + 31) * 0.4) * (0.35 + 1.5 * (1 - Math.exp(-a * 1.8))) }; });
    else if (trail.inst.visible) trail.set((n) => { const born = go + 0.12 + n * 0.022, a = t - born; if (a <= 0) return { x: 0, y: -50, z: 0, s: 0 }; const y0 = rise(born) - 5.2 - rnd(n) * 1.2; return { x: PAD.x + (rnd(n + 9) - 0.5) * (0.7 + a * 1.4), y: PAD.y + y0 - a * 1.5, z: PAD.z + (rnd(n + 19) - 0.5) * (0.7 + a * 1.4), s: y0 < -1 ? 0 : 0.22 + 0.75 * (1 - Math.exp(-a * 2.2)) }; });
    gantry.arms.forEach((a, k) => { a.rotation.y = 1.25 * ramp(t, burn + 0.05 + k * 0.07, go + 0.25 + k * 0.07, inOut); }); gantry.tip.color.set(AMBER).multiplyScalar(1 + 1.6 * Math.max(0, Math.sin(t * 3.4)));
    /* sky */
    const F = i < 4 ? (i === 0 ? 0 : i === 3 ? 0.2 : 0.95 * on) : high ? 0 : 0.0; sky.u.fire.value = i === 3 ? 0.7 * on : F; sky.u.base.value = i === 3 ? 0.0 : 0.25; sky.u.dir.value.set(0, i === 3 ? -0.9 : 0.12, -1); sky.u.stars.value = high || i === 3 ? 1 : 0.8; sky.u.low.value.set(high ? "#0c1426" : "#1d2a44");
    const vHigh = i === 3; venus.g.position.copy(vHigh ? camera.localToWorld(V(21 - (t - sun) * 1.5, 41, -150)) : V(-46, 92, -190).add(PAD)); venus.g.scale.setScalar(vHigh ? 1.5 : 0.3); venus.g.visible = !high; venus.g.lookAt(camera.position); venus.ball.rotation.y = t * 0.1;
    /* radio link */
    link.visible = high; earth.visible = high; if (high) { link.position.copy(rocket.g.localToWorld(V(0, 8.75, 0.43))); link.rotation.set(0, 0.1, -1.4 - 0.75); waves.forEach((q, k) => { const u = ((t * 0.75 + k / 7) % 1), r = 1.2 + u * 13; q.m.scale.setScalar(r); q.m.rotation.z = 0; q.mat.uniforms.gap.value = dead * (0.45 + 0.75 * ramp(t, lose, hush)); q.mat.uniforms.k.value = 2.6 * (1 - u) ** 1.2 * Math.min(1, u * 8) * (1 - 0.6 * dead) * (dead > 0 && rnd(Math.floor(t * 28) + k) > 0.5 ? 0.25 : 1); }); }
    /* the bar */
    { const u = t - drop; bar.visible = i === 0 || i >= 5; const tremble = ramp(t, w(0, "missing"), drop, (p) => p) * 0.006; if (u < 0) { bar.position.copy(SPOT).add(V(drift(t * 40, 1) * tremble, drift(t * 37, 2) * tremble, 0)); bar.rotation.set(0, 0.2, drift(t * 30, 3) * tremble * 9 - 0.24 * ramp(u, -0.16, 0, inE)); }
      else { const fall = 0.4, H0 = SPOT.y - DESK.y, b1 = 0.24, b2 = 0.13; const h = u < fall ? H0 * (1 - (u / fall) ** 2) : u < fall + b1 ? 0.62 * (1 - (((u - fall) / b1) * 2 - 1) ** 2) * 0.16 : u < fall + b1 + b2 ? 0.035 * (1 - (((u - fall - b1) / b2) * 2 - 1) ** 2) : 0; const p = clamp(u / 0.95), s = outE(p); bar.position.set(mix(SPOT.x, DESK.x, s), DESK.y + h, mix(SPOT.z, DESK.z, s)); const spin = 1 - ramp(u, 0, fall + b1 + b2, (x) => 1 - (1 - x) ** 2); bar.rotation.set(spin * 5.2, 0.2 + 0.55 * s, -0.24 * Math.min(1, spin * 1.6) + spin * (1 - spin) * 2.4); }
      barM.emissiveIntensity = u < 0 ? 2.3 - 1.4 * (rnd(Math.floor(t * 26)) > 0.6 ? ramp(t, w(0, "missing"), drop) : 0) : mix(3, 1.0, ramp(u, 0, 1.6)); }
    /* Echo */
    const m = poses<Mood>(t, [
      [0, firstMood],
      [w(0, "missing"), mood({ yaw: -0.8, gx: -0.8, gy: 0.2, lid: 0.02, brow: 0.7, pupil: 0.85, hop: 0.01 }), 0.2],
      [drop + 0.15, mood({ yaw: -0.55, pitch: 0.25, gx: -0.7, gy: -0.85, lid: 0.0, brow: 1.1, pupil: 0.6, mouth: 0.5, smile: -0.4, lx: -0.36, ly: 0.36, lz: 0.2 }), 0.25],
      [w(0, "destroy") - 0.15, mood({ yaw: -0.2, pitch: 0.12, gx: -0.4, gy: -0.6, lid: 0.0, brow: 1.2, browTilt: -0.12, pupil: 0.55, mouth: 0.7, smile: -0.8, lx: -0.38, ly: 0.5, lz: 0.24, rx: 0.38, ry: 0.5, rz: 0.24, squash: 0.03 }), 0.3],
      [w(0, "rocket"), mood({ yaw: 0.05, gx: 0.05, gy: 0.05, lid: 0.0, brow: 1.2, browTilt: -0.16, pupil: 0.5, mouth: 0.6, smile: -0.9, lx: -0.36, ly: 0.56, lz: 0.26, rx: 0.36, ry: 0.56, rz: 0.26, squash: 0.02 }), 0.25],
      [hush - 0.4, mood({ yaw: -0.5, gx: -0.6, gy: 0.05, lid: 0.12, brow: 0.3, smile: 0.4 }), 0.01],
      [hush + 0.1, mood({ yaw: -0.45, pitch: -0.08, gx: -0.7, gy: 0.0, lid: 0.0, brow: 1.3, browTilt: -0.2, pupil: 0.48, mouth: 0.55, smile: -0.8, hop: 0.02, squash: 0.05, lx: -0.3, ly: 0.42, lz: 0.28, rx: 0.32, ry: 0.4, rz: 0.26 }), 0.14],
      [hush + 0.6, mood({ yaw: -0.1, pitch: 0.02, gx: 0.0, gy: 0.05, lid: 0.0, brow: 1.1, browTilt: -0.26, pupil: 0.45, mouth: 0.35, smile: -1, squash: 0.01, lx: -0.24, ly: 0.36, lz: 0.32, rx: 0.24, ry: 0.36, rz: 0.32 }), 0.28],
      [l3 + 0.02, mood({ yaw: 0.12, gx: 0.1, gy: 0.05, lid: 0.3, under: 0.45, brow: 0.35, browTilt: -0.2, pupil: 0.72, mouth: 0.05, smile: 1.0, lx: -0.36, ly: 0.33, lz: 0.26, rx: 0.4, ry: 0.36, rz: 0.24, squash: -0.02 }), 0.22],
      [w(3, "okay") + 0.35, mood({ yaw: 0.05, gx: -0.85, gy: 0.0, lid: 0.22, under: 0.35, brow: 0.3, browTilt: -0.26, pupil: 0.62, smile: 0.7, lx: -0.33, ly: 0.28, lz: 0.26, rx: 0.36, ry: 0.28, rz: 0.24 }), 0.1],
      [comp, mood({ yaw: -0.45, roll: 0.1, gx: -0.5, gy: 0.05, lid: 0.25, under: 0.3, brow: 0.2, browTilt: -0.18, pupil: 0.8, smile: 0.9, lx: -0.44, ly: 0.52, lz: 0.2, rx: 0.32, ry: 0.22, rz: 0.2, lean: 0.12 }), 0.3],
      [w(3, "cope") + 0.1, mood({ yaw: 0.0, roll: 0.05, gx: 0.05, gy: 0.05, lid: 0.12, under: 0.2, brow: 0.6, browTilt: -0.28, pupil: 0.6, smile: 0.55, mouth: 0.05, lx: -0.44, ly: 0.5, lz: 0.2, rx: 0.3, ry: 0.24, rz: 0.24 }), 0.25],
    ]);
    const fear = keys(t, [[0, 0], [w(0, "destroy"), 0.6, 0.4], [hush - 0.4, 0, 0.01], [hush + 0.1, 1, 0.1], [l3, 0.25, 0.3]]); m.yaw += drift(t * 19, 6) * 0.012 * fear; m.lx += drift(t * 21, 7) * 0.008 * fear; m.rx += drift(t * 23, 8) * 0.008 * fear;
    if (t > comp + 0.25 && t < comp + 1.3) { const p = Math.abs(Math.sin((t - comp - 0.25) * 9)); m.ly += 0.05 * p; }   // pats the machine
    echo.set(m, t, i < 5 ? 1 : rnd(Math.floor(t * 17)) > 0.75 && t < l3 ? 0.5 : 0.02);
    con.lit(t, i === 5 ? 0.4 : 1); tape.spin(t); tape2.spin(t + 3); drawerLights.forEach((q, k) => q.color.set(AMBER).multiplyScalar(rnd(Math.floor(t * 2.6 + k * 0.43) * 11 + k * 5) > 0.62 ? 1.1 : 0.05));
    /* light for this shot */
    room.visible = S.inside; out.visible = !high; key.visible = rim.visible = crt.visible = S.inside; for (const f of flood) { f.l.visible = i < 3; f.b.o.visible = i < 4; f.l.intensity = 300 * (1 - 0.6 * on); f.b.m.uniforms.k.value = 0.2 * (1 - 0.8 * on); }
    crt.position.set(-0.3, 0.6, 0.75); echo.root.position.x = mix(0.4, 0.56, i === 0 ? ramp(t, drop + 0.3, pull + 0.9) : 1); crt.intensity = (i === 5 ? 1.3 + 0.8 * rnd(Math.floor(t * 24)) : 1.1) * (i === 0 ? 1.0 : 1); key.intensity = i === 5 ? 34 : i === 0 ? mix(34, 62, ramp(t, pull, pull + 1)) : 58; rim.intensity = 30; fire.visible = fire.intensity > 0.5;
    stage = S.inside ? { c: V(0, 0.4, 0), r: 2.4, dome: 0.55 } : high ? { c: ship.position, r: 12, dome: 1.6 } : { c: V(0, 4 + Math.min(y, 30), 1).add(PAD), r: 13, dome: i === 1 ? 0.5 : mix(0.7, 1.7, on) };
    dome.color.set("#7e95c9").lerp(new THREE.Color("#ffcb86"), i < 4 ? on * 0.85 : 0);
    scene.fog = high ? null : scene.fog ?? new THREE.FogExp2("#0c1424", 0.0065); (scene.fog as THREE.FogExp2 | null)?.color.set("#0c1424").lerp(new THREE.Color("#c06a10"), F * 0.55);
    return { focus: c.focus ?? 5, aperture: c.aperture ?? 0 };
  };
  const lamps = (u: number, v: number, n: number, of: number) => {     // every lamp has a size, and the sky is one big lamp
    const a = u * 6.283, r = Math.sqrt(v) * 0.42; key.position.copy(KEY).add(V(Math.cos(a) * r, Math.sin(a) * r * 0.7, Math.sin(a) * r * 0.7)); key.target.position.set(0, 0.25, 0);
    const z = Math.sqrt(1 - (n + 0.5) / of) * 0.92 + 0.08, q = Math.sqrt(1 - z * z), b = n * 2.399963; dome.position.copy(stage.c).add(V(Math.cos(b) * q, z, Math.sin(b) * q).multiplyScalar(stage.r * 3)); dome.target.position.copy(stage.c); dome.intensity = stage.dome * 2;
    const cam = dome.shadow.camera; if (cam.right !== stage.r) { cam.left = cam.bottom = -stage.r; cam.right = cam.top = stage.r; cam.near = 0.1; cam.far = stage.r * 6; cam.updateProjectionMatrix(); }
    second.jitter(a, Math.sqrt(v)); flood.forEach((f, k) => f.l.position.copy(f.at).add(V(Math.cos(a + k) * r, 0, Math.sin(a + k) * r)));
  };
  let drawn = -1, limit = Infinity; const cc = (f: (c: CanvasRenderingContext2D) => void) => f;
  const paintAll = (t: number) => { if (t === drawn) return; drawn = t; con.screen.redraw(cc((c) => draw(c, t)));
    if (t >= l1 - 0.1 && t < sun) face.redraw((c) => { c.fillStyle = "#07090f"; c.fillRect(0, 0, 1024, 640); c.fillStyle = "#F2E8D5"; c.textAlign = "center"; c.font = "800 176px Archivo"; c.fillText("JULY 1962", 512, 236); c.fillStyle = "#FFB43C"; c.font = "700 250px 'IBM Plex Mono'"; const left = Math.max(0, Math.ceil(((go - t) / Math.max(0.1, go - l1)) * 5)); c.fillText(`T-0:0${left}`, 512, 530); }); };
  const look = (): Look => ({ bloom: 0.26, exposure: flash, grain: 0.022, vignette: 0.42 });
  return { scene, camera, begin: (t) => { paintAll(t); limit = scenes.find((s) => s.from > t)?.from ?? Infinity; }, pose: (t) => pose(Math.min(t, limit - 1e-4)), lamps, look, end: second.end } as Rig & { end: number };
};
/** Everything on the set, handed to the second half of the story. */
export type World = {
  T: Timing; scene: THREE.Scene; camera: THREE.PerspectiveCamera; room: THREE.Group; out: THREE.Group; con: ReturnType<typeof buildConsole>; echo: ReturnType<typeof buildEcho>; bar: THREE.Mesh; barM: THREE.MeshStandardMaterial; SPOT: THREE.Vector3; DESK: THREE.Vector3; PAD: THREE.Vector3; HIGH: THREE.Vector3;
  ship: THREE.Group; rocket: ReturnType<typeof buildRocket>; flame: ReturnType<typeof buildFlame>; smoke: ReturnType<typeof buildSmoke>; trail: ReturnType<typeof buildSmoke>; earth: THREE.Mesh; sky: ReturnType<typeof buildSky>; venus: ReturnType<typeof buildVenus>; gantry: ReturnType<typeof buildGantry>; board: THREE.Group; mug: THREE.Group; link: THREE.Group;
  fire: THREE.PointLight; key: THREE.SpotLight; rim: THREE.SpotLight; crt: THREE.PointLight; dome: THREE.DirectionalLight; flood: { l: THREE.SpotLight; b: ReturnType<typeof buildBeam> }[]; firstMood: Mood; first: () => Cam;
  showR: (c: CanvasRenderingContext2D, t: number, open: boolean, k?: number) => void; flash: (k: number) => void; stage: (c: THREE.Vector3, r: number, dome: number) => void; crew: (t: number) => void; lit: (t: number, k: number) => void;
};
