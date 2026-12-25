import * as THREE from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";

/** Draws each frame as the average of many slightly different ones: the clock, the lens, the pixel grid and the lamps
 *  all shift a little each time. That gives real motion blur, depth of field, smooth edges, soft shadows and sky shading. */
export type Shot = { focus: number; aperture: number };
export type Rig = { scene: THREE.Scene; camera: THREE.PerspectiveCamera; begin: (t: number) => void; pose: (t: number) => Shot; lamps: (u: number, v: number, i: number, n: number) => void; look: () => Look };
export type Look = { bloom: number; exposure: number; grain: number; vignette: number };

const quad = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const pass = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>, extra: Partial<THREE.ShaderMaterialParameters> = {}) =>
  new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: quad, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...extra }));
const target = (w: number, h: number, type: THREE.TextureDataType, depth = false, samples = 0) =>
  new THREE.WebGLRenderTarget(Math.max(1, Math.round(w)), Math.max(1, Math.round(h)), { type, depthBuffer: depth, samples, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });

const LEVELS = 6;
export class Lens {
  private one; private sum; private down: THREE.WebGLRenderTarget[] = []; private up: THREE.WebGLRenderTarget[] = [];
  private add = pass(`varying vec2 vUv; uniform sampler2D a; uniform float k; void main(){ gl_FragColor = vec4(min(texture2D(a, vUv).rgb, vec3(24.)) * k, 1.); }`, { a: { value: null }, k: { value: 1 } }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, transparent: true });
  private shrink = pass(`varying vec2 vUv; uniform sampler2D a; uniform vec2 px; uniform float cut; void main(){ vec3 c = vec3(0.); for (int y=-1;y<=2;y++) for (int x=-1;x<=2;x++) c += texture2D(a, vUv + (vec2(x,y)-.5)*px).rgb; c /= 16.; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(cut, cut + .9, l + step(cut, 0.) * 9.), 1.); }`, { a: { value: null }, px: { value: new THREE.Vector2() }, cut: { value: 0 } });
  private grow = pass(`varying vec2 vUv; uniform sampler2D a; uniform sampler2D b; uniform vec2 px; void main(){ vec3 c = vec3(0.); float w = 0.; for (int y=-1;y<=1;y++) for (int x=-1;x<=1;x++){ float k = (2.-abs(float(x)))*(2.-abs(float(y))); c += texture2D(a, vUv + vec2(x,y)*px).rgb*k; w += k; } gl_FragColor = vec4(c/w*.72 + texture2D(b, vUv).rgb, 1.); }`, { a: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() } });
  private finish = pass(`varying vec2 vUv; uniform sampler2D a; uniform sampler2D b; uniform float bloom, exposure, grain, vig, seed, aspect;
    float h(vec2 p){ p = fract(p*vec2(443.897,441.423) + seed); p += dot(p, p.yx+19.19); return fract((p.x+p.y)*p.x); }
    vec3 film(vec3 x){ float m = max(x.r, max(x.g, x.b)); float s = .62; vec3 c = x; if (m > s) { float k = s + (1.-s)*(1.-exp(-(m-s)/(1.-s))); c = x*(k/m); float over = clamp((m-1.)*.16, 0., .75); c = mix(c, vec3(1., .97, .86)*k, vec3(over, min(1., over*1.35), over*over*1.1)); } return c; }
    void main(){ vec2 q = (vUv-.5)*vec2(aspect,1.); vec3 c = texture2D(a, vUv).rgb + texture2D(b, vUv).rgb*bloom; c *= exposure * (1. - vig*smoothstep(.18, .78, length(q)));
      c = film(c); c = mix(c*12.92, 1.055*pow(max(c, vec3(1e-5)), vec3(1./2.4))-.055, step(vec3(.0031308), c));
      float n = h(vUv*vec2(aspect,1.)*991.) + h(vUv*733.+.37) - 1.; c += n*grain*(.35+.65*(1.-c)); gl_FragColor = vec4(c, 1.); }`,
    { a: { value: null }, b: { value: null }, bloom: { value: 0 }, exposure: { value: 1 }, grain: { value: 0 }, vig: { value: 0 }, seed: { value: 0 }, aspect: { value: 9 / 16 } });
  constructor(private w: number, private h: number) {
    this.one = target(w, h, THREE.HalfFloatType, true); this.sum = target(w, h, THREE.FloatType);
    for (let i = 1; i <= LEVELS; i++) { this.down.push(target(w / 2 ** i, h / 2 ** i, THREE.HalfFloatType)); this.up.push(target(w / 2 ** i, h / 2 ** i, THREE.HalfFloatType)); }
  }
  dispose() { [this.one, this.sum, ...this.down, ...this.up].forEach((r) => r.dispose()); [this.add, this.shrink, this.grow, this.finish].forEach((p) => { (p.material as THREE.Material).dispose(); p.dispose(); }); }
  draw(gl: THREE.WebGLRenderer, rig: Rig, t: number, shutter: number, n: number, out: THREE.WebGLRenderTarget | null = null) {
    const { camera, scene } = rig, { w, h } = this, u = (p: FullScreenQuad) => (p.material as THREE.ShaderMaterial).uniforms;
    const right = new THREE.Vector3(), upv = new THREE.Vector3(), hop = (i: number, k: number) => (0.5 + i * k) % 1;
    gl.autoClear = true; gl.toneMapping = THREE.NoToneMapping; gl.shadowMap.enabled = true;
    gl.setRenderTarget(this.sum); gl.setClearColor(0, 1); gl.clear();
    rig.begin(t);
    for (let i = 0; i < n; i++) {
      // evenly scattered points, a different pair of steps for each thing that shifts
      const shot = rig.pose(t + ((i + 0.5) / n) * shutter);
      const r = Math.sqrt(hop(i, 0.7548776662)) * shot.aperture, a = hop(i, 0.569840291) * Math.PI * 2, F = shot.focus;
      rig.lamps(hop(i, 0.8191725134), hop(i, 0.6710436067), i, n);
      camera.aspect = w / h; camera.setViewOffset(w, h, hop(i, 0.5497004779) - 0.5, hop(i, 0.4450418679) - 0.5, w, h); camera.updateProjectionMatrix();
      if (r > 0) {
        const dx = Math.cos(a) * r, dy = Math.sin(a) * r, e = camera.projectionMatrix.elements;
        right.setFromMatrixColumn(camera.matrix.compose(camera.position, camera.quaternion, camera.scale), 0); upv.setFromMatrixColumn(camera.matrix, 1);
        camera.position.addScaledVector(right, dx).addScaledVector(upv, dy);
        e[8] -= (e[0] * dx) / F; e[9] -= (e[5] * dy) / F; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      }
      camera.updateMatrixWorld(true);
      gl.setRenderTarget(this.one); gl.setClearColor(0, 1); gl.clear(); gl.render(scene, camera);
      gl.autoClear = false; u(this.add).a.value = this.one.texture; u(this.add).k.value = 1 / n; gl.setRenderTarget(this.sum); this.add.render(gl); gl.autoClear = true;
    }
    let src = this.sum;
    for (let i = 0; i < LEVELS; i++) { const q = u(this.shrink); q.a.value = src.texture; q.px.value.set(1 / src.width, 1 / src.height); q.cut.value = i ? 0 : 0.85; gl.setRenderTarget(this.down[i]); this.shrink.render(gl); src = this.down[i]; }
    let small = this.down[LEVELS - 1];
    for (let i = LEVELS - 2; i >= 0; i--) { const q = u(this.grow); q.a.value = small.texture; q.b.value = this.down[i].texture; q.px.value.set(1 / small.width, 1 / small.height); gl.setRenderTarget(this.up[i]); this.grow.render(gl); small = this.up[i]; }
    const L = rig.look(), q = u(this.finish); q.a.value = this.sum.texture; q.b.value = small.texture; q.bloom.value = L.bloom; q.exposure.value = L.exposure; q.grain.value = L.grain; q.vig.value = L.vignette; q.seed.value = (t * 7.13) % 1; q.aspect.value = w / h;
    gl.setRenderTarget(out); this.finish.render(gl);
  }
}
