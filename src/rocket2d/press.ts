/** The printing press. Every picture is drawn as ink coverage, not colour: red = amber plate, green = turquoise plate, blue = navy plate, black = bare paper.
 *  This file lays the plates on paper one after another, slightly out of line, with ruled tints, a little texture and a rough edge. */
export type Run = {
  slip: number;          // how far the plates are out of line, in pixels
  turn: number;          // which way they slipped
  amber: number;         // 1 = full ink, 0 = the amber has run dry
  negative: number;      // 1 = paper and ink swap places
  page: number;          // which sheet of paper: changes only a few times a second
};
const VERT = `#version 300 es
in vec2 q; void main(){ gl_Position = vec4(q, 0., 1.); }`;
const FRAG = `#version 300 es
precision highp float; uniform sampler2D A, B, C; uniform vec2 res, oa, ot, ob; uniform float amber, neg, page; out vec4 o;
float h(vec2 p){ p = fract(p*vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y)*p.x*7.13); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(h(i), h(i + vec2(1,0)), f.x), mix(h(i + vec2(0,1)), h(i + vec2(1,1)), f.x), f.y); }
// a tint is ruled lines that get thicker, the way stamps and mechanical tints did it
float rule(float v, vec2 p, float ang, float P){ float x = p.x*cos(ang) + p.y*sin(ang), t = abs(fract(x/P) - .5)*2., w = 1.7/P; return smoothstep(t - w, t + w, v*(1. + 2.*w) - w); }
void main(){
  vec2 p = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y), s = vec2(page*37.7, page*91.3);
  vec2 rough = (vec2(vn(p/6. + s), vn(p/6. + s + 71.)) - .5)*1.5 + (vec2(vn(p/80. + s), vn(p/80. + s + 19.)) - .5)*2.2, q = p + rough;
  float a = texture(A, (q + oa)/res).r, t = texture(A, (q + ot)/res).g, b = texture(A, (q + ob)/res).b; vec4 x = texture(B, q/res);
  a = rule(a, p, 1.25, 12.); t = rule(t, p, .72, 12.); b = rule(b, p, -.5, 12.);
  float streak = vn(vec2(p.x/4., p.y/190.) + s)*.62 + vn(p/2.6 + s)*.38; a *= mix(smoothstep(1. - amber - .06, 1. - amber + .1, streak), 1., smoothstep(.82, 1., amber)) * mix(.8, 1., amber);
  a = max(a, x.g); float r = x.r; a *= 1. - r; b *= 1. - x.b; t *= 1. - x.b;
  vec4 k = texture(C, (p + rough*.6)/res), kt = texture(C, (p + rough*.6 + vec2(2.2, -1.4))/res); float on = k.a; a = mix(a, kt.r/max(kt.a, .001)*on, on); t = mix(t, k.g/max(k.a, .001), on); b = mix(b, k.b/max(k.a, .001), on); r *= 1. - on;
  vec3 v = mix(vec3(a, t, b), 1. - vec3(a*.0 + .0, .5 + .5*t, b), neg);
  // ink on paper: a slightly uneven film with a few specks where it did not take
  float film = 1. - .05*vn(p/3. + s) - .08*vn(p/150. + s*.1), speck = smoothstep(.925, .97, vn(p/3.6 + s*1.7))*.6*step(on, .5); v *= film*(1. - speck); r *= film;
  float fibre = (vn(p/2.4 + s) - .5)*.022 + (vn(p*vec2(.03, .4) + s) - .5)*.022;
  vec3 c = vec3(.941, .894, .784)*(1. + fibre);
  c *= mix(vec3(1.), vec3(.460, .785, .865), v.g);
  c *= mix(vec3(1.), vec3(1.008, .695, .130), v.r);
  c *= mix(vec3(1.), vec3(.900, .200, .130), r);
  c *= mix(vec3(1.), vec3(.082, .172, .385), v.b);
  c = mix(c, vec3(.088, .075, .098)*(1. + fibre), smoothstep(.35, 1., v.r)*v.b);      // amber and navy together dry to a warm black
  o = vec4(c, 1.);
}`;
export class Press {
  private gl: WebGL2RenderingContext; private at: Record<string, WebGLUniformLocation | null> = {}; private tex: WebGLTexture[] = [];
  constructor(el: HTMLCanvasElement) {
    const gl = (this.gl = el.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false, alpha: false })!), prog = gl.createProgram()!;
    for (const [kind, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) { const s = gl.createShader(kind)!; gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader"); gl.attachShader(prog, s); }
    gl.linkProgram(prog); gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const q = gl.getAttribLocation(prog, "q"); gl.enableVertexAttribArray(q); gl.vertexAttribPointer(q, 2, gl.FLOAT, false, 0, 0);
    for (const n of ["A", "B", "C", "res", "oa", "ot", "ob", "amber", "neg", "page"]) this.at[n] = gl.getUniformLocation(prog, n);
    for (let i = 0; i < 3; i++) { const t = gl.createTexture()!; this.tex.push(t); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
    gl.uniform1i(this.at.A, 0); gl.uniform1i(this.at.B, 1); gl.uniform1i(this.at.C, 2);
  }
  print(plates: HTMLCanvasElement[], r: Run) {
    const { gl, at } = this, w = gl.drawingBufferWidth, h = gl.drawingBufferHeight; gl.viewport(0, 0, w, h);
    plates.forEach((p, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, p); });
    const off = (n: string, a: number, k: number) => gl.uniform2f(at[n], Math.cos(r.turn + a) * r.slip * k, Math.sin(r.turn + a) * r.slip * k);
    gl.uniform2f(at.res, w, h); off("oa", 0, 1); off("ot", 2.3, 0.8); gl.uniform2f(at.ob, 0, 0); gl.uniform1f(at.amber, r.amber); gl.uniform1f(at.neg, r.negative); gl.uniform1f(at.page, r.page); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
