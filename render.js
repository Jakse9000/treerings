// Draws a grown tree as a relief print: ink where the wood is dense, bare paper where it is not.

export const INKS = {
  soot:   { ink: '#1c2320', mark: '#c43d22' },
  indigo: { ink: '#24346b', mark: '#cf5a21' },
  oxide:  { ink: '#7a2a1e', mark: '#1f6a70' },
  moss:   { ink: '#3a4a1e', mark: '#b8431f' },
};
export const PAPER = '#f8f8f3';

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
const FRAG = `
precision highp float;
uniform sampler2D lut;
uniform vec2 off; uniform float tileH, size, seed, grow, bark, knot; uniform int mode;
uniform vec3 ink, mark; uniform vec2 focus;

float h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f);
  return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }
float s1(float k){ return h2(vec2(seed, k * 7.13)); }

void main(){
  vec2 px = vec2(gl_FragCoord.x, tileH - gl_FragCoord.y) + off;
  vec2 p = (px / size - .5) * 2.4;                 // the disc has radius 1 before warping
  float r = length(p), a = atan(p.y, p.x);
  vec2 dir = p / max(r, 1e-5), so = vec2(seed * 3.7, seed * 1.9);
  float T = 6.28318;

  // No trunk is round. The same warp bends every ring, so neighbours stay parallel.
  float shape = .05*cos(a - s1(1.)*T) + .03*cos(2.*a - s1(2.)*T) + .016*cos(3.*a - s1(3.)*T) + .009*cos(5.*a - s1(4.)*T);
  float q = r / (1. + shape * mix(.45, 1., min(r, 1.)));
  q += (vn(p*2.4 + so) - .5) * .085 * r + (vn(p*7. + so) - .5) * .02 * r;
  q += (vn(dir*26. + so + r*2.) - .5) * .0055 * smoothstep(.0, .3, r);

  // One buried branch, which the rings had to grow around.
  float ka = s1(5.)*T; vec2 kc = vec2(cos(ka), sin(ka)) * mix(.42, .7, s1(6.));
  vec2 kd = p - kc; float along = dot(kd, normalize(kc)), across = dot(kd, vec2(-kc.y, kc.x)/length(kc));
  float k2 = along*along*.55 + across*across*1.6;
  q -= knot * .042 * exp(-k2 / .0045);

  if (mode == 1) { float v = clamp(q, 0., 1.); float e = v * 255.; gl_FragColor = vec4(floor(e)/255., fract(e), q <= 1. ? 1. : 0., 1.); return; }

  float grain = vn(p*170. + so), fine = vn(p*420. - so);
  float rays = vn(vec2(a*95., r*5. + seed));
  vec4 t = texture2D(lut, vec2(clamp(q, 0.001, .999), .5));
  float d = t.r + (grain - .5)*.26 + (fine - .5)*.2 - smoothstep(.62, .95, rays)*.16;
  float k = smoothstep(.40, .66, d);
  k = max(k, step(.5, t.g) * .8 * smoothstep(.44, .66, fine*.6 + grain*.4));   // marked years get a stippled tone
  k = max(k, smoothstep(.016, .010, q));

  // The knot itself
  float kn = sqrt(k2);
  float kr = .5 + .5*sin(kn*520. + vn(p*30.)*3.);
  k = mix(k, smoothstep(.25, .7, kr + (grain-.5)*.5), knot * smoothstep(.026, .020, kn));

  // Drying cracks, which take no ink
  float gap = 0.;
  for (int i = 0; i < 5; i++) {
    float f = float(i), ca = s1(10.+f)*T, len = i == 0 ? 0. : mix(.35, .8, s1(20.+f));
    float wob = (vn(vec2(r*7. + f*9., seed)) - .5) * .10 + (vn(vec2(r*38., seed + f)) - .5) * .018;
    float da = abs(mod(a - ca - wob + T*.5, T) - T*.5) * r;
    float w = i == 0 ? .0025 + .016*r*r : .0055 * smoothstep(len, 1., r);
    if (r > len + .02) gap = max(gap, smoothstep(w, w*.55, da));
  }

  float edge = 1. + bark * (.45 + 1.1*vn(dir*17. + so) + .5*vn(dir*60. - so));
  float inBark = smoothstep(1.004, 1.009, q) * smoothstep(edge + .004, edge - .002, q);
  float barkInk = smoothstep(.22, .42, vn(vec2(a*48., q*46.)) + (grain-.5)*.3);
  k = q > 1.002 ? inBark * barkInk : k;
  k *= 1. - gap * step(q, 1.02);
  k *= mix(.86, 1., smoothstep(.2, .6, vn(p*3.1 - so))) * mix(1., .55, smoothstep(.93, .99, vn(p*95. + so.yx)));

  float g = grow * 1.12;
  k *= smoothstep(g, g - .012, q);
  vec3 c = mix(ink, mark, step(.5, t.g) * step(q, 1.));
  if (focus.y > 0.) k *= (q >= focus.x && q <= focus.y) ? 1. : .26;
  gl_FragColor = vec4(c * k, k);
}`;

const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);

export class Printer {
  constructor() {
    this.canvas = document.createElement('canvas');
    const gl = this.gl = this.canvas.getContext('webgl', { preserveDrawingBuffer: true, premultipliedAlpha: true, antialias: false });
    if (!gl) throw new Error('webgl');
    const prog = this.prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(prog, s);
    }
    gl.linkProgram(prog); gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'p'); gl.linkProgram(prog); gl.useProgram(prog);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.u = Object.fromEntries(['off', 'tileH', 'size', 'seed', 'grow', 'bark', 'knot', 'mode', 'ink', 'mark', 'focus'].map(n => [n, gl.getUniformLocation(prog, n)]));
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  }

  load(tree, seed, marked) {
    const N = Math.min(4096, this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE)), px = new Uint8Array(N * 4);
    let j = 0;
    for (let i = 0; i < N; i++) {
      const q = (i + 0.5) / N;
      while (j < tree.rings.length - 1 && q >= tree.rings[j].r1) j++;
      const r = tree.rings[j], f = Math.min(63.999, Math.max(0, (q - r.r0) / (r.r1 - r.r0) * 64));
      px[4 * i] = r.profile[Math.floor(f)] * 255;
      px[4 * i + 1] = marked.has(r) ? 255 : 0;
      px[4 * i + 3] = 255;
    }
    const gl = this.gl;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, px);
    this.seed = seed; this.bark = 0.034; this.knot = tree.rings.length > 6 ? 1 : 0;  // seedlings have no branches to bury
  }

  // Paints the disc into a 2D context as a square of `size` pixels, in tiles.
  draw(ctx, x, y, size, { ink = 'soot', grow = 1, focus = null } = {}) {
    const gl = this.gl, u = this.u, TILE = 1024;
    gl.uniform1f(u.size, size); gl.uniform1f(u.seed, this.seed); gl.uniform1f(u.grow, grow); gl.uniform1f(u.bark, this.bark); gl.uniform1f(u.knot, this.knot);
    gl.uniform1i(u.mode, 0); gl.uniform3fv(u.ink, rgb(INKS[ink].ink)); gl.uniform3fv(u.mark, rgb(INKS[ink].mark));
    gl.uniform2f(u.focus, ...(focus || [0, 0]));
    for (let ty = 0; ty < size; ty += TILE) for (let tx = 0; tx < size; tx += TILE) {
      const w = Math.min(TILE, size - tx), h = Math.min(TILE, size - ty);
      this.#size(w, h);
      gl.uniform2f(u.off, tx, ty); gl.uniform1f(u.tileH, h);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      ctx.drawImage(this.canvas, 0, 0, w, h, x + tx, y + ty, w, h);
    }
  }

  // A small map of "which point of the radius is under this pixel", for pointing at rings.
  radiusMap(n = 512) {
    const gl = this.gl, u = this.u, out = new Uint8Array(n * n * 4), map = new Float32Array(n * n);
    this.#size(n, n);
    gl.uniform1f(u.size, n); gl.uniform2f(u.off, 0, 0); gl.uniform1f(u.tileH, n); gl.uniform1f(u.seed, this.seed); gl.uniform1f(u.knot, this.knot); gl.uniform1i(u.mode, 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, 0, n, n, gl.RGBA, gl.UNSIGNED_BYTE, out);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const i = ((n - 1 - y) * n + x) * 4;
      map[y * n + x] = out[i + 2] ? (out[i] + out[i + 1] / 255) / 255 : -1;
    }
    return (fx, fy) => fx < 0 || fy < 0 || fx >= 1 || fy >= 1 ? -1 : map[Math.floor(fy * n) * n + Math.floor(fx * n)];
  }

  #size(w, h) {
    if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
    this.gl.viewport(0, 0, w, h);
  }
}

const FACE = '"Palatino Linotype", Palatino, "Book Antiqua", "URW Palladio L", "Iowan Old Style", Georgia, serif';

// The whole sheet, 5:7. The same function draws the screen and the print file.
export const SHEET = { w: 1000, h: 1400, disc: { x: 10, y: 24, size: 980 } };
export function drawSheet(ctx, width, printer, text, opts) {
  const s = width / SHEET.w, { ink, mark } = INKS[opts.ink], d = SHEET.disc;
  // Young trees are small trees.
  const scale = 0.24 + 0.76 * (1 - Math.exp(-opts.years / 8)), size = Math.round(d.size * scale * s);
  const x = Math.round((d.x + d.size / 2) * s - size / 2), y = Math.round((d.y + d.size / 2) * s - size / 2);
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, width, SHEET.h * s);
  printer.draw(ctx, x, y, size, opts);

  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = ink;
  const line = (str, px, yy, color = ink, style = '') => {
    if (!str) return;
    let f = px;
    ctx.font = `${style} ${f * s}px ${FACE}`;
    const w = ctx.measureText(str).width / s;
    if (w > 860) { f *= 860 / w; ctx.font = `${style} ${f * s}px ${FACE}`; }
    ctx.fillStyle = color; ctx.fillText(str, 500 * s, yy * s);
  };
  const n = text.marks.length;
  let yy = n > 3 ? 1066 : 1090;
  line(text.title, 62, yy);
  line(text.sub, 27, yy += 48, ink, 'italic');
  yy += 18;
  for (const m of text.marks) line(m, 23, yy += 33, mark);
  line(text.foot, 18, 1350);
  return { x, y, size };
}
