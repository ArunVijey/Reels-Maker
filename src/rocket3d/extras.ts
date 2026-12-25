import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { rnd } from "./ease";
import { AMBER, CREAM, INK, box, cyl, glow, group, lathe, mat, mats, mesh, paint } from "./props";

/** The letter from the equation, as tall as a house: many thin slices of the same typeface the screen uses. */
export const buildLetter = () => {
  const g = new THREE.Group(), W = 512, H = 640, U = 3.2 / 307;       // capital height is 3.2 units
  const tex = paint(W, H, (c) => { c.fillStyle = "#fff"; c.font = "700 440px 'IBM Plex Mono'"; c.textAlign = "center"; c.fillText("R", 256, 560); c.beginPath(); c.arc(256, 226, 22, 0, 7); c.fill(); }).tex;
  const slice = (z: number) => { const p = new THREE.PlaneGeometry(W * U, H * U); p.translate(0, (560 - H / 2) * U, z); return p; }, N = 30, D = 0.75;
  const side = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, color: "#c9760c", roughness: 0.45, emissive: "#8a4300", emissiveIntensity: 0.35, side: THREE.DoubleSide });
  const front = new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, color: new THREE.Color("#ffb02a").multiplyScalar(1.15) });
  const body = mesh(mergeGeometries(Array.from({ length: N }, (_, i) => slice(-D + (D * i) / N)))!, side), face = mesh(slice(0.004), front, [0, 0, 0], [0, 0, 0], false); g.add(body, face);
  const w = 276 * U, h = 42 * U, y = (560 - 163) * U, barM = new THREE.MeshStandardMaterial({ color: AMBER, emissive: AMBER, emissiveIntensity: 2.4, transparent: true, roughness: 0.4 }), bar = mesh(box(w, h, 0.4, barM, [0, 0, 0], 0.05).geometry, barM, [0, y, -0.3]); g.add(bar);
  const slotM = glow(AMBER, 1.6), slot = new THREE.Group(); slot.position.set(0, y, -0.1); g.add(slot);
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) slot.add(box(w / 9 * 0.55, 0.035, 0.035, slotM, [(-0.5 + (i + 0.5) / 9) * w, s * h / 2, 0], 0.01)); for (const s of [-1, 1]) slot.add(box(0.035, h * 0.45, 0.035, slotM, [s * w / 2, 0, 0], 0.01));
  return { g, bar, barM, slot, slotM, front, y };
};
/** Lines of the program hanging in the dark. */
export const buildCode = () => {
  const g = new THREE.Group(), text = ["VEL = R / T", "IF (SMOOTH) GO TO 210", "STEER = K * ERR", "RATE = R(N) - R(N-1)", "CALL GUIDE", "ERR = VEL - PLAN"];
  const m = text.map((s) => new THREE.MeshBasicMaterial({ map: paint(1024, 80, (c) => { c.fillStyle = "#FFB43C"; c.font = "600 62px 'IBM Plex Mono'"; c.fillText(s, 6, 60); }).tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 }));
  for (let i = 0; i < 90; i++) { const s = i % 2 ? 1 : -1, z = -16 + rnd(i) * 44, near = z > -4 ? 3.0 : 1.2, k = 0.7 + rnd(i + 7) * 0.7, o = mesh(new THREE.PlaneGeometry(5.2 * k, 0.406 * k), m[i % 6], [s * (near + 2.6 * k + rnd(i + 50) * 3.5), 0.4 + rnd(i + 90) * 8.6, z], [0, -s * 0.28, 0], false); g.add(o); }
  return g;
};
/** A warning sign that is only light. */
export const buildSign = () => {
  const m = glow(AMBER, 1.7), g = new THREE.Group(), r = 1, tri = (k: number) => [0, 1, 2].map((i) => new THREE.Vector2(Math.sin((i * 2 * Math.PI) / 3) * r * k, Math.cos((i * 2 * Math.PI) / 3) * r * k)), s = new THREE.Shape(tri(1)); s.holes.push(new THREE.Path(tri(0.74)));
  g.add(mesh(new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.03, bevelSegments: 3 }), m, [0, 0, -0.04], [0, 0, 0], false), box(0.12, 0.4, 0.1, m, [0, 0.13, 0], 0.04), mesh(new THREE.SphereGeometry(0.075, 20, 14), m, [0, -0.21, 0], [0, 0, 0], false));
  return { g, m };
};
/** The button nobody wants to press. The only red thing in the film. */
export const buildButton = () => {
  const g = new THREE.Group(), red = mat("#ff2414", { roughness: 0.28, clearcoat: 0.8, emissive: "#ff1c08", emissiveIntensity: 0.9 });
  const cap = lathe([[0, -0.03], [0.07, -0.03], [0.07, 0.0], [0.068, 0.028], [0.056, 0.042], [0.03, 0.049], [0, 0.05]], red, 64), top = group(cap); top.position.y = 0.105;
  const label = paint(512, 110, (c) => { c.fillStyle = CREAM; c.fillRect(0, 0, 512, 110); c.fillStyle = INK; c.font = "800 84px Archivo"; c.textAlign = "center"; c.fillText("DESTRUCT", 256, 86); });
  const cover = mesh(new THREE.BoxGeometry(0.2, 0.012, 0.2), mat("#cfd8ea", { transparent: true, opacity: 0.22, roughness: 0.1, clearcoat: 1 }), [0, 0.19, -0.135], [-1.25, 0, 0], false);
  g.add(box(0.27, 0.085, 0.27, mats.steel, [0, 0.043, 0], 0.022), cyl(0.09, 0.096, 0.022, mats.cream, [0, 0.093, 0], [0, 0, 0], 64), top, mesh(new THREE.PlaneGeometry(0.2, 0.043), new THREE.MeshStandardMaterial({ map: label.tex, roughness: 0.6 }), [0, 0.043, 0.1362], [0, 0, 0], false), cover);
  return { g, top, red };
};
/** Mariner 2, simplified: six-sided body, open tower, two solar wings, one dish. */
export const buildProbe = () => {
  const g = new THREE.Group(), gold = mat("#e7a63a", { roughness: 0.32, metalness: 0.6, clearcoat: 0.4 }), pale = mats.cream;
  g.add(cyl(0.52, 0.52, 0.36, gold, [0, 0, 0], [0, 0, 0], 6), cyl(0.56, 0.56, 0.05, pale, [0, 0.2, 0], [0, 0, 0], 6), cyl(0.56, 0.56, 0.05, pale, [0, -0.2, 0], [0, 0, 0], 6));
  for (let i = 0; i < 6; i++) { const a = ((i + 0.5) / 6) * Math.PI * 2; g.add(box(0.28, 0.22, 0.03, i % 2 ? mats.ink : pale, [Math.sin(a) * 0.462, 0, Math.cos(a) * 0.462], 0.012, [0, a, 0])); }
  const rod = (a: THREE.Vector3, b: THREE.Vector3, r: number) => { const o = cyl(r, r, a.distanceTo(b), pale, [0, 0, 0], [0, 0, 0], 10); o.position.copy(a).lerp(b, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); g.add(o); };
  const at = (k: number, i: number) => { const a = (i / 4) * Math.PI * 2 + 0.78, r = 0.36 - k * 0.075; return new THREE.Vector3(Math.cos(a) * r, 0.22 + k * 0.42, Math.sin(a) * r); };
  for (let k = 0; k < 4; k++) for (let i = 0; i < 4; i++) { rod(at(k, i), at(k + 1, i), 0.016); rod(at(k + 1, i), at(k + 1, i + 1), 0.012); rod(at(k, i), at(k + 1, i + 1), 0.009); }
  g.add(cyl(0.11, 0.11, 0.42, pale, [0, 2.12, 0], [0, 0, 0], 32), cyl(0.115, 0.115, 0.06, gold, [0, 2.12, 0], [0, 0, 0], 32));
  const cells = paint(1024, 380, (c) => { c.fillStyle = "#0e1a36"; c.fillRect(0, 0, 1024, 380); for (let x = 0; x < 16; x++) for (let y = 0; y < 6; y++) { c.fillStyle = ["#1b2f5e", "#22396e", "#182a55"][(x * 5 + y * 3) % 3]; c.fillRect(6 + x * 63.6, 6 + y * 62, 58, 56); } c.fillStyle = "#ffaa1c"; c.fillRect(0, 186, 1024, 6); });
  const wing = new THREE.MeshPhysicalMaterial({ map: cells.tex, roughness: 0.22, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide });
  for (const s of [-1, 1]) { g.add(box(1.72, 0.72, 0.025, pale, [s * 1.62, 0.05, 0], 0.01), mesh(new THREE.PlaneGeometry(1.66, 0.66), wing, [s * 1.62, 0.05, 0.0145])); rod(new THREE.Vector3(s * 0.45, 0.05, 0), new THREE.Vector3(s * 0.8, 0.05, 0), 0.03); }
  const dish = group(lathe([[0, 0], [0.2, 0.025], [0.4, 0.1], [0.56, 0.22], [0.57, 0.21], [0.42, 0.08], [0.2, 0.0], [0, -0.025]], pale, 72), cyl(0.012, 0.012, 0.34, pale, [0, 0.17, 0], [0, 0, 0], 10), mesh(new THREE.SphereGeometry(0.045, 20, 16), glow(AMBER, 3), [0, 0.36, 0], [0, 0, 0], false)); dish.position.set(0, -0.42, 0.22); dish.rotation.set(2.0, 0, 0); g.add(dish);
  return { g, dish };
};
const NOISE = `float h3(vec3 q){ q = fract(q*.3183+.1); q *= 17.; return fract(q.x*q.y*q.z*(q.x+q.y+q.z)); } float ns(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
/** The planet up close: soft cloud bands, day and night, a bright edge of air. */
export const buildPlanet = (r: number) => {
  const m = new THREE.ShaderMaterial({ fog: false, uniforms: { sun: { value: new THREE.Vector3(1, 0.6, 0.5).normalize() }, t: { value: 0 } }, vertexShader: `varying vec3 n, v, p; void main(){ p = position/${r.toFixed(1)}; n = normalize(mat3(modelMatrix)*normal); vec4 w = modelMatrix*vec4(position,1.); v = normalize(cameraPosition-w.xyz); gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `varying vec3 n, v, p; uniform vec3 sun; uniform float t; ${NOISE} float fb(vec3 q){ return ns(q)*.5+ns(q*2.1)*.26+ns(q*4.3)*.15+ns(q*8.7)*.09; }
      void main(){ vec3 q = p; q.y += .13*abs(q.x)*q.x; float a = fb(vec3(q.x*2.2+t*.05, q.y*9., q.z*2.2)), b = fb(vec3(q.x*4.+a*2.2, q.y*17.+a*2.5, q.z*4.)); vec3 c = mix(vec3(.80,.40,.075), vec3(1.,.80,.45), smoothstep(.3,.68,a*.6+b*.45)); c = mix(c, vec3(1.,.93,.76), smoothstep(.56,.78,b)*.55);
        float d = dot(normalize(n), sun), l = smoothstep(-.18,.75,d), f = pow(1.-max(dot(normalize(n),v),0.),3.2); gl_FragColor = vec4(c*(l*.98+.01) + vec3(1.,.66,.22)*f*smoothstep(-.35,.5,d)*1.5, 1.); }` });
  return { o: mesh(new THREE.SphereGeometry(r, 160, 110), m, [0, 0, 0], [0, 0, 0], false), u: m.uniforms };
};
/** The blast: balls of fire that cool to smoke, streamers that arc away, and pieces of rocket. All worked out from its age. */
export const buildBlast = () => {
  const N = 620, ARMS = 17, LEN = 17, P = 90, total = N + ARMS * LEN, heat = new THREE.InstancedBufferAttribute(new Float32Array(total), 1), geo = new THREE.IcosahedronGeometry(1, 9); geo.setAttribute("heat", heat);
  const m = mat("#a8977f", { roughness: 1, specularIntensity: 0 }); m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nattribute float heat; varying float vHeat; varying vec3 vP; ${NOISE}`).replace("#include <begin_vertex>", `vec3 transformed = position; vHeat = heat; vP = position*1.6 + instanceMatrix[3].xyz*.9 + float(gl_InstanceID)*1.7; transformed += normal*((ns(vP*1.5)-.5)*.55 + (ns(vP*4.)-.5)*.2);`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying float vHeat; varying vec3 vP; ${NOISE}`).replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\nfloat cr = ns(vP*2.4)*.65 + ns(vP*6.)*.35; diffuseColor.rgb *= mix(.35, 1.25, smoothstep(.25,.75,cr)); float q = vHeat*(.2 + 1.6*cr*cr*1.6); vec3 hot = mix(vec3(.85,.13,.01), vec3(1.,.5,.06), smoothstep(.12,.5,q)); hot = mix(hot, vec3(1.,.9,.62), smoothstep(.55,1.1,q)); totalEmissiveRadiance += hot*smoothstep(.03,.4,q)*(.8 + 5.*q*q);`); };
  const puffs = new THREE.InstancedMesh(geo, m, total); puffs.castShadow = puffs.receiveShadow = true; puffs.frustumCulled = false;
  const bits = [mats.cream, mats.steel, mats.amber].map((q, i) => { const o = new THREE.InstancedMesh(i === 1 ? new THREE.CylinderGeometry(0.5, 0.5, 1.2, 14, 1, true, 0, 1.7) : new THREE.BoxGeometry(1, 0.12, 0.7), q, P / 3); o.frustumCulled = false; o.castShadow = true; return o; });
  const g = group(puffs, ...bits), o = new THREE.Object3D(), dir = Array.from({ length: total + P }, (_, i) => { const z = rnd(i * 1.7) * 2 - 1, a = rnd(i * 2.3 + 5) * 6.283, q = Math.sqrt(1 - z * z); return new THREE.Vector3(q * Math.cos(a), z, q * Math.sin(a)); });
  const put = (im: THREE.InstancedMesh, i: number, x: number, y: number, z: number, s: number) => { o.position.set(x, y, z); o.scale.setScalar(Math.max(1e-4, s)); o.updateMatrix(); im.setMatrixAt(i, o.matrix); };
  const set = (a: number) => {     // a = seconds since the blast
    const R = 7.2 * (1 - Math.exp(-a * 6.5)) + 1.3 * (1 - Math.exp(-a * 0.8)); o.rotation.set(0, 0, 0);
    for (let i = 0; i < N; i++) { const k = rnd(i + 11) ** 0.6, d = dir[i]; o.rotation.set(i, a * 0.6 * (rnd(i) - 0.5) + i, 0); put(puffs, i, d.x * R * k, d.y * R * k + a * 0.35, d.z * R * k, (0.45 + rnd(i + 70) ** 2 * 1.5) * (0.25 + 1.05 * (1 - Math.exp(-a * 7))) * (1.12 - 0.35 * k)); heat.setX(i, 1.8 * Math.exp(-a * (1.1 + 1.9 * k + rnd(i + 3))) + 0.75 * Math.exp(-a * 0.8) * (rnd(i + 21) > 0.55 ? 1 : 0.35)); }
    for (let j = 0; j < ARMS; j++) for (let n = 0; n < LEN; n++) { const i = N + j * LEN + n, d = dir[N + j * 7], b = a - n * 0.035 * (1 + a * 0.6), v = 9 + rnd(j + 60) * 9, r = b > 0 ? v * (1 - Math.exp(-b * 2.1)) / 1.15 : 0; put(puffs, i, d.x * r, d.y * r - 1.1 * Math.max(0, b) ** 2, d.z * r * 0.6, b <= 0 ? 0 : (0.62 - n * 0.02) * (0.45 + 0.75 * (1 - Math.exp(-(a - b) * 2.5)))); heat.setX(i, Math.max(0, 1.9 * Math.exp(-n * 0.33) * Math.exp(-a * 0.9))); }
    for (let i = 0; i < P; i++) { const d = dir[total + i], r = (7 + rnd(i + 200) * 13) * (1 - Math.exp(-a * 1.5)); o.rotation.set(a * (3 + rnd(i) * 7) + i, a * (2 + rnd(i + 4) * 6), i); put(bits[i % 3], Math.floor(i / 3), d.x * r, d.y * r - 1.6 * a * a, d.z * r * 0.7, 0.25 + rnd(i + 90) ** 3 * 1.1); }
    puffs.instanceMatrix.needsUpdate = heat.needsUpdate = true; bits.forEach((b) => { b.instanceMatrix.needsUpdate = true; });
  };
  return { g, set };
};
/** Sparks and ash that sink past the window. */
export const buildEmbers = (n: number) => {
  const m = new THREE.MeshBasicMaterial({ color: "#ffffff", fog: false }), inst = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), m, n), o = new THREE.Object3D(), c = new THREE.Color(); inst.frustumCulled = false;
  return { inst, set: (t: number, k: number, s = 0.04) => { for (let i = 0; i < n; i++) { const z = -4 - rnd(i) * 14, u = (t * (0.05 + rnd(i + 8) * 0.05) + rnd(i + 20)) % 1; o.position.set((rnd(i + 40) - 0.5) * 11 + Math.sin(t * 0.8 + i) * 0.3, 7.5 - u * 9, z); o.scale.setScalar(s * (0.5 + rnd(i + 60))); o.updateMatrix(); inst.setMatrixAt(i, o.matrix); inst.setColorAt(i, c.set("#ff9a1c").multiplyScalar(k * (0.5 + 2.2 * rnd(i + 80)) * (0.7 + 0.3 * Math.sin(t * 9 + i * 3)))); } inst.instanceMatrix.needsUpdate = true; inst.instanceColor!.needsUpdate = true; } };
};
