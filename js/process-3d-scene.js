/* Madhav Techno Cast – 3D scene for the home-page casting process.
   Every model, texture and effect is made in code (no external 3D files).
   Loaded on demand by process-3d.js.

   Units are metres. Three work areas stand along the x axis:
     furnace x = 0 · spectrometer bench x = LX · mould / fettling table x = MX
   The whole picture is a function of the progress p (0 … 8, one unit per
   step), so scrolling back plays the process backwards. */

/* ── small maths helpers ─────────────────────────────────── */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const lin = (p, a, b) => clamp((p - a) / (b - a));
const seg = (p, a, b) => ease((p - a) / (b - a));
const TAU = Math.PI * 2;
const RAD = Math.PI / 180;

/* seeded random numbers: the scene is identical on every visit */
let seed = 7;
const rnd = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const rr = (a, b) => a + (b - a) * rnd();

/* ── layout ──────────────────────────────────────────────── */
const LX = -7;              // spectrometer bench
const MX = 8;               // mould and fettling table
const DECK = 0.42;          // top of the table under the mould
const PART = DECK + 0.40;   // parting plane of the mould (casting centre)
const LIP = [0.93, 1.62];   // furnace tilt pivot, at the spout tip
const BX = 13.4;            // shot-blast chamber
const FX = 19.4;            // finished-goods bay

/* ── signed distance functions of the casting ────────────────
   Upright frame: x = flow direction, y = neck up, z = front.
   Mould frame (casting lies on its side, neck to the viewer):
   x same, y_mould = -z_upright, z_mould = y_upright.          */
const len2 = (a, b) => Math.sqrt(a * a + b * b);
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);
const rcyl = (q, a, R, h, r) => {
  const u = q - R + r, v = Math.abs(a) - h + r;
  return Math.min(Math.max(u, v), 0) + len2(Math.max(u, 0), Math.max(v, 0)) - r;
};
function sdBore(x, y, z) {
  const ry = len2(y, z), rx = len2(x, z);
  let d = Math.sqrt(x * x + y * y + z * z) - 0.168;
  d = smin(d, ry - 0.100, 0.05);
  return smin(d, Math.max(rx - 0.098, -y), 0.05);
}
function sdBody(x, y, z, r = 0.014) {
  const ry = len2(y, z), rx = len2(x, z), ax = Math.abs(x);
  let d = Math.sqrt(x * x + y * y * 0.92 + z * z) - 0.222;
  d = smin(d, rcyl(ry, x, 0.148, 0.41, 0.01), 0.07);
  d = smin(d, rcyl(ry, ax - 0.4125, 0.235, 0.030, r), 0.035);
  d = smin(d, rcyl(rx, y - 0.18, 0.148, 0.18, 0.01), 0.06);
  d = smin(d, rcyl(rx, y - 0.375, 0.222, 0.030, r), 0.035);
  d = smin(d, smax(Math.abs(z) - 0.016, smax((ax + y - 0.475) * 0.7071, -y, 0.02), 0.02), 0.03);
  return -smin(-d, sdBore(x, y, z), 0.012);
}
/* sprue, runner and ingate, in the mould frame */
function sdGate(x, y, z) {
  const rs = len2(x + 0.74, z);
  let d = Math.max(rs - lerp(0.030, 0.045, clamp((y + 0.2) / 0.72)), Math.abs(y - 0.16) - 0.36);
  d = smin(d, rcyl(rs, y + 0.185, 0.056, 0.036, 0.014), 0.03);
  const bx = Math.abs(x + 0.59) - 0.152, by = Math.abs(y + 0.172) - 0.022, bz = Math.abs(z) - 0.044;
  const box = Math.min(Math.max(bx, by, bz), 0) + Math.sqrt(Math.max(bx, 0) ** 2 + Math.max(by, 0) ** 2 + Math.max(bz, 0) ** 2) - 0.004;
  d = smin(d, box, 0.03);
  return smin(d, Math.max(rs - lerp(0.045, 0.088, clamp((y - 0.52) / 0.07)), Math.abs(y - 0.553) - 0.035), 0.02);
}

/* the same shapes in GLSL, for the cut-away view of the mould */
const GLSL_SDF = /* glsl */`
float smin2(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h*h*k*.25; }
float rcyl(float q, float a, float R, float h, float r){ vec2 d = vec2(q - R + r, abs(a) - h + r); return min(max(d.x, d.y), 0.) + length(max(d, 0.)) - r; }
float sdBore(vec3 p){
  float d = length(p) - .168;
  d = smin2(d, length(p.yz) - .100, .05);
  return smin2(d, max(length(p.xz) - .098, -p.y), .05);
}
float sdBody(vec3 p){
  float ry = length(p.yz), rx = length(p.xz), ax = abs(p.x);
  float d = length(p * vec3(1., .959, 1.)) - .222;
  d = smin2(d, rcyl(ry, p.x, .148, .41, .01), .07);
  d = smin2(d, rcyl(ry, ax - .4125, .235, .030, .014), .035);
  d = smin2(d, rcyl(rx, p.y - .18, .148, .18, .01), .06);
  d = smin2(d, rcyl(rx, p.y - .375, .222, .030, .014), .035);
  d = smin2(d, max(max(abs(p.z) - .012, (ax + p.y - .475) * .7071), -p.y), .025);
  return -smin2(-d, sdBore(p), .012);
}
float sdGate(vec3 p){
  float rs = length(vec2(p.x + .74, p.z));
  float d = max(rs - mix(.030, .045, clamp((p.y + .2) / .72, 0., 1.)), abs(p.y - .16) - .36);
  d = smin2(d, rcyl(rs, p.y + .185, .056, .036, .014), .03);
  vec3 b = abs(p - vec3(-.59, -.172, 0.)) - vec3(.152, .022, .044);
  d = smin2(d, min(max(b.x, max(b.y, b.z)), 0.) + length(max(b, 0.)) - .004, .03);
  return smin2(d, max(rs - mix(.045, .088, clamp((p.y - .52) / .07, 0., 1.)), abs(p.y - .553) - .035), .02);
}
float sdRisers(vec3 p){
  float r = length(vec2(abs(p.x) - .4125, p.z));
  return smin2(rcyl(r, p.y - .4025, .083, .1175, .012), rcyl(r, p.y - .24, .045, .06, .01), .04);
}
`;

/* colour of hot steel: t = 0 (dull red) … 1 (pouring temperature), HDR */
const GLSL_HEAT = /* glsl */`
vec3 heat(float t){
  t = clamp(t, 0., 1.);
  vec3 c = vec3(1., .10, .012) * smoothstep(.0, .35, t) * .55;
  c += vec3(1., .26, .035) * smoothstep(.25, .65, t) * 1.7;
  c += vec3(1., .50, .12) * smoothstep(.55, .85, t) * 2.4;
  c += vec3(1., .78, .40) * smoothstep(.80, 1., t) * 2.6;
  return c;
}
`;

const VS_QUAD = 'varying vec2 vUv; void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 1., 1.); }';

/* quality levels, from slow phones to desktop graphics cards */
const TIERS = [
  { dpr: 1.25, pixels: 0.50e6, samples: 0, shadow: 512, mips: 4, fx: 0.4 },
  { dpr: 1.6, pixels: 0.95e6, samples: 4, shadow: 1024, mips: 4, fx: 0.65 },
  { dpr: 2.0, pixels: 1.80e6, samples: 4, shadow: 1024, mips: 5, fx: 0.85 },
  { dpr: 2.0, pixels: 3.30e6, samples: 4, shadow: 2048, mips: 5, fx: 1 },
];

/* The scene is built while the visitor reads and scrolls. The work is cut into
   pieces of a few milliseconds and the page gets a turn after each of them. */
const turns = [], channel = new MessageChannel();
let since = 0;                                     // when the present piece of work began
channel.port1.onmessage = () => turns.shift()();
const pause = () => new Promise((r) => { turns.push(() => { since = performance.now(); r(); }); channel.port2.postMessage(0); });
const breathe = () => (performance.now() - since > 6 ? pause() : undefined);
const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
/* after the next picture of the page; a hidden page draws none, so not for ever */
const frame = () => new Promise((r) => { const go = () => { clearTimeout(t); since = performance.now(); r(); }, t = setTimeout(go, 150); requestAnimationFrame(go); });

/* ── surfaces of the casting ─────────────────────────────────
   Nothing but arithmetic, so a second processor core can do it (see
   castingReady). fine: for quick devices. */
/* smooth mesh of a distance function ("surface nets"), made in small
   slices so the page never stalls */
async function skin(f, lo, hi, h) {
  const n = [0, 1, 2].map((a) => Math.ceil((hi[a] - lo[a]) / h) + 1), [nx, ny, nz] = n, sy = nx, sz = nx * ny;
  const v = new Float32Array(nx * ny * nz), cell = new Int32Array(nx * ny * nz).fill(-1), P = [], I = [];
  let i = 0;
  for (let c = 0; c < nz; c++) {
    for (let b = 0; b < ny; b++) for (let a = 0; a < nx; a++) v[i++] = f(lo[0] + a * h, lo[1] + b * h, lo[2] + c * h);
    await breathe();
  }
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const off = [0, 1, sy, sy + 1, sz, sz + 1, sz + sy, sz + sy + 1];
  for (let c = 0; c < nz - 1; c++) for (let b = 0; b < ny - 1; b++) for (let a = 0; a < nx - 1; a++) {
    if (a + b === 0) await breathe();
    const o = a + b * sy + c * sz;
    let mask = 0;
    for (let k = 0; k < 8; k++) if (v[o + off[k]] < 0) mask |= 1 << k;
    if (mask === 0 || mask === 255) continue;
    let x = 0, y = 0, z = 0, cnt = 0;
    for (const [k, l] of E) {
      if (((mask >> k) & 1) === ((mask >> l) & 1)) continue;
      const va = v[o + off[k]], t = va / (va - v[o + off[l]]);
      x += lerp(k & 1, l & 1, t); y += lerp((k >> 1) & 1, (l >> 1) & 1, t); z += lerp(k >> 2, l >> 2, t); cnt++;
    }
    cell[o] = P.length / 3;
    P.push(lo[0] + (a + x / cnt) * h, lo[1] + (b + y / cnt) * h, lo[2] + (c + z / cnt) * h);
  }
  const quadOut = (a, b, c, d, flip) => { if (flip) I.push(a, c, b, a, d, c); else I.push(a, b, c, a, c, d); };
  for (let c = 1; c < nz - 1; c++) for (let b = 1; b < ny - 1; b++) for (let a = 1; a < nx - 1; a++) {
    if (a + b === 2) await breathe();
    const o = a + b * sy + c * sz, s = v[o] < 0;
    if (s !== (v[o + 1] < 0)) quadOut(cell[o - sy - sz], cell[o - sz], cell[o], cell[o - sy], !s);
    if (s !== (v[o + sy] < 0)) quadOut(cell[o - 1 - sz], cell[o - 1], cell[o], cell[o - sz], !s);
    if (s !== (v[o + sz] < 0)) quadOut(cell[o - 1 - sy], cell[o - sy], cell[o], cell[o - 1], !s);
  }
  const N = new Float32Array(P.length), e = 0.0012;
  for (let r = 0; r < 2; r++) for (let j = 0; j < P.length; j += 3) {
    if (j % 1500 === 0) await breathe();
    const x = P[j], y = P[j + 1], z = P[j + 2];
    let gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e);
    const l = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1; gx /= l; gy /= l; gz /= l;
    if (r === 0) { const d = clamp(f(x, y, z), -h, h); P[j] -= gx * d; P[j + 1] -= gy * d; P[j + 2] -= gz * d; } else { N[j] = gx; N[j + 1] = gy; N[j + 2] = gz; }
  }
  return { position: new Float32Array(P), normal: N, index: P.length / 3 > 65535 ? new Uint32Array(I) : new Uint16Array(I) };
}
/* The body is a mesh of small squares, which leaves round edges slightly
   toothed. Each flange therefore gets its own ring-shaped skin, laid a
   hair above the body along the rim, both faces and the bore edge. */
async function rims(f, r, seg) {
  const prof = (R, B) => {
    const p = [[R * 0.80, -0.0265], [R * 0.82, -0.030], [R - r - 0.012, -0.030], [R - r - 0.002, -0.030]];
    for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + i / 6 * Math.PI / 2; p.push([R - r + r * Math.cos(a), -0.030 + r + r * Math.sin(a)]); }
    for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; p.push([R - r + r * Math.cos(a), 0.030 - r + r * Math.sin(a)]); }
    p.push([R - r - 0.002, 0.030], [R - r - 0.012, 0.030], [B + 0.026, 0.030], [B + 0.012, 0.030], [B + 0.007, 0.0295], [B + 0.004, 0.028], [B + 0.0015, 0.025], [B + 0.0003, 0.021], [B, 0.016], [B, 0.004], [B + 0.004, 0.001]);
    return p;
  };
  const P = [], N = [], I = [], e = 0.0008, at = [
    (q, a, c, s) => [0.4125 + a, q * c, q * s], (q, a, c, s) => [-0.4125 - a, q * c, q * s], (q, a, c, s) => [q * c, 0.375 + a, q * s]];
  for (const [k, to] of at.entries()) {
    const p = prof(k < 2 ? 0.235 : 0.222, k < 2 ? 0.100 : 0.098), m = p.length, base = P.length / 3;
    for (let i = 0; i <= seg; i++) { await breathe(); p.forEach(([q, a], j) => {
      const w = i / seg * TAU, v = to(q, a, Math.cos(w), Math.sin(w)), end = j === 0 || j === m - 1;
      let g;
      for (let n = 0; n < 3; n++) {
        const [x, y, z] = v;
        g = [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)];
        const l = Math.hypot(...g) || 1; g = g.map((u) => u / l);
        if (n < 2) { const d = clamp(f(x, y, z) - (end ? -0.003 : 0.0008), -0.01, 0.01); for (let u = 0; u < 3; u++) v[u] -= g[u] * d; }
      }
      P.push(...v); N.push(...g);
    }); }
    for (let i = 0; i < seg; i++) for (let j = 0; j < m - 1; j++) {
      const o = base + i * m + j, q = [o, o + m, o + m + 1, o + 1];
      if (k === 0) I.push(q[0], q[1], q[2], q[0], q[2], q[3]); else I.push(q[0], q[2], q[1], q[0], q[3], q[2]);
    }
  }
  return { position: new Float32Array(P), normal: new Float32Array(N), index: P.length / 3 > 65535 ? new Uint32Array(I) : new Uint16Array(I) };
}
async function castingSurfaces(fine) {
  return {
    body: await skin(sdBody, [-0.47, -0.25, -0.25], [0.47, 0.43, 0.25], fine ? 0.0105 : 0.0125),
    rims: await rims(sdBody, 0.014, fine ? 112 : 88),
    gate: await skin(sdGate, [-0.88, -0.24, -0.12], [-0.42, 0.61, 0.12], 0.0115),
  };
}
/* this file is also the program of that second core */
if (typeof document === 'undefined') {
  self.onmessage = async (e) => {
    const out = await castingSurfaces(e.data);
    self.postMessage(out, Object.values(out).flatMap((g) => Object.values(g).map((a) => a.buffer)));
  };
}

export async function createScene(THREE, canvas, options = {}) {
  let tier = options.tier ?? 2;
  let q = TIERS[tier];

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, powerPreference: 'high-performance' });
  const gl2 = renderer.capabilities.isWebGL2;
  const hdrOK = gl2 && (renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.localClippingEnabled = true;
  renderer.info.autoReset = false;
  let broken = false;                              // set when this device cannot run one of the shaders
  renderer.debug.onShaderError = () => { broken = true; };
  await pause();

  const scene = new THREE.Scene();
  const HAZE = new THREE.Color(0x101c30);
  scene.background = HAZE;
  scene.fog = new THREE.FogExp2(HAZE, 0.062);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  const time = { value: 0 };

  /* ══ full-screen passes ══════════════════════════════════ */
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quadGeo = new THREE.BufferGeometry();
  quadGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const quad = new THREE.Mesh(quadGeo);
  quad.frustumCulled = false;
  const quadScene = new THREE.Scene();
  quadScene.add(quad);
  /* Shaders are compiled by the graphics driver in the background. ask: starts
     that for all materials of some models · settled: waits until they are ready
     (browsers that cannot tell compile them with their first use) */
  const ask = (models, target, cam = camera, world = models) => {
    let list = [];
    renderer.setRenderTarget(target);
    try { list = [...renderer.compile(models, cam, world)]; } catch (e) { /* compiled with the first use as well */ }
    renderer.setRenderTarget(null);
    return list;
  };
  const settled = async (materials) => {
    let open = [...new Set(materials.map((m) => renderer.properties.get(m).currentProgram))].filter(Boolean);
    for (let t0 = performance.now(); performance.now() - t0 < 5000; await wait(12)) {      // 5 s without any progress: go on
      const rest = open.filter((p) => !p.isReady());
      if (!rest.length) break;
      if (rest.length < open.length) { open = rest; t0 = performance.now(); }
    }
  };
  const early = (material, target) => { quad.material = material; return ask(quadScene, target, quadCam); };
  /* A material that is cut by a plane has a shader of its own. Three.js counts
     the planes only while it draws, so an empty scene is drawn with them first. */
  const small = new THREE.WebGLRenderTarget(4, 4), nothing = new THREE.Scene();
  /* Without HDR the picture is drawn straight onto the canvas. This one gets the
     same shaders as the canvas, which must not be touched while it is seen. */
  const likeCanvas = new THREE.WebGLRenderTarget(4, 4, { colorSpace: renderer.outputColorSpace });
  likeCanvas.isXRRenderTarget = true;
  const askFor = (mesh, target) => {
    renderer.clippingPlanes = mesh.material.clippingPlanes || []; renderer.setRenderTarget(small);
    renderer.render(nothing, quadCam); renderer.clippingPlanes = [];
    const fog = scene.fog;
    if (mesh.material.isMeshDepthMaterial) scene.fog = null;       // shadows are drawn without fog
    const list = ask(mesh, target, camera, scene);
    scene.fog = fog;
    return list;
  };
  const pass = (material, target) => { quad.material = material; renderer.setRenderTarget(target); renderer.render(quadScene, quadCam); };
  /* Waits until the graphics card has done what it was told. Otherwise the page
     runs ahead of it, and the visitor cannot scroll until it has caught up. */
  const gl = renderer.getContext();
  let fences = gl2;
  const drawn = async () => {
    const mark = fences ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null, t0 = performance.now();
    gl.flush();
    if (!mark) { await frame(); return; }
    do await wait(4); while (fences && gl.clientWaitSync(mark, 0, 0) === gl.TIMEOUT_EXPIRED && (fences = performance.now() - t0 < 3000));   // no answer: not asked again
    gl.deleteSync(mark);
    since = performance.now();
  };

  /* ══ surface textures, drawn once by the graphics card ═══
     r,g = normal · b = grain / cavity · a = large patches     */
  const TEX = {};
  let surfacesDone, lightDone;                     // resolved when these pictures are drawn
  {
    const bake = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false,
      uniforms: { uKind: { value: 0 } },
      vertexShader: VS_QUAD,
      fragmentShader: /* glsl */`
        precision highp float;
        uniform float uKind; varying vec2 vUv;
        float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
        vec2 h22(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
        float vn(vec2 p, vec2 per){
          vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6. - 15.) + 10.);
          return mix(mix(h21(mod(i, per)), h21(mod(i + vec2(1, 0), per)), f.x), mix(h21(mod(i + vec2(0, 1), per)), h21(mod(i + 1., per)), f.x), f.y);
        }
        float vn(vec2 p, float per){ return vn(p, vec2(per)); }
        float fbm(vec2 p, float per){ float s = 0., a = .5; for (int i = 0; i < 5; i++){ s += a*vn(p, per); p *= 2.; per *= 2.; a *= .5; } return s / .97; }
        vec3 wor(vec2 p, float per){  // nearest, second nearest, id
          vec2 i = floor(p), f = fract(p); float d = 9., e = 9., id = 0.;
          for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){
            vec2 g = vec2(float(x), float(y)); vec2 c = mod(i + g, per); vec2 r = g + h22(c) - f; float k = dot(r, r);
            if (k < d){ e = d; d = k; id = h21(c + 7.7); } else if (k < e) e = k;
          }
          return vec3(sqrt(d), sqrt(e), id);
        }
        vec3 surf(vec2 u){   // height, grain, patches
          if (uKind < .5){           // cast steel skin: orange-peel, fine grain, a few pits
            float a = fbm(u*9., 9.), g = vn(u*150., 150.)*.55 + vn(u*256., 256.)*.45;
            vec3 w = wor(u*26., 26.); float pit = smoothstep(.20, .04, w.x) * step(.70, w.z);
            float bump = wor(u*64., 64.).x;
            return vec3(a*1.1 + g*.20 + bump*.16 - pit*.35, .5 + (a - .5)*.5 + (g - .5)*.55 - pit*.45, fbm(u*4. + 3.1, 4.));
          }
          if (uKind < 1.5){          // moulding sand
            float g = vn(u*256., 256.)*.5 + vn(u*170., 170.)*.5; float l = fbm(u*14., 14.);
            vec3 w = wor(u*30., 30.); float pit = smoothstep(.26, .05, w.x)*step(.62, w.z);
            return vec3(g*.42 + l*.75 - pit*.4, g*.75 + l*.35 - pit*.3, fbm(u*5. + 1.7, 5.));
          }
          if (uKind < 2.5){          // worn concrete floor
            float a = fbm(u*7., 7.), g = vn(u*220., 220.);
            vec3 w = wor(u*40., 40.); float pit = smoothstep(.20, .05, w.x)*step(.78, w.z);
            vec3 c = wor(u*3. + fbm(u*12., 12.)*.35, 3.); float crack = smoothstep(.022, .0, c.y - c.x)*smoothstep(.46, .58, fbm(u*5. + 9., 5.));
            return vec3(a*.5 + g*.10 - pit*.30 - crack*.5, .5 + (a - .5)*.8 + (g - .5)*.25 - pit*.4 - crack*.55, fbm(u*3. + 5.3, 3.));
          }
          if (uKind < 3.5){          // rolled / painted plate: light dents, scratches, chips
            float a = vn(u*18., 18.)*.6 + vn(u*46., 46.)*.4;
            float s1 = smoothstep(.80, .97, vn(vec2(u.x*5. + u.y*3., u.y*230.), vec2(5., 230.)));
            float s2 = smoothstep(.82, .97, vn(vec2(u.x*210., u.y*6.), vec2(210., 6.)));
            float g = vn(u*256., 256.);
            float f = fbm(u*10. + 2.2, 10.)*.65 + fbm(u*40., 40.)*.35;
            return vec3(a*.30 - s1*.10 - s2*.08 + g*.05, .55 + (g - .5)*.2 + s1*.25 + s2*.2 + (a - .5)*.2, f);
          }
          float a = fbm(u*12., 12.), b = abs(fbm(u*24. + 4., 24.)*2. - 1.);   // rust and mill scale
          vec3 w = wor(u*20. + a*.6, 20.); float g = vn(u*200., 200.);
          return vec3(a*.7 + b*.45 + g*.16 + w.z*.10, .5 + (a - .5)*.9 + (g - .5)*.4, fbm(u*6. + 8.4, 6.));
        }
        void main(){
          float e = 1. / 512.; vec3 s = surf(vUv);
          float hx = surf(vUv + vec2(e, 0.)).x, hy = surf(vUv + vec2(0., e)).x;
          vec2 n = vec2(s.x - hx, s.x - hy) * 4.5;
          gl_FragColor = vec4(clamp(n*.5 + .5, 0., 1.), clamp(s.y, 0., 1.), clamp((s.z - .5)*1.6 + .5, 0., 1.));
        }`,
    });
    const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const sheets = ['cast', 'sand', 'floor', 'metal', 'rust'].map((name) => {
      const rt = new THREE.WebGLRenderTarget(512, 512, {
        wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true,
        minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: aniso, depthBuffer: false,
      });
      TEX[name] = rt.texture;
      return rt;
    });
    const asked = early(bake, sheets[0]);
    surfacesDone = (async () => {
      await settled(asked);
      for (const [i, rt] of sheets.entries()) {
        rt.scissorTest = true;
        for (let y = 0; y < 512; y += 128) {         // in strips: a slow graphics card must not hold up the page
          bake.uniforms.uKind.value = i; rt.scissor.set(0, y, 512, 128);
          pass(bake, rt); renderer.setRenderTarget(null);
          await drawn();
        }
      }
      bake.dispose();
    })();
  }

  /* ══ materials ═══════════════════════════════════════════
     Standard PBR plus a detail texture projected from three
     sides, so every part has the same grain without seams.    */
  const HEAD = /* glsl */`
    uniform sampler2D tD; uniform vec4 uD; uniform vec3 uSC; uniform vec3 uSA; uniform float uTime;
    uniform mat3 normalMatrix; varying vec3 vP; varying vec3 vN; varying float vE;
    float sq(float x){ return x*x; }
    ${GLSL_HEAT}`;
  function pbr(o) {
    const m = new THREE.MeshStandardMaterial({
      color: o.c ?? 0xffffff, metalness: o.m ?? 0, roughness: o.r ?? 0.8,
      side: o.side ?? THREE.FrontSide, envMapIntensity: o.env ?? 1, clippingPlanes: o.clip ?? null,
      polygonOffset: !!o.push, polygonOffsetFactor: o.push ?? 0, polygonOffsetUnits: o.push ?? 0,
    });
    const u = {
      tD: { value: TEX[o.t ?? 'metal'] },
      uD: { value: new THREE.Vector4(o.s ?? 1, o.b ?? 0.6, o.g ?? 0.35, o.rv ?? 0.25) },   // scale, bump, grain, roughness variation
      uSC: { value: new THREE.Color(o.sc ?? 0x000000) },                                    // stain colour
      uSA: { value: new THREE.Vector3(o.sa ?? 0, o.s0 ?? 0.55, o.s1 ?? 0.75) },             // stain amount and range
      uTime: time, ...(o.u ?? {}),
    };
    m.userData.u = u;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>\nattribute float aE; varying vec3 vP; varying vec3 vN; varying float vE;\n${o.vhead ?? ''}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>\nvP = position; vN = normal; vE = aE;\n${o.vert ?? ''}`);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>\n${HEAD}\n${o.head ?? ''}`)
        .replace('#include <map_fragment>', /* glsl */`
          vec3 tw = pow(abs(normalize(vN + 1e-5)), vec3(5.)); tw /= tw.x + tw.y + tw.z;
          vec3 tp = vP * uD.x;
          vec4 tx = texture2D(tD, tp.zy + .37), ty = texture2D(tD, tp.xz + .11), tz = texture2D(tD, tp.xy);
          vec4 td = tx*tw.x + ty*tw.y + tz*tw.z;
          float stain = max(smoothstep(uSA.y, uSA.z, td.a), smoothstep(.10, .24, vE*(.55 + td.b*.7) + (td.a - .5)*.22)*step(.02, vE)) * uSA.x, rough = 0.;
          diffuseColor.rgb = mix(diffuseColor.rgb, uSC, stain) * mix(1. - uD.z, 1. + uD.z, td.b);
          vec3 glow = vec3(0.); float occ = 1.;
          ${o.body ?? ''}`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(roughness + rough + stain*.25 + (.5 - td.b)*uD.w, .06, 1.);')
        .replace('#include <metalnessmap_fragment>', `float metalnessFactor = metalness * (1. - stain*.7);\n${o.metal ?? ''}`)
        .replace('#include <normal_fragment_maps>', /* glsl */`
          { vec2 bx = tx.rg*2. - 1., by = ty.rg*2. - 1., bz = tz.rg*2. - 1.;
            vec3 pert = vec3(0., bx.y, bx.x)*tw.x + vec3(by.x, 0., by.y)*tw.y + vec3(bz.x, bz.y, 0.)*tw.z;
            pert *= uD.y;
            ${o.bump ?? ''}
            normal = normalize(normal + normalMatrix * pert); }`)
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += glow;')
        .replace('#include <opaque_fragment>', 'outgoingLight *= occ;\n#include <opaque_fragment>');
    };
    m.customProgramCacheKey = () => `p3d-${o.key ?? ''}`;
    return m;
  }

  /* refractory that glows when metal is near it (push: triangles seen edge-on
     are drawn a little deeper, so no bright pixel shows through the wall) */
  const HOT = { head: 'uniform float uHeat;', push: 2 };
  const M = {
    frame: pbr({ c: 0x2a527d, m: 0.15, r: 0.46, t: 'metal', s: 1.3, b: 0.4, g: 0.22, sc: 0x3a2e29, sa: 0.8, s0: 0.80, s1: 0.93 }),
    yellow: pbr({ c: 0xd1920f, m: 0.1, r: 0.48, t: 'metal', s: 1.2, b: 0.4, g: 0.22, sc: 0x3f3027, sa: 0.8, s0: 0.80, s1: 0.94 }),
    steel: pbr({ c: 0x7c838b, m: 0.85, r: 0.42, t: 'metal', s: 2.2, b: 0.5, g: 0.35, sc: 0x4a2c1a, sa: 0.45, s0: 0.6, s1: 0.85 }),
    dark: pbr({ c: 0x34383e, m: 0.7, r: 0.55, t: 'rust', s: 1.6, b: 0.55, g: 0.4, sc: 0x4b2d1c, sa: 0.55, s0: 0.5, s1: 0.8 }),
    rust: pbr({ c: 0x4e3a30, m: 0.45, r: 0.75, t: 'rust', s: 2.4, b: 0.8, g: 0.55, sc: 0x7a3c1a, sa: 0.8, s0: 0.42, s1: 0.7 }),
    copper: pbr({ c: 0xc9743f, m: 1, r: 0.3, t: 'metal', s: 2.5, b: 0.35, g: 0.25, sc: 0x4d2c1c, sa: 0.6, s0: 0.55, s1: 0.85 }),
    mica: pbr({ c: 0xa7a194, r: 0.92, t: 'sand', s: 1.4, b: 0.35, g: 0.25, sc: 0x4b4740, sa: 0.5, s0: 0.5, s1: 0.8 }),
    bakelite: pbr({ c: 0x6f3a1d, r: 0.55, t: 'metal', s: 2, b: 0.4, g: 0.3 }),
    rubber: pbr({ c: 0x17191c, r: 0.72, t: 'metal', s: 3, b: 0.4, g: 0.2 }),
    chrome: pbr({ c: 0xd5dade, m: 1, r: 0.16, t: 'metal', s: 3, b: 0.12, g: 0.08 }),
    cabinet: pbr({ c: 0xcfd6dc, r: 0.42, t: 'metal', s: 2, b: 0.12, g: 0.05 }),
    navy: pbr({ c: 0x12315f, r: 0.4, t: 'metal', s: 2, b: 0.12, g: 0.08 }),
    plastic: pbr({ c: 0x1b1f25, r: 0.5, t: 'metal', s: 3, b: 0.15, g: 0.1 }),
    flask: pbr({ c: 0x56606a, m: 0.55, r: 0.58, t: 'rust', s: 1.5, b: 0.5, g: 0.35, sc: 0x5b3420, sa: 0.75, s0: 0.45, s1: 0.75 }),
    sand: pbr({ c: 0x9b8262, r: 1, t: 'sand', s: 1.8, b: 0.85, g: 0.38, sc: 0x7b6449, sa: 0.6, s0: 0.4, s1: 0.75, env: 0.7, key: 'sand', body: 'glow = diffuseColor.rgb*vec3(.060, .050, .036);' }),
  };

  /* ══ image-based light: a dim workshop with roof lights ══ */
  {
    const s = new THREE.Scene();
    const add = (w, h, d, x, y, z, color, k, side) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: side ?? THREE.FrontSide }));
      m.position.set(x, y, z);
      s.add(m);
    };
    add(24, 11, 18, 0, 4.5, 0, 0x343d4c, 0.62, THREE.BackSide);
    add(24, 0.2, 18, 0, -0.9, 0, 0x4a4642, 0.45);
    for (const x of [-7, 0, 7]) add(1.5, 0.1, 12, x, 9.6, 0, 0xeef4ff, 9);
    add(16, 1.6, 0.1, 0, 5.2, -8.8, 0xa9ccff, 3.2);
    add(0.1, 3.2, 8, -11.8, 4.2, 1, 0xcfe2ff, 4.2);
    add(5, 2.6, 0.1, 5, 5.5, 8.8, 0xfff1dc, 3.4);
    add(3, 1.2, 0.1, -6, 1.2, 8.8, 0xffa04a, 1.6);
    /* An empty map of the right size stands in until the light is drawn, so
       the shaders of all materials can be compiled meanwhile. */
    await pause();
    const pm = new THREE.PMREMGenerator(renderer);
    pm._setSize(256);
    const blank = pm._allocateTargets(), ball = new THREE.Mesh(pm._lodPlanes[0], pm._blurMaterial);
    scene.environment = blank.texture;
    const asked = [...ask(ball, blank, quadCam), ...ask(s, blank)];
    lightDone = (async () => {
      await settled(asked);
      await frame();
      scene.environment = pm.fromScene(s, 0.03).texture;
      await drawn();
      blank.dispose(); pm.dispose();
      s.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
    })();
  }

  const key = new THREE.DirectionalLight(0xfff2e0, 2.9);
  key.castShadow = true;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.012;
  Object.assign(key.shadow.camera, { left: -2.7, right: 2.7, top: 2.9, bottom: -2.7, near: 0.5, far: 16 });
  const KEYDIR = new THREE.Vector3(3.4, 6.6, 4.6);
  scene.add(key, key.target);
  const back = new THREE.DirectionalLight(0x7fb6ff, 1.1);
  scene.add(back, back.target);
  const hotA = new THREE.PointLight(0xff8a35, 0, 6, 2);
  const hotB = new THREE.PointLight(0xff8a35, 0, 6, 2);
  scene.add(hotA, hotB);
  for (const l of [key, back, hotA, hotB]) l.layers.enable(1);

  /* asks the driver to compile the shader of a material before its models exist */
  const dummy = new THREE.Mesh(quadGeo);
  const soon = async (...list) => { for (const m of list) { dummy.material = m; askFor(dummy, hdrOK || m.isMeshDepthMaterial ? small : likeCanvas); await breathe(); } };
  const depth = (o) => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, ...o });   // for shadows

  /* ══ geometry helpers ════════════════════════════════════ */
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  function rbox(w, h, d, r = 0.012) {              // box with rounded edges
    const g = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3);
    r = Math.min(r, w / 2, h / 2, d / 2);
    const P = g.attributes.position.array, N = g.attributes.normal.array, B = [w / 2 - r, h / 2 - r, d / 2 - r];
    const E = new Float32Array(P.length / 3);
    for (let i = 0; i < P.length; i += 3) {
      const n = [0, 1, 2].map((a) => P[i + a] - Math.sign(P[i + a]) / 6);
      const l = Math.hypot(...n);
      for (let a = 0; a < 3; a++) { n[a] /= l; P[i + a] = B[a] * Math.sign(P[i + a]) + n[a] * r; N[i + a] = n[a]; }
      E[i / 3] = 1 - Math.max(Math.abs(n[0]), Math.abs(n[1]), Math.abs(n[2]));
    }
    g.setAttribute('aE', new THREE.BufferAttribute(E, 1));
    return g;
  }
  const cyl = (r, h, n = 24, r2 = r) => new THREE.CylinderGeometry(r2, r, h, n);
  const lathe = (pts, n = 48, start = Math.PI) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n, start);
  function extrude(shape, depth, bevel = 0.008) {
    const g = new THREE.ExtrudeGeometry(shape, { depth: depth - bevel * 2, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 40 });
    g.translate(0, 0, -(depth - bevel * 2) / 2);
    return g;
  }
  const poly = (pts) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; };
  const ibeam = (h, w, l, tf = 0.02, tw = 0.014) => extrude(poly([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, -h / 2 + tf], [tw / 2, -h / 2 + tf], [tw / 2, h / 2 - tf], [w / 2, h / 2 - tf], [w / 2, h / 2], [-w / 2, h / 2], [-w / 2, h / 2 - tf], [-tw / 2, h / 2 - tf], [-tw / 2, -h / 2 + tf], [-w / 2, -h / 2 + tf]]), l, 0.002);
  const tube = (pts, r, n = 40, m = 8, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V3(...p)), closed), n, r, m, closed);

  /* collects many small parts and joins them into one mesh per material */
  class Bag {
    constructor() { this.parts = new Map(); }
    add(mat, geo, pos = [0, 0, 0], rot = [0, 0, 0], scale = 1) {
      const m = new THREE.Matrix4().compose(V3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), Array.isArray(scale) ? V3(...scale) : V3(scale, scale, scale));
      if (!this.parts.has(mat)) this.parts.set(mat, []);
      this.parts.get(mat).push([geo, m]);
      return this;
    }
    /* straight bar of the given section from a to b */
    bar(mat, a, b, w, d = w, r = 0.01) {
      const A = V3(...a), B = V3(...b), g = rbox(w, A.distanceTo(B), d, r);
      const m = new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), B.sub(A).normalize()), V3(1, 1, 1));
      if (!this.parts.has(mat)) this.parts.set(mat, []);
      this.parts.get(mat).push([g, m]);
      return this;
    }
    async build(parent, { cast = true, receive = true } = {}) {
      const out = [];
      for (const [mat, list] of this.parts) {
        const geo = await merge(list), mesh = new THREE.Mesh(geo, mat);
        mesh.castShadow = cast; mesh.receiveShadow = receive;
        parent.add(mesh); out.push(mesh);
      }
      return out;
    }
  }
  async function merge(list) {
    let nv = 0, ni = 0;
    for (const [g] of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), E = new Float32Array(nv), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let v = 0, k = 0;
    const p = V3(), nm = new THREE.Matrix3();
    for (const [g, m] of list) {
      const gp = g.attributes.position, gn = g.attributes.normal, ge = g.attributes.aE, base = v;
      nm.getNormalMatrix(m);
      for (let i = 0; i < gp.count; i++, v++) {
        p.fromBufferAttribute(gp, i).applyMatrix4(m).toArray(P, v * 3);
        p.fromBufferAttribute(gn, i).applyMatrix3(nm).normalize().toArray(N, v * 3);
        if (ge) E[v] = ge.getX(i);
      }
      if (g.index) for (let i = 0; i < g.index.count; i++) I[k++] = base + g.index.getX(i);
      else for (let i = 0; i < gp.count; i++) I[k++] = base + i;
      g.dispose();
      await breathe();
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(P, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    out.setAttribute('aE', new THREE.BufferAttribute(E, 1));
    out.setIndex(new THREE.BufferAttribute(I, 1));
    return out;
  }

  /* ══ parts of the scene ══════════════════════════════════
     At first there are only empty groups. What stands in them is built step
     by step (see SHOTS), so the first picture does not wait for the rest.
     Every part starts the random numbers at its own place and therefore looks
     the same whatever was built before it. */
  const PARTS = {};

  /* ══ the workshop ════════════════════════════════════════ */
  seed = 7;
  const floorMat = pbr({
    key: 'floor', c: 0x55565a, r: 0.8, t: 'floor', s: 0.42, b: 0.5, g: 0.34, rv: 0.4, env: 0.4,
    u: { uAO: { value: [new THREE.Vector4(0, 0, 0.98, 0.98), new THREE.Vector4(LX, 0, 0.95, 0.42), new THREE.Vector4(MX, 0, 1.06, 0.82), new THREE.Vector4(1.3, 0, 0.2, 0.2)] } },
    head: 'uniform vec4 uAO[4];',
    body: /* glsl */`
      vec4 t2 = texture2D(tD, vP.xz*.13 + .4);
      diffuseColor.rgb *= mix(.84, 1.1, t2.a) * mix(.86, 1.08, t2.b);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.060, .054, .050), smoothstep(.62, 1.0, t2.a*.6 + td.a*.5)*.28);
      float lane = smoothstep(.062, .054, abs(vP.z - 1.95)) * smoothstep(.70, .52, td.a + (t2.b - .5)*.5);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .40, .04), lane*.8);
      for (int i = 0; i < 4; i++){ vec2 d = max(abs(vP.xz - uAO[i].xy) - uAO[i].zw, 0.); diffuseColor.rgb *= 1. - .62*exp(-length(d)*5.5); }
      rough = (t2.a - .5)*.25 - lane*.15;`,
  });
  await soon(floorMat, M.frame, depth({ side: THREE.BackSide }), depth({ side: THREE.DoubleSide }));
  {
    const g = new THREE.PlaneGeometry(58, 15);
    g.rotateX(-Math.PI / 2); g.translate(3, 0, 0.6);
    const floor = new THREE.Mesh(g, floorMat);
    floor.receiveShadow = true;
    scene.add(floor);
  }
  const sheet = pbr({ c: 0x4b6076, m: 0.25, r: 0.6, t: 'metal', s: 0.7, b: 0.3, g: 0.3, sc: 0x3a2519, sa: 0.55, s0: 0.62, s1: 0.85, env: 0.7 });
  const wall = pbr({ c: 0x8a8f92, r: 0.9, t: 'floor', s: 0.5, b: 0.4, g: 0.3, sc: 0x4a4745, sa: 0.4, s0: 0.5, s1: 0.95, env: 0.6 });
  const steelwork = pbr({ c: 0x3b4d61, m: 0.35, r: 0.6, t: 'metal', s: 1, b: 0.4, g: 0.3, sc: 0x35241a, sa: 0.7, s0: 0.58, s1: 0.8 });
  {
    const b = new Bag();
    b.add(wall, new THREE.BoxGeometry(58, 1.25, 0.2), [3, 0.62, -6.2]);
    // corrugated cladding below and above the window band
    const corr = (y0, y1) => {
      const g = new THREE.PlaneGeometry(58, y1 - y0, 1160, 1), P = g.attributes.position.array, N = g.attributes.normal.array;
      for (let i = 0; i < P.length; i += 3) { const a = P[i] * TAU / 0.2; P[i + 2] = Math.sin(a) * 0.022; const s = -Math.cos(a) * 0.022 * TAU / 0.2, l = Math.hypot(s, 1); N[i] = s / l; N[i + 1] = 0; N[i + 2] = 1 / l; }
      b.add(sheet, g, [3, (y0 + y1) / 2, -6.15]);
    };
    corr(1.25, 2.9); await breathe(); corr(4.5, 8); await breathe();
    const cols = [-15, -9.6, -3.7, 3.4, 10.4, 16.4, 22.4, 28];
    for (const x of cols) {
      b.add(steelwork, ibeam(0.34, 0.26, 6.6, 0.022, 0.016), [x, 3.3, -5.65], [Math.PI / 2, 0, 0]);
      b.add(steelwork, rbox(0.5, 0.05, 0.55), [x, 0.03, -5.65]);
      b.bar(steelwork, [x, 4.75, -5.5], [x, 5.15, -4.95], 0.12, 0.2);
      await breathe();
    }
    b.add(M.yellow, ibeam(0.52, 0.28, 54, 0.026, 0.018), [4, 5.42, -4.95], [0, Math.PI / 2, 0]);
    for (let x = -20; x < 30; x += 0.92) b.add(steelwork, new THREE.BoxGeometry(0.035, 1.6, 0.05), [x, 3.7, -6.08]);
    for (const y of [2.92, 3.7, 4.48]) b.add(steelwork, new THREE.BoxGeometry(58, 0.06, 0.07), [3, y, -6.07]);
    await b.build(scene, { cast: false });
    // dusty window panes with evening light behind them
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(58, 1.6), new THREE.ShaderMaterial({
      uniforms: { uN: { value: TEX.floor } },
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
      fragmentShader: /* glsl */`
        uniform sampler2D uN; varying vec3 vW;
        void main(){
          vec2 id = floor(vec2((vW.x + 20.)/.92, (vW.y - 2.92)/.78)); float h = fract(sin(dot(id, vec2(12.99, 78.2)))*43758.5);
          vec4 n = texture2D(uN, vW.xy*.22 + h);
          vec3 c = mix(vec3(.085, .15, .27), vec3(.22, .34, .52), smoothstep(2.9, 4.5, vW.y)) * mix(.55, 1.1, h) * mix(.6, 1.15, n.a*.7 + n.b*.3);
          gl_FragColor = vec4(c, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    glass.position.set(3, 3.7, -6.12);
    scene.add(glass);
  }
  {
    // things standing in the background: moulding boxes, sand heap, gas cylinders, power panel, scrap skip
    const b = new Bag();
    const box = (x, y, z, w, h, d, ry = 0) => {
      const c = Math.cos(ry), s = Math.sin(ry), at = (u, v, t) => [x + u * c + t * s, y + v, z - u * s + t * c];
      b.add(M.flask, rbox(w, h, 0.03), at(0, 0, d / 2), [0, ry, 0]).add(M.flask, rbox(w, h, 0.03), at(0, 0, -d / 2), [0, ry, 0]);
      b.add(M.flask, rbox(0.03, h, d), at(w / 2, 0, 0), [0, ry, 0]).add(M.flask, rbox(0.03, h, d), at(-w / 2, 0, 0), [0, ry, 0]);
      for (const v of [-h / 2 + 0.02, h / 2 - 0.02]) b.add(M.flask, rbox(w + 0.1, 0.035, 0.06), at(0, v, d / 2 + 0.03), [0, ry, 0]);
      b.add(M.sand, new THREE.BoxGeometry(w - 0.04, h - 0.03, d - 0.04), at(0, 0, 0), [0, ry, 0]);
    };
    [[4.6, 0.2, -3.7, 1.5, 0.36, 1.1, 0.06], [4.64, 0.58, -3.7, 1.5, 0.36, 1.1, 0.02], [4.55, 0.96, -3.68, 1.5, 0.36, 1.1, 0.09], [11.2, 0.2, -3.4, 1.4, 0.36, 1, -0.15], [11.15, 0.58, -3.4, 1.4, 0.36, 1, -0.1], [6.3, 0.2, -4.2, 1.2, 0.36, 1, 0.1]].forEach((a) => box(...a));
    await breathe();
    const heap = new THREE.SphereGeometry(1, 48, 24, 0, TAU, 0, Math.PI / 2), hp = heap.attributes.position;
    for (let i = 0; i < hp.count; i++) { const x = hp.getX(i), z = hp.getZ(i), r = Math.hypot(x, z), n = 1 + 0.08 * Math.sin(x * 9 + z * 4) + 0.06 * Math.sin(z * 13 - x * 5); hp.setXYZ(i, x * 1.5 * n, Math.pow(1 - Math.min(1, r), 0.85) * 0.95 * n, z * 1.05 * n); }
    heap.computeVertexNormals();
    b.add(M.sand, heap, [9.0, 0, -4.3]);
    for (const [x, z] of [[MX + 1.72, -1.15], [MX + 1.98, -1.05]]) {
      b.add(M.rubber, lathe([[0, 0], [0.108, 0], [0.112, 0.02], [0.112, 1.18], [0.10, 1.26], [0.065, 1.34], [0.042, 1.38], [0.04, 1.42]], 28), [x, 0, z]);
      b.add(M.steel, lathe([[0.034, 1.40], [0.036, 1.47], [0.02, 1.48], [0.02, 1.53], [0, 1.53]], 16), [x, 0, z]);
    }
    b.add(M.dark, rbox(0.62, 0.05, 0.06), [MX + 1.86, 0.85, -0.97]);
    // induction power panel behind the furnace
    b.add(M.cabinet, rbox(1.5, 2.0, 0.7, 0.02), [-2.55, 1.05, -3.6]).add(M.navy, rbox(1.52, 0.16, 0.72, 0.02), [-2.55, 1.98, -3.6]).add(M.plastic, rbox(1.52, 0.1, 0.72), [-2.55, 0.05, -3.6]);
    for (const x of [-2.92, -2.18]) b.add(M.plastic, rbox(0.03, 0.18, 0.03), [x + 0.28, 1.1, -3.23]).add(M.plastic, rbox(0.44, 0.26, 0.02), [x, 1.6, -3.245]);
    b.add(M.dark, rbox(0.012, 1.75, 0.012), [-2.55, 0.98, -3.245]);
    await breathe();
    // scrap skip
    for (const s of [-1, 1]) b.add(M.yellow, rbox(1.3, 0.62, 0.03), [2.5, 0.42, -2.7 + s * 0.42]).add(M.yellow, rbox(0.03, 0.62, 0.84), [2.5 + s * 0.65, 0.42, -2.7]);
    b.add(M.yellow, rbox(1.36, 0.05, 0.06), [2.5, 0.74, -2.26]).add(M.dark, rbox(1.2, 0.08, 0.7), [2.5, 0.08, -2.7]);
    for (let i = 0; i < 26; i++) b.add(M.rust, i % 3 ? rbox(rr(0.12, 0.34), rr(0.02, 0.07), rr(0.06, 0.16), 0.006) : cyl(0.018, rr(0.25, 0.5), 8), [2.5 + rr(-0.5, 0.5), 0.68 + rr(-0.05, 0.12), -2.7 + rr(-0.3, 0.3)], [rr(-0.7, 0.7), rr(0, 6), rr(-0.7, 0.7)]);
    await b.build(scene);
    const led = (x, y, c) => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.022, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(2.2) })); m.position.set(x, y, -3.232); scene.add(m); };
    led(-3.02, 1.38, 0x22ff66); led(-2.92, 1.38, 0xffb020); led(-2.28, 1.38, 0x22ff66);
  }

  /* ══ molten metal ════════════════════════════════════════
     A level surface that is cut to the inside of its vessel, so
     it stays horizontal when the furnace or the ladle tilts.   */
  const NOISE = TEX.cast;
  function liquid(kind) {                          // kind 0: furnace crucible · 1: ladle
    const mat = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: { uInv: { value: new THREE.Matrix4() }, uN: { value: NOISE }, uTime: time, uTemp: { value: 1 }, uSlag: { value: 0.4 }, uPull: { value: 0 }, uC: { value: new THREE.Vector2() } },
      vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: /* glsl */`
        uniform mat4 uInv; uniform sampler2D uN; uniform float uTime, uTemp, uSlag, uPull; uniform vec2 uC; varying vec3 vW;
        ${GLSL_HEAT}
        void main(){
          vec3 l = (uInv * vec4(vW, 1.)).xyz; float r = length(l.xz), edge;
          ${kind === 0 ? /* glsl */`
          float R = l.y > 1.62 ? .40 + (l.y - 1.62)*.35 : mix(.355, .40, clamp((l.y - .62) / .35, 0., 1.));
          bool spout = l.x > .30 && l.x < .955 && abs(l.z) < .098 && l.y > 1.632 - (l.x - .4)*.02 && l.y < 1.76;
          if ((r > R || l.y < .62 || l.y > 1.72) && !spout) discard;
          edge = spout ? .098 - abs(l.z) : R - r;` : /* glsl */`
          float ph = atan(l.z, l.x), lip = .085*exp(-ph*ph/.09)*smoothstep(.12, .385, l.y);
          float R = mix(.315, .385, clamp((l.y + .43) / .80, 0., 1.)) + lip;
          if (r > R || l.y < -.43 || l.y > .40) discard;
          edge = R - r;`}
          vec2 p = vW.xz - uC;
          vec2 flow = vec2(uTime*.11*uPull, 0.) - p*sin(uTime*.35)*.04;
          vec4 a = texture2D(uN, p*.55 - flow + uTime*vec2(.006, .004)), b = texture2D(uN, p*1.35 - flow*1.6 + (a.ba - .5)*.35 - uTime*.012);
          float n = a.a*.62 + b.a*.38;
          float slag = smoothstep(.60 - uSlag*.18, .70 - uSlag*.18, n + smoothstep(.07, .0, edge)*.22);
          float ripple = texture2D(uN, p*3.1 + (b.rg - .5)*.25 + uTime*vec2(.05, -.03)*(1. + uPull*2.)).b;
          float t = uTemp * (mix(.80, 1.0, ripple) - slag*(.36 + .20*b.b) - smoothstep(.03, .0, edge)*.12);
          vec3 c = heat(t);
          float crack = smoothstep(.05, .0, abs(n - .66 + uSlag*.18))*slag;
          c += heat(uTemp)*crack*.35;
          gl_FragColor = vec4(c, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const g = new THREE.PlaneGeometry(2.1, 1.2); g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, mat);
    m.visible = false;
    scene.add(m);
    return m;
  }

  /* falling stream: follows the parabola of free fall and gets thinner as it speeds up */
  function stream(radius, v0) {
    const A = 12, S = 44, P = [], I = [];
    for (let i = 0; i <= S; i++) for (let a = 0; a <= A; a++) P.push(Math.cos(a / A * TAU), Math.sin(a / A * TAU), Math.pow(i / S, 1.7));
    for (let i = 0; i < S; i++) for (let a = 0; a < A; a++) { const o = i * (A + 1) + a; I.push(o, o + A + 1, o + 1, o + 1, o + A + 1, o + A + 2); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: { uA: { value: V3(0, 0, 0) }, uV: { value: v0 }, uH: { value: 1 }, uR: { value: radius }, uSpan: { value: new THREE.Vector2(0, 1) }, uTime: time, uN: { value: NOISE } },
      vertexShader: /* glsl */`
        uniform vec3 uA; uniform float uV, uH, uR, uTime; varying float vS; varying vec2 vQ; varying vec3 vNv, vVv;
        void main(){
          float s = position.z, y = s*uH, t = sqrt(2.*y/9.81), vy = 9.81*t;
          vec3 c = uA + vec3(uV*t, -y, 0.);
          vec3 T = normalize(vec3(uV, -vy, 0.)), B = vec3(0., 0., 1.), N = cross(B, T);
          float r = uR * sqrt(uV / length(vec2(uV, vy))) * 1.25;
          r *= 1. + (.10*sin(y*34. - uTime*26.) + .08*sin(y*61. - uTime*41. + position.x*2.)) * smoothstep(.05, .5, s);
          vec3 d = N*position.x*mix(.55, 1., smoothstep(0., .25, s)) + B*position.y*mix(2.1, 1., smoothstep(0., .35, s));
          vec4 mv = viewMatrix * vec4(c + d*r, 1.);
          vS = s; vQ = vec2(atan(position.y, position.x)*.3, y - uTime*2.6);
          vNv = normalize((viewMatrix * vec4(d, 0.)).xyz); vVv = -mv.xyz;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */`
        uniform vec2 uSpan; uniform sampler2D uN; varying float vS; varying vec2 vQ; varying vec3 vNv, vVv;
        ${GLSL_HEAT}
        void main(){
          if (vS < uSpan.x || vS > uSpan.y) discard;
          float f = abs(dot(normalize(vNv), normalize(vVv)));
          float n = texture2D(uN, vQ*vec2(1.2, .55)).b;
          gl_FragColor = vec4(heat(.76 + .16*f + (n - .5)*.36), 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    m.frustumCulled = false; m.visible = false;
    scene.add(m);
    return m;
  }

  /* ══ induction furnace ═══════════════════════════════════ */
  const furnace = new THREE.Group();               // fixed stand
  const tilt = new THREE.Group();                  // body, turns about the spout tip
  tilt.position.set(LIP[0], LIP[1], 0);
  const body = new THREE.Group();
  body.position.set(-LIP[0], -LIP[1], 0);
  tilt.add(body); furnace.add(tilt); scene.add(furnace);
  const fHeat = { value: 0 };
  const rams = [];                                 // hydraulic tilting cylinders
  PARTS.furnace = async () => {
    const hotRef = pbr({ ...HOT, key: 'refractory', c: 0x968d80, r: 0.95, t: 'sand', s: 1.6, b: 0.7, g: 0.4, sc: 0x2f2a27, sa: 0.75, s0: 0.42, s1: 0.75, side: THREE.DoubleSide,
      u: { uHeat: fHeat },
      body: 'float rad = length(vP.xz); float hh = max(smoothstep(.56, .40, rad), smoothstep(.13, .07, abs(vP.z))*step(.3, vP.x)*smoothstep(1.72, 1.64, vP.y)); glow = heat(uHeat*hh*(.42 + .24*td.b)) * smoothstep(0., .25, uHeat*hh);' });
    const crucible = pbr({ ...HOT, key: 'crucible', c: 0x6d655c, r: 0.95, t: 'sand', s: 1.6, b: 0.8, g: 0.45, sc: 0x1c1a19, sa: 0.8, s0: 0.35, s1: 0.7, side: THREE.DoubleSide,
      u: { uHeat: fHeat },
      body: 'diffuseColor.rgb *= mix(.25, 1., smoothstep(.9, 1.65, vP.y)); glow = heat(uHeat*(.34 + .20*td.b + .20*smoothstep(1.7, 1.25, vP.y))) * smoothstep(0., .2, uHeat);' });
    await soon(hotRef, crucible);
    {
      const s = new Bag();
      s.add(M.dark, rbox(2.0, 0.14, 2.02, 0.02), [0.02, 0.07, 0]);
      for (const z of [-0.88, 0.88]) {
        s.add(M.frame, rbox(0.17, 1.46, 0.11, 0.012), [LIP[0], 0.86, z]).add(M.frame, rbox(0.24, 0.24, 0.13, 0.03), [LIP[0], LIP[1], z]);
        s.bar(M.frame, [LIP[0] - 0.05, 1.42, z], [-0.55, 0.2, z], 0.11, 0.09).add(M.frame, rbox(1.75, 0.12, 0.13), [0.05, 0.2, z]);
        s.add(M.steel, cyl(0.075, 0.2, 28), [LIP[0], LIP[1], z], [Math.PI / 2, 0, 0]);
        s.add(M.dark, cyl(0.045, 0.24, 6), [LIP[0], LIP[1], z], [Math.PI / 2, 0, 0]);
        for (const x of [-0.7, -0.3, 0.45, 0.78]) s.add(M.steel, cyl(0.02, 0.03, 6), [x, 0.275, z]);
        s.add(M.dark, rbox(0.16, 0.14, 0.1), [0.2, 0.3, z * 0.8]);
      }
      await s.build(furnace);

      const b = new Bag();
      b.add(M.frame, rbox(1.46, 0.13, 1.46, 0.02), [0, 0.43, 0]).add(M.mica, rbox(1.38, 0.08, 1.38), [0, 0.53, 0]);
      for (const x of [-0.675, 0.675]) for (const z of [-0.675, 0.675]) b.add(M.frame, rbox(0.11, 1.16, 0.11, 0.014), [x, 1.0, z]);
      for (const z of [-0.68, 0.68]) for (const y of [0.56, 1.44]) b.add(M.frame, rbox(1.3, 0.07, 0.05), [0, y, z]);
      b.add(M.frame, rbox(1.26, 0.98, 0.03), [0, 1.0, -0.69]).add(M.frame, rbox(0.03, 0.98, 1.26), [-0.69, 1.0, 0]);
      await breathe();
      // top plate with the furnace mouth
      const top = poly([[-0.73, -0.68], [-0.68, -0.73], [0.68, -0.73], [0.73, -0.68], [0.73, 0.68], [0.68, 0.73], [-0.68, 0.73], [-0.73, 0.68]]);
      const hole = new THREE.Path(); hole.absarc(0, 0, 0.555, 0, TAU, true); top.holes.push(hole);
      b.add(M.frame, extrude(top, 0.13, 0.012), [0, 1.535, 0], [Math.PI / 2, 0, 0]);
      for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * TAU; b.add(M.steel, cyl(0.017, 0.028, 6), [Math.cos(a) * 0.625, 1.612, Math.sin(a) * 0.625]); }
      for (const x of [-0.6, 0.6]) for (const z of [-0.6, 0.6]) b.add(M.steel, cyl(0.026, 0.034, 6), [x, 1.614, z]);
      for (const z of [-0.78, 0.78]) b.add(M.frame, rbox(0.62, 0.2, 0.05), [0.68, 1.55, z]).add(M.frame, rbox(0.12, 0.2, 0.14), [0.42, 1.52, z * 0.93]);
      await breathe();
      // water-cooled copper coil and its clamping bars
      const helix = new THREE.Curve();
      helix.getPoint = (t, o = V3(0, 0, 0)) => { const a = t * TAU * 9; return o.set(Math.cos(a) * 0.61, 0.62 + t * 0.80, Math.sin(a) * 0.61); };
      b.add(M.copper, new THREE.TubeGeometry(helix, 330, 0.031, 10));
      b.add(M.copper, tube([[0.61, 1.42, 0], [0.55, 1.44, -0.3], [0.3, 1.42, -0.6], [0.2, 1.4, -0.82]], 0.031, 24, 10)).add(M.copper, tube([[0.61, 0.62, 0], [0.56, 0.60, -0.3], [0.1, 0.62, -0.62], [0, 0.64, -0.82]], 0.031, 24, 10));
      await breathe();
      b.add(M.mica, new THREE.CylinderGeometry(0.565, 0.565, 0.96, 56, 1, true), [0, 1.03, 0]);
      for (let i = 0; i < 8; i++) {
        const a = (i + 0.5) / 8 * TAU, c = Math.cos(a), d = Math.sin(a);
        b.add(M.bakelite, rbox(0.045, 0.94, 0.075, 0.006), [c * 0.665, 1.02, d * 0.665], [0, -a, 0]);
        for (let k = 0; k < 9; k++) b.add(M.steel, cyl(0.010, 0.02, 6), [c * 0.692, 0.665 + k * 0.0889, d * 0.692], [0, -a, Math.PI / 2]);
      }
      await b.build(body);

      const h = new Bag();
      h.add(hotRef, lathe([[0.555, 1.50], [0.552, 1.655], [0.535, 1.685], [0.50, 1.70], [0.455, 1.70], [0.425, 1.69], [0.408, 1.665], [0.40, 1.62]], 72));
      // spout: a lined trough
      const u = poly([[-0.17, -0.10], [0.17, -0.10], [0.17, 0.10], [0.105, 0.10], [0.092, 0.03], [0.05, 0.012], [-0.05, 0.012], [-0.092, 0.03], [-0.105, 0.10], [-0.17, 0.10]]);
      h.add(hotRef, extrude(u, 0.52, 0.006), [0.69, 1.618, 0], [0, Math.PI / 2, 0]);
      await h.build(body);
      const sp = new Bag();
      sp.add(M.dark, rbox(0.5, 0.02, 0.37), [0.69, 1.51, 0]).add(M.dark, rbox(0.5, 0.19, 0.018), [0.69, 1.60, 0.182]).add(M.dark, rbox(0.5, 0.19, 0.018), [0.69, 1.60, -0.182]);
      await sp.build(body);
      const c = new THREE.Mesh(lathe([[0, 0.60], [0.30, 0.60], [0.345, 0.615], [0.356, 0.66], [0.40, 0.97], [0.40, 1.625]], 56), crucible);
      c.receiveShadow = true;
      body.add(c);
    }
    for (const z of [-0.7, 0.7]) {
      const g = new THREE.Group(), barrel = new THREE.Mesh(cyl(0.062, 0.62, 20), M.yellow), rod = new THREE.Mesh(cyl(0.034, 0.95, 16), M.chrome), cap = new THREE.Mesh(cyl(0.07, 0.05, 20), M.dark);
      barrel.position.y = 0.33; cap.position.y = 0.64;
      [barrel, rod, cap].forEach((m) => { m.castShadow = m.receiveShadow = true; g.add(m); });
      g.position.set(0.2, 0.34, z); g.userData = { rod, z };
      furnace.add(g); rams.push(g);
    }
  };
  const bath = liquid(0), tapStream = stream(0.052, 0.62);

  /* ══ scrap and lifting magnet ════════════════════════════ */
  const scraps = [], magnet = new THREE.Group(); scene.add(magnet);
  PARTS.charge = async () => {
    seed = 481224383;
    const L = poly([[0, 0], [0.075, 0], [0.075, 0.009], [0.009, 0.009], [0.009, 0.075], [0, 0.075]]);
    const U = poly([[0, 0], [0.10, 0], [0.10, 0.05], [0.092, 0.05], [0.092, 0.008], [0.008, 0.008], [0.008, 0.05], [0, 0.05]]);
    const bent = new THREE.Shape(); bent.absarc(0, 0, 0.11, 0.2, 2.3, false); bent.absarc(0, 0, 0.098, 2.3, 0.2, true);
    const kinds = [
      () => extrude(poly([[-0.13, -0.07], [0.10, -0.085], [0.14, 0.05], [-0.02, 0.085], [-0.12, 0.05]]), rr(0.014, 0.026), 0.003),
      () => { const g = extrude(L, rr(0.2, 0.3), 0.001); g.translate(-0.03, -0.03, 0); return g; },
      () => { const g = cyl(rr(0.011, 0.018), rr(0.24, 0.36), 10); g.rotateX(Math.PI / 2); return g; },
      () => lathe([[0.038, -0.07], [0.048, -0.07], [0.048, 0.07], [0.038, 0.07], [0.038, -0.07]], 20),
      () => { const g = extrude(U, rr(0.16, 0.26), 0.001); g.translate(-0.05, -0.025, 0); return g; },
      () => rbox(rr(0.08, 0.13), rr(0.05, 0.08), rr(0.09, 0.14), 0.008),
      () => { const g = extrude(bent, rr(0.05, 0.09), 0.001); g.translate(0, -0.07, 0); return g; },
      () => cyl(0.052, 0.022, 20),
    ];
    const n = 34;
    for (let i = 0; i < n; i++) {
      const h = i / (n - 1), heat = { value: 0 };
      const mat = pbr({ key: 'scrap', c: [0x4e3a30, 0x565b61, 0x43372f, 0x60504a][i % 4], m: 0.55, r: 0.66, t: 'rust', s: 3.2, b: 0.6, g: 0.5, sc: 0x74391a, sa: 0.75, s0: 0.45, s1: 0.75, u: { uHeat: heat }, head: 'uniform float uHeat;',
        body: 'float ht = uHeat*(.86 + .24*td.b); glow = heat(ht)*smoothstep(.02, .3, uHeat); diffuseColor.rgb *= 1. - .6*smoothstep(0., .4, uHeat);' });
      const m = new THREE.Mesh(kinds[(i * 5 + (i >> 2)) % 8](), mat);
      m.castShadow = m.receiveShadow = true;
      const a = i * 2.4 + rr(-0.5, 0.5), r = Math.sqrt(rnd()) * 0.27 * (1 - 0.2 * h), up = i > n - 7 ? rr(0.5, 1.1) : rr(-0.5, 0.5);
      m.userData = {
        h, heat,
        to: V3(Math.cos(a) * r, lerp(0.95, 1.63, Math.pow(h, 0.8)) + (i > n - 7 ? 0.05 : 0), Math.sin(a) * r),
        qTo: new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2 + up, rr(0, 6), rr(-0.4, 0.4))),
        from: V3(Math.cos(a) * r * 1.25, -0.03 - (1 - h) * 0.02 - (i % 5) * 0.052, Math.sin(a) * r * 1.25),
        qFrom: new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2 + rr(-0.9, 0.9), rr(0, 6), rr(-0.8, 0.8))),
        delay: (4 - (i % 5)) * 0.07 + rnd() * 0.05,
      };
      furnace.add(m); scraps.push(m);
      if (i === 0) await soon(mat);
      await breathe();
    }
    await magnetParts(); await heapParts(); await spoonParts();
  };
  const linkGeo = async (n, r = 0.021, t = 0.006) => {   // chain hanging down from the origin
    const b = [];
    for (let i = 0; i < n; i++) b.push([new THREE.TorusGeometry(r, t, 6, 12), new THREE.Matrix4().compose(V3(0, -i * r * 2.35, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, i % 2 ? Math.PI / 2 : 0, 0)), V3(0.85, 1.42, 1))]);
    return merge(b);
  };
  const chainBetween = async (bag, a, b) => {      // chain in a straight line from a to b
    const A = V3(...a), B = V3(...b), n = Math.max(2, Math.round(A.distanceTo(B) / 0.0494)), rot = new THREE.Quaternion().setFromUnitVectors(V3(0, -1, 0), B.clone().sub(A).normalize());
    bag.add(M.steel, await linkGeo(n), a, new THREE.Euler().setFromQuaternion(rot).toArray().slice(0, 3), [1, A.distanceTo(B) / (n * 0.0494), 1]);
  };
  const magnetParts = async () => {
    const b = new Bag();
    b.add(M.dark, lathe([[0, 0], [0.10, 0], [0.10, 0.012], [0.30, 0.012], [0.30, 0], [0.40, 0], [0.415, 0.015], [0.415, 0.17], [0.40, 0.19], [0.30, 0.205], [0.12, 0.235], [0, 0.24]], 56));
    b.add(M.yellow, lathe([[0.416, 0.06], [0.424, 0.065], [0.424, 0.115], [0.416, 0.12]], 56));
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.add(M.dark, rbox(0.26, 0.035, 0.022, 0.006), [Math.cos(a) * 0.26, 0.222, Math.sin(a) * 0.26], [0, -a, -0.13]).add(M.steel, cyl(0.013, 0.02, 6), [Math.cos(a + 0.26) * 0.36, 0.2, Math.sin(a + 0.26) * 0.36]); }
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.5, x = Math.cos(a) * 0.3, z = Math.sin(a) * 0.3; b.add(M.steel, new THREE.TorusGeometry(0.035, 0.011, 8, 16), [x, 0.25, z], [0, -a, 0]); await chainBetween(b, [x, 0.28, z], [x * 0.06, 0.78, z * 0.06]); await breathe(); }
    b.add(M.steel, new THREE.TorusGeometry(0.055, 0.013, 8, 20), [0, 0.83, 0]);
    b.add(M.rubber, tube([[0, 0.23, 0], [0.05, 0.4, -0.1], [0.12, 0.8, -0.12], [0.1, 1.4, -0.1], [0.12, 3.4, -0.1]], 0.014, 40, 8));
    await b.build(magnet);
  };

  /* ══ overhead crane ══════════════════════════════════════ */
  const crane = new THREE.Group(), hook = new THREE.Group(); scene.add(crane, hook);
  const ropes = [];
  PARTS.crane = async () => {
    const b = new Bag();
    for (const x of [-0.42, 0.42]) b.add(M.yellow, rbox(0.26, 0.5, 9.6, 0.015), [x, 5.75, 0.1]);
    b.add(M.dark, rbox(0.95, 0.22, 0.8), [0, 6.05, 0]).add(M.steel, cyl(0.16, 0.7, 24), [0, 6.2, 0], [Math.PI / 2, 0, 0]);
    await b.build(crane, { cast: false });
    const stripes = document.createElement('canvas'); stripes.width = stripes.height = 64;
    const g = stripes.getContext('2d'); g.fillStyle = '#e2a516'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#17181a';
    for (let i = -64; i < 128; i += 32) { g.beginPath(); g.moveTo(i, 64); g.lineTo(i + 16, 64); g.lineTo(i + 80, 0); g.lineTo(i + 64, 0); g.fill(); }
    const st = new THREE.CanvasTexture(stripes); st.colorSpace = THREE.SRGBColorSpace; st.anisotropy = 4;
    const sm = new THREE.MeshStandardMaterial({ map: st, roughness: 0.5, metalness: 0.1 });
    for (const z of [-0.075, 0.075]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.34, 0.02), sm); m.position.set(0, 0.42, z); m.castShadow = true; hook.add(m); }
    const h = new Bag();
    h.add(M.dark, cyl(0.12, 0.05, 28), [0, 0.46, 0.03], [Math.PI / 2, 0, 0]).add(M.dark, cyl(0.12, 0.05, 28), [0, 0.46, -0.03], [Math.PI / 2, 0, 0]).add(M.steel, cyl(0.03, 0.2, 16), [0, 0.46, 0], [Math.PI / 2, 0, 0]);
    h.add(M.dark, rbox(0.14, 0.07, 0.17, 0.02), [0, 0.235, 0]).add(M.steel, cyl(0.026, 0.1, 16), [0, 0.18, 0]);
    h.add(M.dark, tube([[0, 0.17, 0], [0, 0.11, 0], [0.038, 0.06, 0], [0.056, 0.005, 0], [0.03, -0.045, 0], [-0.02, -0.052, 0], [-0.058, -0.02, 0], [-0.066, 0.03, 0]], 0.021, 40, 12));
    await h.build(hook);
    for (const [x, z] of [[-0.1, -0.03], [0.1, -0.03], [-0.1, 0.03], [0.1, 0.03]]) { const r = new THREE.Mesh(cyl(0.0075, 1, 6), M.dark); r.position.set(x, 0, z); hook.add(r); ropes.push(r); }
  };

  /* ══ ladle ═══════════════════════════════════════════════ */
  const ladle = new THREE.Group(), pot = new THREE.Group(), LADLELIP = [0.545, 0.385];
  const lHeat = { value: 0 };
  ladle.add(pot); scene.add(ladle);
  PARTS.ladle = async () => {
    const lip = (g) => {                            // pull the rim outwards into a pouring lip
      const P = g.attributes.position;
      for (let i = 0; i < P.count; i++) {
        const x = P.getX(i), y = P.getY(i), z = P.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x), t = clamp((y - 0.12) / 0.265);
        const k = 1 + 0.085 * Math.exp(-a * a / 0.09) * t * t * (3 - 2 * t) / (r || 1);
        P.setXYZ(i, x * k, y, z * k);
      }
      g.computeVertexNormals();
      return g;
    };
    const shell = pbr({ c: 0x3d3a39, m: 0.6, r: 0.6, t: 'rust', s: 1.8, b: 0.6, g: 0.45, sc: 0x4c3326, sa: 0.6, s0: 0.45, s1: 0.75 });
    const lining = pbr({ ...HOT, key: 'lining', c: 0x8f8578, r: 0.95, t: 'sand', s: 1.8, b: 0.75, g: 0.4, sc: 0x2a2522, sa: 0.8, s0: 0.38, s1: 0.7, side: THREE.DoubleSide, u: { uHeat: lHeat },
      body: 'float lr = length(vP.xz); float hh = smoothstep(.47, .37, lr)*.9 + .1; glow = heat(uHeat*hh*(.56 + .26*td.b)) * smoothstep(0., .25, uHeat*hh);' });
    await soon(lining);
    const b = new Bag();
    b.add(shell, lip(lathe([[0, -0.50], [0.33, -0.50], [0.372, -0.492], [0.39, -0.47], [0.395, -0.44], [0.41, -0.3], [0.425, -0.1], [0.44, 0.1], [0.452, 0.27], [0.457, 0.35], [0.470, 0.352], [0.484, 0.356], [0.488, 0.366], [0.484, 0.378], [0.470, 0.383], [0.44, 0.384]], 84)));
    b.add(lining, lip(lathe([[0.446, 0.378], [0.440, 0.396], [0.425, 0.405], [0.405, 0.403], [0.390, 0.388], [0.384, 0.36], [0.372, 0.2], [0.355, 0], [0.335, -0.22], [0.318, -0.40], [0.30, -0.428], [0, -0.43]], 84)));
    await breathe();
    for (const [y, r] of [[-0.30, 0.412], [0.17, 0.447]]) b.add(shell, lathe([[r - 0.005, y - 0.03], [r + 0.014, y - 0.028], [r + 0.017, y], [r + 0.014, y + 0.028], [r - 0.005, y + 0.03]], 64));
    for (const s of [-1, 1]) b.add(shell, rbox(0.26, 0.24, 0.07, 0.02), [0, 0.02, s * 0.455]).add(M.steel, cyl(0.052, 0.17, 24), [0, 0, s * 0.545], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + 0.3; b.add(shell, cyl(0.013, 0.03, 8), [Math.cos(a) * 0.463, 0.17, Math.sin(a) * 0.463], [0, -a, Math.PI / 2]); }
    await b.build(pot);
    const h = new Bag();                            // bail, cross beam, gear box with hand wheel
    for (const s of [-1, 1]) h.add(M.yellow, rbox(0.085, 1.06, 0.034, 0.008), [0, 0.42, s * 0.60]).add(M.steel, cyl(0.075, 0.05, 24), [0, 0, s * 0.60], [Math.PI / 2, 0, 0]).add(M.dark, cyl(0.03, 0.09, 6), [0, 0, s * 0.62], [Math.PI / 2, 0, 0]);
    h.add(M.yellow, rbox(0.12, 0.13, 1.30, 0.012), [0, 0.95, 0]).add(M.steel, rbox(0.055, 0.15, 0.13, 0.02), [0, 1.03, 0]).add(M.steel, new THREE.TorusGeometry(0.052, 0.015, 10, 24), [0, 1.10, 0], [0, 0, 0]);
    h.add(M.frame, rbox(0.17, 0.25, 0.10, 0.02), [0, -0.02, 0.69]).add(M.steel, cyl(0.018, 0.12, 12), [0, -0.06, 0.78], [Math.PI / 2, 0, 0]);
    h.add(M.dark, new THREE.TorusGeometry(0.155, 0.0125, 10, 40), [0, -0.06, 0.83]);
    for (let i = 0; i < 4; i++) h.add(M.dark, rbox(0.3, 0.018, 0.012, 0.004), [0, -0.06, 0.83], [0, 0, i * Math.PI / 4]);
    h.add(M.bakelite, cyl(0.013, 0.08, 10), [0.11, 0.05, 0.875], [Math.PI / 2, 0, 0]);
    await h.build(ladle);
  };
  const ladleMetal = liquid(1), pourStream = stream(0.036, 0.48);

  /* ══ sparks, smoke, flames ═══════════════════════════════
     All of them run in the vertex shader from the clock, so no
     work is needed on the processor while they fly.           */
  const aspect = { value: 1 }, minW = { value: 0.002 };
  const quadI = (n, seedAttr) => {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    const r = new Float32Array(n * 4); for (let i = 0; i < r.length; i++) r[i] = rnd();
    g.setAttribute('aR', new THREE.InstancedBufferAttribute(r, 4));
    g.instanceCount = n;
    return g;
  };
  const GLSL_H4 = 'vec4 h4(vec4 p){ p = fract(p*vec4(.1031, .1030, .0973, .1099)); p += dot(p, p.wzxy + 33.33); return fract((p.xxyz + p.yzzw)*p.zywx); }';
  const effects = [];
  function sparks(n, o) {
    const g = quadI(n);
    const u = {
      uTime: time, uAspect: aspect, uMin: minW, uO: { value: V3(0, 0, 0) }, uBox: { value: V3(...(o.box ?? [0, 0, 0])) }, uD: { value: V3(...(o.dir ?? [0, 1, 0])) }, uSpread: { value: o.spread ?? 0.4 },
      uV: { value: new THREE.Vector2(...o.v) }, uLife: { value: o.life }, uG: { value: o.g ?? 9.81 }, uW: { value: o.w ?? 0.003 }, uLen: { value: o.len ?? 0.02 }, uAmt: { value: 0 }, uFloor: { value: o.floor ?? 0.01 },
      uTint: { value: new THREE.Color(...(o.tint ?? [0, 0, 0])) },
    };
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, side: THREE.DoubleSide,
      vertexShader: /* glsl */`
        attribute vec4 aR; uniform float uTime, uAspect, uMin, uSpread, uLife, uG, uW, uLen, uAmt, uFloor; uniform vec3 uO, uBox, uD; uniform vec2 uV; varying vec3 vQ;
        ${GLSL_H4}
        vec3 at(vec3 o, vec3 v, float t){
          float th = 1e4;
          if (uG > .01) th = (v.y + sqrt(max(v.y*v.y + 2.*uG*(o.y - uFloor), 0.))) / uG;
          if (t < th) return o + v*t - vec3(0., .5*uG*t*t, 0.);
          float s = t - th, vy = .30*(uG*th - v.y);
          return vec3(o.x + v.x*(th + s*.5), max(uFloor, uFloor + vy*s - .5*uG*s*s), o.z + v.z*(th + s*.5));
        }
        void main(){
          float life = uLife*(.4 + .9*aR.x), c = uTime/life + aR.y*13., k = floor(c), t = fract(c)*life;
          vec4 h = h4(vec4(aR.xyz*91.7 + k*1.37, aR.w*57.3 + k*.71)), q = h4(h*113.1 + 5.3);
          vec3 o = uO + (q.xyz - .5)*uBox, v = normalize(uD + (h.xyz*2. - 1.)*uSpread) * mix(uV.x, uV.y, q.w*q.w);
          vec4 ca = projectionMatrix*viewMatrix*vec4(at(o, v, max(t - uLen, 0.)), 1.), cb = projectionMatrix*viewMatrix*vec4(at(o, v, t), 1.);
          vec2 d = (cb.xy/cb.w - ca.xy/ca.w)*vec2(uAspect, 1.); float l = length(d); d = l > 1e-5 ? d/l : vec2(0., 1.);
          vec4 cp = mix(ca, cb, position.x);
          float w = max(uW*projectionMatrix[1][1]/cp.w, uMin);
          cp.xy += (vec2(-d.y, d.x)*position.y*w + d*(position.x*2. - 1.)*w*.6) / vec2(uAspect, 1.) * cp.w;
          gl_Position = h.w < uAmt ? cp : vec4(2., 2., 2., 1.);
          vQ = vec3(position.xy, 1. - fract(c));
        }`,
      fragmentShader: /* glsl */`
        uniform vec3 uTint; varying vec3 vQ;
        ${GLSL_HEAT}
        void main(){
          float s = max(1. - vQ.y*vQ.y, 0.)*smoothstep(0., .35, vQ.x)*smoothstep(1.02, .85, vQ.x);
          vec3 c = uTint.b > 0. ? uTint : heat(.56 + .40*vQ.z)*.95;
          gl_FragColor = vec4(c*s*smoothstep(0., .25, vQ.z), 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    m.frustumCulled = false; m.visible = false; m.renderOrder = 5;
    m.userData = { u, n };
    scene.add(m); effects.push(m);
    return m;
  }
  function smoke(n, o) {
    const g = quadI(n);
    const u = {
      uTime: time, uN: { value: TEX.floor }, uO: { value: V3(0, 0, 0) }, uBox: { value: V3(...(o.box ?? [0.3, 0.05, 0.3])) }, uWind: { value: V3(...(o.wind ?? [0.05, 0.5, 0])) }, uLife: { value: o.life ?? 4 },
      uSize: { value: new THREE.Vector2(...(o.size ?? [0.2, 0.9])) }, uAmt: { value: 0 }, uCol: { value: new THREE.Color(...(o.col ?? [0.2, 0.22, 0.26])) }, uGlow: { value: new THREE.Color(0, 0, 0) },
    };
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false,
      vertexShader: /* glsl */`
        attribute vec4 aR; uniform float uTime, uLife; uniform vec3 uO, uBox, uWind; uniform vec2 uSize; varying vec4 vQ;
        void main(){
          float life = uLife*(.7 + .6*aR.x), c = uTime/life + aR.y, f = fract(c), t = f*life;
          vec3 p = uO + (vec3(aR.z, aR.w, fract(aR.x*7.3 + aR.y*3.1)) - .5)*uBox + uWind*t*(.7 + .6*aR.w);
          p.xz += vec2(sin(t*1.3 + aR.x*30.), cos(t*1.1 + aR.z*30.))*.06*t;
          vec2 q = vec2(position.x*2. - 1., position.y); float a = aR.w*6.28 + t*(aR.z - .5)*.6, s = mix(uSize.x, uSize.y, sqrt(f))*.5;
          vec4 mv = viewMatrix*vec4(p, 1.); mv.xy += mat2(cos(a), sin(a), -sin(a), cos(a))*q*s;
          gl_Position = projectionMatrix*mv;
          vQ = vec4(q, f, aR.x*17.);
        }`,
      fragmentShader: /* glsl */`
        uniform sampler2D uN; uniform float uAmt; uniform vec3 uCol, uGlow; varying vec4 vQ;
        void main(){
          float r = length(vQ.xy); vec4 n = texture2D(uN, vQ.xy*.16 + vQ.w), m = texture2D(uN, vQ.xy*.34 + vQ.w*1.7 + vQ.z*.2);
          float a = smoothstep(1., .15, r + (n.a - .5)*.7)*smoothstep(.22, .8, n.a*.55 + m.a*.55)*smoothstep(0., .12, vQ.z)*smoothstep(1., .35, vQ.z)*uAmt;
          if (a < .002) discard;
          gl_FragColor = vec4(uCol*(.7 + .6*m.b) + uGlow*smoothstep(.75, 0., vQ.z), a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    m.frustumCulled = false; m.visible = false; m.renderOrder = 6;
    m.userData = { u, n };
    scene.add(m); effects.push(m);
    return m;
  }
  function flame(o = {}) {                         // upright billboard; blue: gas flame
    const g = new THREE.PlaneGeometry(1, 1); g.translate(0, 0.5, 0);
    const u = { uTime: time, uN: { value: NOISE }, uAmt: { value: 0 }, uSeed: { value: rnd() * 9 }, uBlue: { value: o.blue ?? 0 } };
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, side: THREE.DoubleSide,
      vertexShader: /* glsl */`
        varying vec2 vQ;
        void main(){
          vec3 o = (modelMatrix*vec4(0., 0., 0., 1.)).xyz, r = normalize(vec3(viewMatrix[0][0], 0., viewMatrix[2][0]));
          float sx = length(modelMatrix[0].xyz), sy = length(modelMatrix[1].xyz);
          gl_Position = projectionMatrix*viewMatrix*vec4(o + r*position.x*sx + vec3(0., position.y*sy, 0.), 1.);
          vQ = vec2(position.x*2., position.y);
        }`,
      fragmentShader: /* glsl */`
        uniform float uTime, uAmt, uSeed, uBlue; uniform sampler2D uN; varying vec2 vQ;
        void main(){
          float t = uTime, y = vQ.y;
          float n = texture2D(uN, vec2(vQ.x*.13 + uSeed, y*.20 - t*.42)).a*.6 + texture2D(uN, vec2(vQ.x*.30 + uSeed*2., y*.42 - t*.85)).a*.4;
          float x = vQ.x + (n - .5)*1.5*y, w = mix(.62, .10, y);
          float f = smoothstep(w, w*.15, abs(x))*smoothstep(.95, .30, y + (n - .5)*1.3)*smoothstep(0., .07, y);
          vec3 c = mix(vec3(1.6, .42, .06), vec3(2.8, 1.5, .55), f)*f;
          c = mix(c, vec3(.18, .42, 1.6)*f*1.2, uBlue*smoothstep(.55, .0, y));
          gl_FragColor = vec4(c*uAmt, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    m.frustumCulled = false; m.visible = false; m.renderOrder = 7;
    scene.add(m);
    return m;
  }

  /* ══ sampling spoon ══════════════════════════════════════ */
  const spoon = new THREE.Group();
  const cupHeat = { value: 0 }; spoon.visible = false; scene.add(spoon);
  const spoonParts = async () => {
    const b = new Bag();
    b.add(M.steel, tube([[0, 0.02, 0.05], [0, 0.10, 0.10], [0, 0.30, 0.26], [0, 1.5, 1.35]], 0.011, 40, 8));
    b.add(M.dark, lathe([[0, -0.055], [0.036, -0.052], [0.050, -0.03], [0.054, 0.03], [0.046, 0.03], [0.042, -0.02], [0, -0.03]], 28));
    await b.build(spoon);
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.047, 28), new THREE.ShaderMaterial({ uniforms: { uH: cupHeat }, vertexShader: 'void main(){ gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }', fragmentShader: `uniform float uH; ${GLSL_HEAT} void main(){ gl_FragColor = vec4(heat(uH), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.018;
    spoon.add(m);
  };

  /* ══ laboratory: spectrometer ════════════════════════════ */
  const lab = new THREE.Group(); lab.position.x = LX; scene.add(lab);
  const discs = [], clampArm = new THREE.Group();
  let drawScreen;
  PARTS.lab = async () => {
    const white = pbr({ c: 0xb9c3cc, r: 0.6, t: 'metal', s: 0.9, b: 0.06, g: 0.05, env: 0.8 }), top = pbr({ c: 0x8d99a5, r: 0.35, t: 'metal', s: 1.4, b: 0.06, g: 0.08 });
    const b = new Bag();
    b.add(white, new THREE.BoxGeometry(6.4, 3.2, 0.08), [0, 1.6, -0.95]);
    for (let x = -3.1; x < 3.2; x += 1.03) b.add(M.cabinet, new THREE.BoxGeometry(0.035, 3.2, 0.02), [x, 1.6, -0.90]);
    b.add(M.navy, new THREE.BoxGeometry(6.4, 0.12, 0.03), [0, 0.06, -0.89]).add(M.cabinet, new THREE.BoxGeometry(6.4, 0.04, 0.03), [0, 2.25, -0.90]);
    b.add(top, rbox(2.15, 0.045, 0.80, 0.01), [0, 0.80, 0]);
    for (const x of [-1.0, 1.0]) for (const z of [-0.33, 0.33]) b.add(M.cabinet, rbox(0.055, 0.78, 0.055, 0.006), [x, 0.39, z]);
    b.add(M.cabinet, rbox(2.0, 0.06, 0.04), [0, 0.74, 0.33]).add(M.cabinet, rbox(2.0, 0.03, 0.62), [0, 0.2, 0]);
    b.add(M.cabinet, rbox(0.52, 0.52, 0.64, 0.01), [0.68, 0.50, 0]);
    for (let i = 0; i < 3; i++) b.add(M.navy, rbox(0.48, 0.155, 0.02, 0.006), [0.68, 0.33 + i * 0.168, 0.325]).add(M.chrome, rbox(0.16, 0.014, 0.02, 0.004), [0.68, 0.36 + i * 0.168, 0.345]);
    await breathe();
    // instrument: housing, dark front, spark stand
    b.add(M.cabinet, rbox(0.80, 0.23, 0.66, 0.025), [-0.42, 0.94, -0.02]).add(M.cabinet, rbox(0.80, 0.30, 0.36, 0.03), [-0.42, 1.19, -0.17]);
    b.add(M.navy, rbox(0.805, 0.05, 0.665, 0.012), [-0.42, 0.865, -0.02]).add(M.plastic, rbox(0.34, 0.16, 0.012, 0.005), [-0.60, 1.21, 0.012]);
    b.add(M.steel, rbox(0.26, 0.022, 0.24, 0.006), [-0.25, 1.063, 0.15]).add(M.steel, cyl(0.075, 0.014, 40), [-0.25, 1.081, 0.15]).add(M.dark, cyl(0.018, 0.016, 24), [-0.25, 1.081, 0.15]);
    b.add(M.chrome, cyl(0.011, 0.30, 14), [-0.13, 1.21, 0.07]).add(M.plastic, cyl(0.024, 0.02, 20), [-0.13, 1.07, 0.07]);
    await breathe();
    // monitor, keyboard, sample tray
    b.add(M.plastic, rbox(0.70, 0.43, 0.03, 0.01), [0.55, 1.17, -0.10], [-0.04, -0.10, 0]).add(M.plastic, rbox(0.05, 0.2, 0.03), [0.555, 0.92, -0.13]).add(M.plastic, rbox(0.24, 0.012, 0.18, 0.005), [0.555, 0.83, -0.09]);
    b.add(M.plastic, rbox(0.44, 0.018, 0.15, 0.006), [0.52, 0.832, 0.2], [0, -0.06, 0]);
    b.add(M.steel, rbox(0.26, 0.012, 0.17, 0.005), [0.10, 0.829, 0.22]);
    // argon cylinder with regulator and hose
    const ar = lathe([[0, 0], [0.108, 0], [0.112, 0.02], [0.112, 1.22], [0.10, 1.30], [0.065, 1.38], [0.042, 1.42], [0.04, 1.46]], 32);
    b.add(M.navy, ar, [-1.42, 0, -0.45]).add(M.chrome, lathe([[0.034, 1.44], [0.036, 1.52], [0.02, 1.53], [0.02, 1.58], [0, 1.58]], 16), [-1.42, 0, -0.45]);
    b.add(M.chrome, cyl(0.032, 0.02, 20), [-1.36, 1.52, -0.38], [Math.PI / 2, 0, 0.3]).add(M.rubber, tube([[-1.36, 1.5, -0.42], [-1.2, 1.25, -0.5], [-1.0, 1.0, -0.4], [-0.82, 0.96, -0.25]], 0.009, 30, 8));
    await b.build(lab);
    const keyRows = new Bag();
    for (let r = 0; r < 4; r++) for (let c = 0; c < 13; c++) keyRows.add(M.dark, new THREE.BoxGeometry(0.025, 0.006, 0.024), [0.355 + c * 0.0275 + r * 0.002, 0.844, 0.15 + r * 0.032 + c * 0.0016]);
    await keyRows.build(lab, { cast: false });
    // sample discs: ground face up, with a turning mark
    const dm = pbr({ key: 'disc', c: 0xa9afb4, m: 0.95, r: 0.32, t: 'metal', s: 6, b: 0.25, g: 0.18, body: 'float dr = length(vP.xz); rough = .10*sin(dr*1400.); diffuseColor.rgb *= .92 + .08*sin(dr*900.);' });
    const dg = lathe([[0, -0.009], [0.034, -0.009], [0.036, -0.007], [0.036, 0.007], [0.034, 0.009], [0, 0.009]], 40);
    for (const p of [[0.03, 0.845, 0.20], [0.115, 0.845, 0.235], [0.18, 0.845, 0.19], [-0.25, 1.098, 0.15]]) { const m = new THREE.Mesh(dg, dm); m.position.set(...p); m.castShadow = m.receiveShadow = true; lab.add(m); discs.push(m); }
    const cb = new Bag();
    cb.add(M.chrome, rbox(0.15, 0.018, 0.022, 0.004), [-0.06, 0, 0.04], [0, 0.6, 0]).add(M.chrome, cyl(0.009, 0.10, 14), [-0.12, -0.04, 0.08]).add(M.plastic, cyl(0.017, 0.03, 18), [-0.12, 0.02, 0.08]).add(M.plastic, cyl(0.017, 0.03, 18), [0, 0, 0]);
    await cb.build(clampArm); lab.add(clampArm);

    /* screen: every element bar must end inside its green band */
    const cv = document.createElement('canvas'); cv.width = 720; cv.height = 432;
    const g = cv.getContext('2d'), tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.655, 0.393), new THREE.MeshBasicMaterial({ map: tx, color: new THREE.Color(1.12, 1.12, 1.12) }));
    scr.position.set(0.5485, 1.172, -0.0835); scr.rotation.set(-0.04, -0.10, 0, 'XYZ');
    lab.add(scr);
    const EL = [['C', .34, .62, .50], ['Si', .30, .66, .47], ['Mn', .42, .74, .61], ['P', .06, .40, .22], ['S', .06, .36, .17], ['Cr', .10, .50, .28], ['Ni', .10, .46, .25], ['Mo', .08, .44, .21]];
    let last = -1;
    drawScreen = (t) => {                           // t: 0 idle … 1 all elements measured
      const k = Math.round(t * 90); if (k === last) return; last = k;
      g.fillStyle = '#0b1830'; g.fillRect(0, 0, 720, 432);
      g.fillStyle = '#12315f'; g.fillRect(0, 0, 720, 58);
      g.fillStyle = '#fff'; g.font = '600 26px Poppins, Arial, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText('Spectro analysis', 26, 30);
      g.textAlign = 'right'; g.fillStyle = t >= 1 ? '#4ade80' : '#7dd3fc'; g.fillText(t <= 0 ? 'Ready' : t < 1 ? 'Measuring…' : 'Within limits', 694, 30);
      EL.forEach(([n, a, b, v], i) => {
        const y = 92 + i * 41, f = clamp(t * 1.5 - i * 0.07) ** 0.6, x0 = 96, w = 540, ok = f >= 1;
        g.textAlign = 'left'; g.fillStyle = '#dbeafe'; g.font = '600 23px Poppins, Arial, sans-serif'; g.fillText(n, 28, y);
        g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(x0, y - 11, w, 22);
        g.fillStyle = 'rgba(74,222,128,.26)'; g.fillRect(x0 + a * w, y - 11, (b - a) * w, 22);
        g.fillStyle = ok ? '#4ade80' : '#38bdf8'; g.fillRect(x0, y - 6, v * w * f, 12);
        if (ok) { g.strokeStyle = '#4ade80'; g.lineWidth = 4; g.beginPath(); g.moveTo(658, y); g.lineTo(666, y + 8); g.lineTo(682, y - 9); g.stroke(); }
      });
      tx.needsUpdate = true;
    };
    drawScreen(0);
  };
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.012, 16, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  flash.position.set(LX - 0.25, 1.09, 0.187); flash.visible = false; scene.add(flash);

  /* ══ the casting ═════════════════════════════════════════ */
  const casting = new THREE.Group(), rough = new THREE.Group();   // rough: risers and gates, in the mould frame
  casting.add(rough); scene.add(casting);
  const risers = [], stubs = [];
  let gateMesh, castFine;
  const cu = { uClean: { value: -1 }, uGround: { value: new THREE.Vector3() }, uCut: { value: new THREE.Vector3() }, uMark: { value: null } };
  /* The surfaces of the casting are calculated by a second processor core while
     the page goes on. Where that is not possible, it is done here in small pieces. */
  let surfaces = null;
  const castingReady = () => surfaces ||= new Promise((done, fail) => {
    const helper = new Worker(import.meta.url, { type: 'module' }), fine = tier > 1;
    const end = (f, value) => { clearTimeout(limit); helper.terminate(); f(value); };
    const limit = setTimeout(() => end(fail), 10000);
    helper.onmessage = (e) => end(done, e.data);
    helper.onerror = () => end(fail);
    helper.postMessage(fine);
  }).catch(() => castingSurfaces(tier > 1));
  PARTS.casting = async () => {
    {
      /* raised letters on the front of the body, as on a real pattern */
      const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128;
      const g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 256, 128);
      g.fillStyle = '#fff'; g.font = '900 78px Montserrat, Arial Black, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      // the letters are drawn outside the canvas and only their soft shadow falls on it (Safari has no canvas filter)
      g.shadowColor = '#fff'; g.shadowBlur = 4; g.shadowOffsetX = 400; g.fillText('MTC', 128 - 400, 68);
      const t = new THREE.CanvasTexture(cv); t.anisotropy = 4; cu.uMark.value = t;
    }
    const castBody = /* glsl */`
    float big = texture2D(tD, tp.xy*.29 + tp.z*.17 + .2).a;
    float sandy = smoothstep(.56, .92, td.a*.35 + big*.35 + td.b*.42);
    vec3 scale = mix(vec3(.074, .068, .064), vec3(.112, .092, .079), big) * mix(.68, 1.30, td.b);
    scale = mix(scale, vec3(.27, .215, .155)*mix(.7, 1.2, td.b), sandy*.55);
    vec3 blast = vec3(.335, .340, .345) * mix(.84, 1.13, td.b) * mix(.94, 1.05, big);`;
    const castMat = pbr({
      key: 'cast', c: 0xffffff, m: 1, r: 0.6, t: 'cast', s: 3.6, b: 0.5, g: 0.0, u: cu,
      head: 'uniform float uClean; uniform vec3 uGround, uCut; uniform sampler2D uMark; float cl, gr;',
      body: /* glsl */`${castBody}
      cl = smoothstep(-.05, .05, uClean - (.43 - vP.y)/.68 + (texture2D(tD, vP.xy*1.7 + vP.z).a - .5)*.30);
      vec2 e = vec2(abs(vP.x) - .4125, vP.y);
      float side = vP.x > 0. ? uGround.x : uGround.y;
      gr = side * smoothstep(.078, .060, length(e*vec2(.9, 1.)))*step(vP.z, -.12);
      gr = max(gr, uGround.z*smoothstep(.075, .058, length(vP.yz - vec2(0., .172)))*step(vP.x, -.42));
      float brush = texture2D(tD, vec2(vP.y*9., (vP.x + vP.z)*.6)).b;
      diffuseColor.rgb = mix(mix(scale, blast, cl), vec3(.52, .53, .54)*mix(.7, 1.2, brush), gr*(1. - cl*.85));
      rough = mix(mix(.28, .06, cl), -.26 + .22*brush, gr*(1. - cl*.85));
      float band = exp(-sq((vP.z + .245)/.02))*step(abs(abs(vP.x) - .4125), .075);
      glow = heat((vP.x > 0. ? uCut.x : uCut.y)*band*.80) + heat(uCut.z*exp(-sq((vP.x + .455)/.018))*smoothstep(.12, .05, length(vP.yz - vec2(0., .172)))*.8);
      diffuseColor.rgb *= 1. - .85*smoothstep(0., .25, glow.r);`,
      metal: 'metalnessFactor = mix(mix(.35, .80, cl), .95, gr*(1. - cl*.7));',
      bump: /* glsl */`
      pert *= mix(1.25, .8, cl)*(1. - gr*.7);
      if (vP.z > .1 && abs(vP.x) < .115 && abs(vP.y) < .06) {
        vec2 mu = vec2(vP.x/.23 + .5, (vP.y + .01)/.115 + .5); float e = 1./200.;
        float m0 = texture2D(uMark, mu).r;
        pert.xy += vec2(m0 - texture2D(uMark, mu + vec2(e, 0.)).r, m0 - texture2D(uMark, mu + vec2(0., e*2.)).r)*2.2;
      }`,
    });
    const roughMat = pbr({
      key: 'rough', c: 0xffffff, m: 1, r: 0.88, t: 'cast', s: 3.6, b: 0.65, g: 0.0, u: cu, head: 'uniform vec3 uCut;',
      body: /* glsl */`${castBody}
      diffuseColor.rgb = scale;
      float cut = exp(-sq((vP.y - .25)/.016))*step(abs(abs(vP.x) - .4125), .1);
      glow = heat((vP.x > 0. ? uCut.x : uCut.y)*cut*.92) + heat(uCut.z*exp(-sq((vP.x + .462)/.02))*step(vP.y, 0.)*.9);
      diffuseColor.rgb *= 1. - .85*smoothstep(0., .25, glow.r);`,
      metal: 'metalnessFactor = .35;',
    });
    await soon(castMat, roughMat);

    const solid = await castingReady(), still = new THREE.Matrix4();
    const [bodyGeo, rimGeo, gateGeo] = [solid.body, solid.rims, solid.gate].map(({ position, normal, index }) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(position, 3)); g.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
      g.setIndex(new THREE.BufferAttribute(index, 1));
      return g;
    });
    castFine = await merge([[bodyGeo, still], [rimGeo, still]]);
    const riserGeo = lathe([[0.050, 0.205], [0.0455, 0.238], [0.045, 0.262], [0.050, 0.280], [0.066, 0.292], [0.079, 0.302], [0.083, 0.318], [0.083, 0.498], [0.079, 0.510], [0.066, 0.512], [0.045, 0.500], [0.02, 0.482], [0, 0.476]], 48);
    const stubGeo = lathe([[0.054, 0.200], [0.048, 0.236], [0.046, 0.250], [0.043, 0.253], [0, 0.254]], 36);
    {
      const body = new THREE.Mesh(castFine, castMat);
      body.castShadow = body.receiveShadow = true;
      casting.add(body);
      rough.rotation.x = -Math.PI / 2;                 // mould frame inside the upright frame
      for (const s of [1, -1]) {
        const place = (geo) => { const g = geo.clone(); g.translate(s * 0.4125, 0, 0); const m = new THREE.Mesh(g, roughMat); m.castShadow = m.receiveShadow = true; rough.add(m); return m; };
        risers.push(place(riserGeo)); stubs.push(place(stubGeo));
      }
      gateMesh = new THREE.Mesh(gateGeo, roughMat); gateMesh.castShadow = gateMesh.receiveShadow = true; rough.add(gateMesh);
    }
  };
  const lying = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));

  /* ══ CO₂ sand mould on the knock-out grid ════════════════ */
  const mould = new THREE.Group(); mould.position.set(MX, PART, 0); scene.add(mould);
  const flasks = new THREE.Group(), sandTop = new THREE.Group(); mould.add(flasks, sandTop);
  const cutPlane = new THREE.Plane(V3(0, 0, -1), 5);   // everything in front of the plane is cut away
  const BX0 = -0.95, BX1 = 0.65, BZ = 0.55, SX = (BX0 + BX1) / 2;
  const slings = new THREE.Group(); flasks.add(slings);
  const su = { uLevel: { value: -1 }, uSolid: { value: 0 }, uCam: { value: V3(0, 0, 5) }, uRip: { value: 0 } };
  let capFront;
  PARTS.grid = async () => {
    const grid = new Bag();                          // table: heavy bars with gaps, sand falls through
    for (let i = 0; i < 20; i++) grid.add(M.dark, rbox(0.062, 0.09, 1.56, 0.01), [MX + SX - 1.045 + i * 0.11, DECK - 0.045, 0]);
    for (const z of [-0.74, 0.74]) grid.add(M.frame, rbox(2.24, 0.17, 0.09, 0.012), [MX + SX, DECK - 0.10, z]);
    for (const x of [-1.06, 1.06]) { grid.add(M.frame, rbox(0.09, 0.17, 1.56, 0.012), [MX + SX + x, DECK - 0.10, 0]); for (const z of [-0.70, 0.70]) grid.add(M.frame, rbox(0.11, 0.30, 0.11, 0.012), [MX + SX + x * 0.97, 0.15, z]).add(M.dark, rbox(0.2, 0.02, 0.2), [MX + SX + x * 0.97, 0.012, z]); }
    await grid.build(scene);
  };
  PARTS.mould = async () => {
    const fl = pbr({ c: 0x56606a, m: 0.5, r: 0.55, t: 'rust', s: 1.5, b: 0.4, g: 0.3, sc: 0x5b3420, sa: 0.7, s0: 0.55, s1: 0.85, clip: [cutPlane], side: THREE.DoubleSide, key: 'flask', body: 'if (!gl_FrontFacing) { diffuseColor.rgb = vec3(.10, .11, .12); rough = .2; }' }); fl.clipShadows = true;
    await soon(fl, depth({ side: THREE.DoubleSide, clippingPlanes: [cutPlane] }));
    const b = new Bag(), w = BX1 - BX0, d = BZ * 2;
    for (const [y0, y1] of [[-0.40, -0.004], [0.004, 0.515]]) {
      await breathe();
      const h = y1 - y0, y = (y0 + y1) / 2;
      for (const z of [-BZ + 0.011, BZ - 0.011]) b.add(fl, rbox(w, h, 0.022, 0.004), [SX, y, z]);
      for (const x of [BX0 + 0.011, BX1 - 0.011]) b.add(fl, rbox(0.022, h, d, 0.004), [x, y, 0]);
      for (const yy of [y0 + 0.012, y1 - 0.012]) { for (const s of [-1, 1]) b.add(fl, rbox(w + 0.12, 0.024, 0.06, 0.005), [SX, yy, s * (BZ + 0.028)]).add(fl, rbox(0.06, 0.024, d + 0.12, 0.005), [SX + s * (w / 2 + 0.028), yy, 0]); }
      for (let i = 0; i < 5; i++) for (const s of [-1, 1]) b.add(fl, rbox(0.020, h - 0.05, 0.05, 0.004), [BX0 + 0.16 + i * 0.32, y, s * (BZ + 0.024)]);
      for (const s of [-1, 1]) { b.add(fl, cyl(0.032, 0.11, 20), [SX + s * (w / 2 + 0.05), y, 0.26], [0, 0, Math.PI / 2]).add(fl, cyl(0.032, 0.11, 20), [SX + s * (w / 2 + 0.05), y, -0.26], [0, 0, Math.PI / 2]).add(fl, cyl(0.046, 0.016, 20), [SX + s * (w / 2 + 0.105), y, 0.26], [0, 0, Math.PI / 2]).add(fl, cyl(0.046, 0.016, 20), [SX + s * (w / 2 + 0.105), y, -0.26], [0, 0, Math.PI / 2]); }
    }
    for (const s of [-1, 1]) for (const z of [-0.42, 0.42]) b.add(fl, cyl(0.014, 0.16, 14), [SX + s * (w / 2 + 0.034), 0, z]).add(fl, rbox(0.09, 0.05, 0.12, 0.008), [SX + s * (w / 2 + 0.045), -0.035, z]).add(fl, rbox(0.09, 0.05, 0.12, 0.008), [SX + s * (w / 2 + 0.045), 0.035, z]);
    await breathe();
    await b.build(flasks);
    const cs = new Bag();
    for (const x of [-1, 1]) for (const z of [-0.26, 0.26]) await chainBetween(cs, [SX + x * (w / 2 + 0.08), 0.28, z], [SX + x * 0.02, 1.42, 0]);
    cs.add(M.steel, new THREE.TorusGeometry(0.055, 0.013, 8, 20), [SX, 1.47, 0]);
    await cs.build(slings);

    /* sand faces: cope top and the cut face, both painted from the distance functions */
    const head = /* glsl */`${GLSL_SDF}
      uniform float uLevel, uSolid, uRip; uniform vec3 uCam; float cav, metalIn;
      float sdAll(vec3 p){ return smin2(sdBody(vec3(p.x, p.z, -p.y)), min(sdGate(p), sdRisers(p)), .022); }
      vec3 molten(vec3 p){ float r = texture2D(tD, p.xz*2.2 + uTime*vec2(.05, .03)).b; return heat(.70 + .25*r); }
      vec3 inside(vec3 ro, vec3 rd){
        float t = .003, tl = rd.y < -.001 ? (uLevel - ro.y)/rd.y : 1e3; if (tl < 0.) tl = 1e3;
        for (int i = 0; i < STEPS; i++){ float d = -sdAll(ro + rd*t); if (d < .0012 || t > tl) break; t += max(d*.92, .0025); }
        if (t > tl) return mix(vec3(.030, .029, .028)*(.6 + texture2D(tD, (ro + rd*tl).xz*3.).b), molten(ro + rd*tl), clamp(1. - uSolid, 0., 1.));
        vec3 h = ro + rd*t; vec2 e = vec2(.003, 0.);
        vec3 n = -normalize(vec3(sdAll(h + e.xyy) - sdAll(h - e.xyy), sdAll(h + e.yxy) - sdAll(h - e.yxy), sdAll(h + e.yyx) - sdAll(h - e.yyx)));
        float g = texture2D(tD, h.xy*2. + h.z).b;
        vec3 c = vec3(.40, .38, .345)*mix(.8, 1.15, g);
        float glowUp = uLevel > -.3 ? exp(-abs(h.y - uLevel)*7.)*max(0., 1. - uSolid) : 0.;
        return c*(max(dot(n, vec3(.34, .55, .76)), 0.)*exp(-t*7.)*1.5 + .10*exp(-t*3.) + .02) + c*vec3(1., .42, .10)*glowUp*3.;
      }`;
    const body = /* glsl */`
      vec3 P = vP, U = vec3(P.x, P.z, -P.y);
      float core = max(sdBore(U), max(abs(P.x) - .53, P.z - .49));
      float dR = sdRisers(P), dG = sdGate(P), dB = sdBody(U), d = max(smin2(dB, min(dG, dR), .022), -core);
      float aa = max(length(fwidth(P)), .0006);
      cav = smoothstep(aa*.5, -aa*.5, d);
      vec3 coreC = vec3(.50, .385, .23)*mix(.75, 1.2, td.b);
      diffuseColor.rgb = mix(diffuseColor.rgb, coreC, smoothstep(aa, -aa, core));
      float line = smoothstep(.0022 + aa, .0022, abs(core))*step(.004, d);
      line = max(line, smoothstep(.0020 + aa, .0020, abs(P.y))*step(.004, d)*step(0., core));
      diffuseColor.rgb *= 1. - .62*line*CUT;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.56, .55, .52), smoothstep(.0075 + aa, .0075, d)*(1. - cav)*.9);
      float wall = CUT*max(smoothstep(-.926 + aa, -.926 - aa, P.x), smoothstep(.626 - aa, .626 + aa, P.x));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.20, .22, .24), wall); rough -= wall*.45;
      metalIn = 0.;
      if (d < aa) {
        vec3 inC;
        if (P.y < uLevel) {
          float dep = -d, thick = dR < 0. ? .083 : dG < 0. ? .040 : .030;
          float T = 1. - uSolid*clamp(1.42 - dep*11. - thick*2.4, .35, 1.3);
          float rip = texture2D(tD, P.xy*1.3 + uTime*vec2(.03, -.06)*(1. - uSolid)).b;
          inC = heat(T*(.70 + .24*rip)*smoothstep(-.006, .010, dep + .003));
          metalIn = cav*smoothstep(.42, .16, T);
        } else inC = inside(P, normalize(P - uCam));
        glow = inC*cav*(1. - metalIn*.9);
        diffuseColor.rgb = mix(diffuseColor.rgb*(1. - cav), vec3(.40, .41, .42)*mix(.85, 1.1, td.b), metalIn);
        rough -= metalIn*.5;
      }`;
    const mk = (cut) => {
      const steps = tier > 1 ? 26 : 14;
      const m = pbr({ key: `mould${cut}${steps}`, c: 0x9b8262, r: 1, t: 'sand', s: 1.8, b: 0.85, g: 0.38, sc: 0x7b6449, sa: 0.6, s0: 0.4, s1: 0.75, env: 0.7, u: su, clip: cut ? null : [cutPlane],
        head: `#define STEPS ${steps}\n#define CUT ${cut ? '1.' : '0.'}\n${head}`, body: body + (cut ? '' : 'vec2 vh = fract(P.xz*vec2(4.6, 4.2) + vec2(.35, .5)) - .5; diffuseColor.rgb *= 1. - .75*smoothstep(.030, .016, length(vh/vec2(4.6, 4.2)*4.))*step(.03, d);'), bump: 'pert *= 1. - cav;', metal: 'metalnessFactor = metalIn*.85;' });
      m.extensions = { derivatives: true };
      return m;
    };
    await breathe();
    capFront = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.915), mk(true));
    capFront.position.set(0, 0, 0); capFront.geometry.translate(SX, 0.0575, 0); capFront.receiveShadow = true; capFront.visible = false;
    mould.add(capFront);
    const tg = new THREE.PlaneGeometry(w - 0.04, d - 0.04); tg.rotateX(-Math.PI / 2); tg.translate(SX, 0.5145, 0);
    const topFace = new THREE.Mesh(tg, mk(false)); await soon(capFront.material, topFace.material); await breathe();
    topFace.receiveShadow = true;
    const cup = new THREE.Mesh(lathe([[0.045, 0.512], [0.050, 0.520], [0.066, 0.545], [0.090, 0.588], [0.100, 0.594], [0.112, 0.590], [0.120, 0.575], [0.134, 0.512]], 48), pbr({ c: 0x9b8262, r: 1, t: 'sand', s: 1.8, b: 0.9, g: 0.38, sc: 0x7b6449, sa: 0.6, s0: 0.4, s1: 0.75, env: 0.7, clip: [cutPlane], side: THREE.DoubleSide }));
    cup.position.x = -0.74; cup.castShadow = cup.receiveShadow = true; cup.material.clipShadows = true;
    const sb = new THREE.Mesh(new THREE.BoxGeometry(w - 0.05, 0.9, d - 0.05), M.sand); sb.position.set(SX, 0.055, 0); sb.visible = false;
    sandTop.add(topFace, cup, sb);
    sandTop.userData = { block: sb, topFace, cup };
  };
  /* glowing metal in the pouring cup and in the open risers */
  const cupMetal = new THREE.Mesh(new THREE.CircleGeometry(0.078, 40), new THREE.ShaderMaterial({
    uniforms: { uTime: time, uN: { value: NOISE }, uT: { value: 1 } },
    vertexShader: 'varying vec2 vQ; void main(){ vQ = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }',
    fragmentShader: `uniform float uTime, uT; uniform sampler2D uN; varying vec2 vQ; ${GLSL_HEAT} void main(){ float n = texture2D(uN, vQ*3. + uTime*vec2(.10, .07)).b; gl_FragColor = vec4(heat(uT*(.88 + .2*n)), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`,
  }));
  cupMetal.rotation.x = -Math.PI / 2; cupMetal.visible = false; mould.add(cupMetal);

  /* ══ sand lumps: the block is broken into irregular pieces ═ */
  const lumps = { t: -1 };
  const loose = new THREE.Group(); loose.visible = false; scene.add(loose);   // sand left on and under the grid
  PARTS.lumps = async () => {
    seed = -1452164127;
    const lo = [BX0 + 0.024, -0.385, -BZ + 0.024], hi = [BX1 - 0.024, 0.512, BZ - 0.024], S = [];
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 4; k++) S.push([lerp(lo[0], hi[0], (i + 0.5 + rr(-0.42, 0.42)) / 6), lerp(lo[1], hi[1], (j + 0.5 + rr(-0.42, 0.42)) / 3), lerp(lo[2], hi[2], (k + 0.5 + rr(-0.42, 0.42)) / 4)]);
    const box = () => { const [a, b, c] = lo, [d, e, f] = hi; return [[[a, b, c], [a, b, f], [a, e, f], [a, e, c]], [[d, b, c], [d, e, c], [d, e, f], [d, b, f]], [[a, b, c], [d, b, c], [d, b, f], [a, b, f]], [[a, e, c], [a, e, f], [d, e, f], [d, e, c]], [[a, b, c], [a, e, c], [d, e, c], [d, b, c]], [[a, b, f], [d, b, f], [d, e, f], [a, e, f]]]; };
    const dot = (p, n) => p[0] * n[0] + p[1] * n[1] + p[2] * n[2];
    const cut = (faces, n, d) => {
      const out = [], rim = [];
      for (const f of faces) {
        const g = [];
        for (let i = 0; i < f.length; i++) {
          const p = f[i], r = f[(i + 1) % f.length], a = dot(p, n) - d, b = dot(r, n) - d;
          if (a <= 0) g.push(p);
          if ((a < 0 && b > 0) || (a > 0 && b < 0)) { const t = a / (a - b), x = [0, 1, 2].map((k) => lerp(p[k], r[k], t)); g.push(x); rim.push(x); }
        }
        if (g.length > 2) out.push(g);
      }
      if (rim.length > 2) {
        const c = [0, 1, 2].map((k) => rim.reduce((s, p) => s + p[k], 0) / rim.length), N = V3(...n).normalize(), A = V3(...rim[0]).sub(V3(...c)).normalize(), B = N.clone().cross(A);
        out.push(rim.map((p) => { const v = V3(p[0] - c[0], p[1] - c[1], p[2] - c[2]); return [Math.atan2(v.dot(B), v.dot(A)), p]; }).sort((x, y) => x[0] - y[0]).map((x) => x[1]));
      }
      return out;
    };
    const P = [], N = [], F = [], I = [], id = [], info = [];
    for (const [i, s] of S.entries()) {
      await breathe();
      let f = box();
      S.forEach((t, j) => { if (j !== i && f.length) { const n = [t[0] - s[0], t[1] - s[1], t[2] - s[2]]; f = cut(f, n, dot([(t[0] + s[0]) / 2, (t[1] + s[1]) / 2, (t[2] + s[2]) / 2], n)); } });
      if (!f.length) continue;
      const all = f.flat(), c = [0, 1, 2].map((k) => all.reduce((q, p) => q + p[k], 0) / all.length), n = info.length;
      for (const g of f) {
        const nn = V3(0, 0, 0), base = P.length / 3;
        g.forEach((p, k) => { const r = g[(k + 1) % g.length]; nn.x += (p[1] - r[1]) * (p[2] + r[2]); nn.y += (p[2] - r[2]) * (p[0] + r[0]); nn.z += (p[0] - r[0]) * (p[1] + r[1]); });
        if (nn.length() < 1e-5) continue;            // sliver without area
        nn.normalize();
        for (const p of g) { const o = V3(p[0] - c[0], p[1] - c[1], p[2] - c[2]).normalize().multiplyScalar(0.55).add(nn).normalize(); P.push(...p); N.push(o.x, o.y, o.z); F.push(nn.x, nn.y, nn.z); id.push(n); }
        for (let k = 1; k < g.length - 1; k++) I.push(base, base + k, base + k + 1);
      }
      const out = V3(c[0] * 0.55 - SX * 0.3, 0, c[2]).normalize(), up = (c[1] - lo[1]) / (hi[1] - lo[1]);
      const L = { c, up, size: 0.085, v: [out.x * rr(0.45, 1.15), rr(0.15, 0.65), out.z * rr(0.45, 1.15) + rr(-0.1, 0.25)], w: [rr(-5, 5), rr(-3, 3), rr(-5, 5)], delay: 0.34 * (1 - up) + rr(0, 0.12) + (Math.abs(c[2]) < 0.2 ? 0.08 : 0), shrink: rr(0.50, 0.78), jit: rr(0, 6) };
      { // where would it land? pieces near the edge get enough speed to clear the table
        const th = (L.v[1] + Math.sqrt(L.v[1] ** 2 + 2 * 9.81 * (c[1] + 0.34))) / 9.81, xh = c[0] + L.v[0] * th - SX, zh = c[2] + L.v[2] * th;
        L.off = Math.abs(xh) > 0.86 || Math.abs(zh) > 0.50;
        if (L.off && Math.abs(xh) <= 0.86 && Math.abs(zh) < 0.98) L.v[2] = (Math.sign(zh) * rr(0.98, 1.2) - c[2]) / th;
        else if (L.off && Math.abs(xh) < 1.34 && Math.abs(zh) < 0.98) L.v[0] = (Math.sign(xh) * rr(1.34, 1.6) + SX - c[0]) / th;
      }
      info.push(L);
    }
    const g = new THREE.BufferGeometry();
    const pos = new THREE.BufferAttribute(new Float32Array(P), 3), nor = new THREE.BufferAttribute(new Float32Array(N), 3); pos.setUsage(THREE.DynamicDrawUsage); nor.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', pos); g.setAttribute('normal', nor);
    g.setAttribute('aP', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('aN', new THREE.BufferAttribute(new Float32Array(F), 3)); g.setIndex(I);
    const mat = pbr({ key: 'lump', c: 0x9b8262, r: 1, t: 'sand', s: 1.8, b: 1.0, g: 0.42, sc: 0x6f5a42, sa: 0.7, s0: 0.4, s1: 0.75, env: 0.7, vhead: 'attribute vec3 aP, aN;', vert: 'vP = aP; vN = aN;', body: 'glow = diffuseColor.rgb*vec3(.085, .070, .050);' });
    const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.visible = false; mould.add(m);
    const q = new THREE.Quaternion(), eu = new THREE.Euler(), v = V3(), G = 9.81, T = 1.25, DK = DECK - PART;
    lumps.mesh = m;
    lumps.pose = (t, shake, crumble) => {            // t: 0 whole … 1 all on the ground
      const key = t + shake * 10 + crumble * 100; if (key === lumps.t) return; lumps.t = key;
      const M4 = info.map((o) => {
        const s = Math.max(0, t * T - o.delay), vy = o.v[1], y0 = o.c[1];
        let land = DK + o.size * 0.7, th = (vy + Math.sqrt(vy * vy + 2 * G * Math.max(0, y0 - land))) / G;
        const xh = o.c[0] + o.v[0] * th, zh = o.c[2] + o.v[2] * th;
        if (o.off) { land = -PART + o.size * 0.6; th = (vy + Math.sqrt(vy * vy + 2 * G * (y0 - land))) / G; }
        const e = Math.min(s, th), slide = Math.min(Math.max(0, s - th), 0.25);
        const y = s < th ? y0 + vy * s - 0.5 * G * s * s : land + Math.max(0, 0.7 * slide - 0.5 * G * slide * slide);
        const k = lerp(1, o.shrink, clamp(s / 0.45)) * (o.off ? 1 : lerp(1, 0.12, ease(crumble * 1.5 - o.jit * 0.08))), open = clamp(t * 8) * 0.006 + shake * 0.004;
        eu.set(o.w[0] * e, o.w[1] * e, o.w[2] * e); q.setFromEuler(eu);
        return { q: q.clone(), k, p: [o.c[0] * (1 + open) + o.v[0] * (e + slide * 0.25), y - (o.off ? 0 : (1 - k / o.shrink) * 0.05 * clamp(s * 4)) + shake * 0.003 * Math.sin(o.jit * 40), o.c[2] * (1 + open) + o.v[2] * (e + slide * 0.25)] };
      });
      const Pa = pos.array, Na = nor.array;
      for (let i = 0; i < id.length; i++) {
        const o = info[id[i]], a = M4[id[i]], j = i * 3;
        v.set(P[j] - o.c[0], P[j + 1] - o.c[1], P[j + 2] - o.c[2]).multiplyScalar(a.k).applyQuaternion(a.q);
        Pa[j] = v.x + a.p[0]; Pa[j + 1] = v.y + a.p[1]; Pa[j + 2] = v.z + a.p[2];
        v.set(N[j], N[j + 1], N[j + 2]).applyQuaternion(a.q); Na[j] = v.x; Na[j + 1] = v.y; Na[j + 2] = v.z;
      }
      pos.needsUpdate = nor.needsUpdate = true;
    };
    await breathe();
    const mound = (r, h, sx, sz) => { const g = new THREE.SphereGeometry(1, 56, 20, 0, TAU, 0, Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i), n = 1 + 0.10 * Math.sin(x * 7 + z * 5) + 0.08 * Math.sin(z * 11 - x * 6) + 0.05 * Math.sin(x * 19 + z * 17); p.setXYZ(i, x * r * sx * n, Math.pow(y, 1.6) * h * n, z * r * sz * n); } g.computeVertexNormals(); return g; };
    const a = new THREE.Mesh(mound(0.56, 0.13, 1.2, 0.72), M.sand), b = new THREE.Mesh(mound(0.9, 0.24, 1.1, 0.75), M.sand);
    a.position.set(MX + SX + 0.05, DECK - 0.03, 0); b.position.set(MX + SX, 0, 0);
    [a, b].forEach((m) => { m.receiveShadow = m.castShadow = true; loose.add(m); });
  };

  /* ══ gas-cutting torch ═══════════════════════════════════ */
  const torch = new THREE.Group(); torch.visible = false; scene.add(torch);
  const jet = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.15, 20, 1, true), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, side: THREE.DoubleSide, uniforms: { uTime: time },
    vertexShader: 'varying float vY; varying vec3 vNv, vVv; void main(){ vY = position.y/.15 + .5; vec4 mv = modelViewMatrix*vec4(position, 1.); vNv = normalMatrix*normal; vVv = -mv.xyz; gl_Position = projectionMatrix*mv; }',
    fragmentShader: `uniform float uTime; varying float vY; varying vec3 vNv, vVv; void main(){ float f = abs(dot(normalize(vNv), normalize(vVv))); vec3 c = mix(vec3(.9, 1.6, 3.2), vec3(.25, .5, 1.7), vY)*pow(f, 1.4)*(1. - vY*.7)*(.9 + .1*sin(uTime*90.)); gl_FragColor = vec4(c, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`,
  }));
  PARTS.tools = async () => {
    const brass = pbr({ c: 0xb58a3c, m: 0.95, r: 0.3, t: 'metal', s: 4, b: 0.2, g: 0.15 }), red = pbr({ c: 0x8c1f1c, r: 0.6, t: 'metal', s: 3, b: 0.2, g: 0.1 }), blue = pbr({ c: 0x1c4c9c, r: 0.6, t: 'metal', s: 3, b: 0.2, g: 0.1 });
    const b = new Bag();                             // nozzle tip at the origin, points to -z
    b.add(brass, lathe([[0, 0], [0.006, 0], [0.010, 0.012], [0.013, 0.05], [0.013, 0.085], [0.018, 0.088], [0.018, 0.115], [0, 0.115]], 20), [0, 0, 0.012], [Math.PI / 2, 0, 0]);
    b.add(M.steel, rbox(0.036, 0.045, 0.045, 0.008), [0, 0, 0.145]);
    for (const [x, y] of [[-0.012, 0.012], [0.012, 0.012], [0, -0.012]]) b.add(brass, tube([[x, y, 0.15], [x + 0.03, y + 0.03, 0.18], [x * 1.4 + 0.26, y + 0.19, 0.34]], 0.0055, 24, 8));
    b.bar(M.plastic, [0.25, 0.185, 0.335], [0.42, 0.29, 0.44], 0.042, 0.036, 0.012).add(brass, cyl(0.014, 0.03, 10), [0.30, 0.25, 0.37]);
    b.add(red, tube([[0.42, 0.285, 0.44], [0.55, 0.32, 0.53], [0.70, 0.12, 0.66], [0.85, -0.5, 0.75], [1.3, -0.9, 0.7]], 0.011, 40, 8)).add(blue, tube([[0.42, 0.30, 0.43], [0.56, 0.35, 0.50], [0.74, 0.14, 0.60], [0.92, -0.48, 0.66], [1.4, -0.9, 0.58]], 0.011, 40, 8));
    await b.build(torch);
    jet.rotation.x = -Math.PI / 2; jet.position.z = -0.075; torch.add(jet);
    await grinderParts();
  };

  /* ══ swing-frame grinder ═════════════════════════════════ */
  const grinder = new THREE.Group(), wheel = new THREE.Group(); grinder.visible = false; scene.add(grinder);
  const grinderParts = async () => {
    const b = new Bag();                             // wheel centre at the origin, frame runs to +x
    const arc = (r0, r1, a0, a1) => { const s = new THREE.Shape(); s.absarc(0, 0, r1, a0, a1, false); s.absarc(0, 0, r0, a1, a0, true); s.closePath(); return s; };
    b.add(M.yellow, extrude(arc(0.186, 0.200, -0.5, 3.0), 0.095, 0.002), [0, 0, 0]).add(M.yellow, extrude(arc(0.0, 0.200, -0.5, 3.0), 0.008, 0.001), [0, 0, 0.046]).add(M.yellow, extrude(arc(0.0, 0.200, -0.5, 3.0), 0.008, 0.001), [0, 0, -0.046]);
    b.add(M.steel, cyl(0.022, 0.20, 18), [0, 0, 0], [Math.PI / 2, 0, 0]).add(M.steel, cyl(0.042, 0.03, 6), [0, 0, 0.062], [Math.PI / 2, 0, 0]);
    b.bar(M.frame, [0.10, 0.07, -0.085], [1.55, 0.30, -0.085], 0.07, 0.05, 0.01).bar(M.frame, [0.10, 0.07, 0.085], [1.55, 0.30, 0.085], 0.07, 0.05, 0.01).add(M.frame, rbox(0.08, 0.08, 0.22, 0.012), [0.24, 0.092, 0]).add(M.frame, rbox(0.32, 0.03, 0.26, 0.01), [1.40, 0.31, 0]);
    await breathe();
    b.add(M.navy, cyl(0.115, 0.30, 32), [1.40, 0.44, 0], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; b.add(M.navy, rbox(0.012, 0.03, 0.28, 0.003), [1.40 + Math.cos(a) * 0.123, 0.44 + Math.sin(a) * 0.123, 0], [0, 0, a - Math.PI / 2]); }
    b.add(M.plastic, cyl(0.12, 0.04, 32), [1.40, 0.44, -0.17], [Math.PI / 2, 0, 0]).add(M.navy, rbox(0.12, 0.09, 0.12, 0.01), [1.40, 0.58, 0.02]);
    b.bar(M.dark, [0.0, 0.0, -0.135], [1.40, 0.44, -0.135], 0.15, 0.045, 0.02);
    b.add(M.steel, cyl(0.014, 0.62, 14), [0.34, 0.12, 0.18], [Math.PI / 2, 0, 0]).add(M.rubber, cyl(0.021, 0.15, 14), [0.34, 0.12, 0.42], [Math.PI / 2, 0, 0]).add(M.rubber, cyl(0.021, 0.13, 14), [0.34, 0.12, -0.10], [Math.PI / 2, 0, 0]);
    b.add(M.steel, new THREE.TorusGeometry(0.035, 0.010, 8, 16), [0.86, 0.265, 0]).add(M.steel, await linkGeo(46), [0.86, 3.05, 0]).add(M.frame, rbox(0.05, 0.05, 0.20), [0.86, 0.215, 0]);
    b.add(M.rubber, tube([[1.40, 0.62, 0.02], [1.36, 0.8, 0.06], [1.05, 1.0, 0.05], [0.90, 1.4, 0.02], [0.89, 3.0, 0]], 0.010, 40, 8));
    await b.build(grinder);
    const wm = pbr({ key: 'wheel', c: 0x4c4642, r: 0.95, t: 'sand', s: 7, b: 1, g: 0.6, sc: 0x15130f, sa: 0.6, s0: 0.45, s1: 0.6, u: cu, head: '', body: 'glow = heat(.0);' });
    const w = new THREE.Mesh(lathe([[0.022, -0.022], [0.155, -0.022], [0.170, -0.019], [0.170, 0.019], [0.155, 0.022], [0.022, 0.022]], 56), wm); w.rotation.x = Math.PI / 2; w.castShadow = true;
    const label = new THREE.Mesh(new THREE.RingGeometry(0.045, 0.085, 40), new THREE.MeshStandardMaterial({ color: 0x9c3b22, roughness: 0.8 })); label.position.z = 0.0226;
    wheel.add(w, label); grinder.add(wheel);
  };

  /* tables darken where the two flanges of the casting rest on them */
  const spin = { value: 0 };
  const CONTACT = { u: { uSpin: spin }, head: 'uniform float uSpin;', body: /* glsl */`{ float cs = cos(uSpin), sn = sin(uSpin); vec2 q = vec2(cs*vP.x - sn*vP.z, sn*vP.x + cs*vP.z);
      float a = length(max(abs(vec2(abs(q.x) - .4125, q.y)) - vec2(.022, .015), 0.)), w = length(q*vec2(1., 1.7));
      float dark = max(max(.97*exp(-a*17.), .60*exp(-a*6.5)), .55*exp(-w*w*6.)) * step(.40, vP.y);
      occ = 1. - dark; }` };

  /* ══ shot-blast chamber ══════════════════════════════════ */
  const chamber = new THREE.Group(); chamber.position.x = BX; scene.add(chamber);
  const table = new THREE.Group(); chamber.add(table);
  PARTS.chamber = async () => {
    const liner = pbr({ c: 0x6d6a66, m: 0.75, r: 0.5, t: 'cast', s: 1.1, b: 0.75, g: 0.45, sc: 0x40332b, sa: 0.6, s0: 0.5, s1: 0.8, env: 0.8 });
    const b = new Bag();
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { await breathe(); b.add(liner, rbox(0.60, 0.72, 0.05, 0.01), [-0.93 + i * 0.62, 0.42 + j * 0.74, -0.98]); for (const [u, v] of [[-0.22, -0.27], [0.22, -0.27], [-0.22, 0.27], [0.22, 0.27]]) b.add(M.steel, cyl(0.017, 0.016, 6), [-0.93 + i * 0.62 + u, 0.42 + j * 0.74 + v, -0.95], [Math.PI / 2, 0, 0]); }
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { await breathe(); b.add(liner, rbox(0.05, 0.72, 0.60, 0.01), [s * 1.26, 0.42 + j * 0.74, -0.66 + i * 0.62]); for (const [u, v] of [[-0.22, -0.27], [0.22, -0.27], [-0.22, 0.27], [0.22, 0.27]]) b.add(M.steel, cyl(0.017, 0.016, 6), [s * 1.232, 0.42 + j * 0.74 + v, -0.66 + i * 0.62 + u], [0, 0, Math.PI / 2]); }
    b.add(M.frame, rbox(0.17, 2.55, 0.17, 0.015), [-1.36, 1.27, 0.93]).add(M.frame, rbox(0.17, 2.55, 0.17, 0.015), [1.36, 1.27, 0.93]);
    await new Bag().add(M.frame, rbox(2.9, 0.22, 0.17, 0.015), [0, 2.44, 0.93]).add(M.dark, rbox(2.75, 0.06, 2.0), [0, 2.32, -0.05]).build(chamber, { cast: false });
    b.add(M.dark, rbox(2.75, 0.10, 2.1, 0.01), [0, 0.05, 0]);
    for (let i = 0; i < 22; i++) b.add(M.steel, rbox(0.03, 0.03, 1.8, 0.004), [-1.18 + i * 0.1125, 0.115, 0]);
    // two blast wheels, throwing shot from the upper corners
    for (const s of [-1, 1]) b.add(M.navy, rbox(0.34, 0.40, 0.42, 0.03), [s * 1.12, 1.98, -0.28], [0, 0, s * 0.62]).add(M.dark, rbox(0.12, 0.22, 0.28, 0.01), [s * 0.95, 1.86, -0.28], [0, 0, s * 0.62]).add(M.steel, cyl(0.10, 0.04, 24), [s * 1.12, 1.98, -0.05], [Math.PI / 2, 0, 0]);
    await b.build(chamber);
    const plate = pbr({ ...CONTACT, key: 'plate', c: 0x6d6a66, m: 0.6, r: 0.6, t: 'cast', s: 1.1, b: 0.6, g: 0.4, sc: 0x40332b, sa: 0.5, s0: 0.5, s1: 0.8, env: 0.7 });
    const t = new Bag();
    t.add(M.dark, cyl(0.17, 0.3, 32), [0, 0.27, 0]).add(plate, lathe([[0, 0.40], [0.60, 0.40], [0.63, 0.415], [0.63, 0.455], [0.61, 0.47], [0, 0.47]], 64));
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; t.add(M.dark, rbox(0.30, 0.014, 0.035, 0.005), [Math.cos(a) * 0.40, 0.474, Math.sin(a) * 0.40], [0, -a, 0]); }
    await t.build(table);
  };

  /* ══ finished-goods bay ══════════════════════════════════ */
  const plinth = new THREE.Group(); plinth.position.x = FX; scene.add(plinth);
  PARTS.finish = async () => {
    const readyMat = pbr({ c: 0x9fa1a4, m: 0.80, r: 0.66, t: 'cast', s: 3.6, b: 0.4, g: 0.14 });
    const b = new Bag();
    b.add(M.dark, lathe([[0, 0], [0.70, 0], [0.72, 0.02], [0.72, 0.14], [0.70, 0.16], [0, 0.16]], 72)).add(M.navy, lathe([[0, 0.16], [0.60, 0.16], [0.60, 0.42], [0, 0.42]], 72)).add(M.chrome, lathe([[0.60, 0.40], [0.655, 0.405], [0.665, 0.42], [0.665, 0.452], [0.655, 0.466], [0.625, 0.468], [0.62, 0.462]], 96)).add(pbr({ ...CONTACT, key: 'plate', c: 0x5b626b, r: 0.6, m: 0.1, t: 'metal', s: 1.6, b: 0.12, g: 0.12 }), lathe([[0.622, 0.462], [0.620, 0.469], [0, 0.470]], 72));
    await b.build(plinth);
    const wood = pbr({ c: 0x8a6a45, r: 0.85, t: 'metal', s: 1.1, b: 0.6, g: 0.4, sc: 0x4a3622, sa: 0.6, s0: 0.45, s1: 0.75 });
    const w = new Bag();
    for (const [x, z, ry] of [[-1.95, -2.5, 0.12], [2.05, -2.7, -0.1]]) {
      await breathe();
      const c = Math.cos(ry), s = Math.sin(ry), at = (u, y, v) => [x + u * c + v * s, y, z - u * s + v * c];
      for (let i = 0; i < 7; i++) w.add(wood, rbox(0.115, 0.022, 1.0, 0.003), at(-0.54 + i * 0.18, 0.135, 0), [0, ry, 0]);
      for (const v of [-0.42, 0, 0.42]) w.add(wood, rbox(1.2, 0.022, 0.09, 0.003), at(0, 0.112, v), [0, ry, 0]).add(wood, rbox(1.2, 0.02, 0.09, 0.003), at(0, 0.012, v), [0, ry, 0]);
      for (const u of [-0.53, 0, 0.53]) for (const v of [-0.42, 0, 0.42]) w.add(wood, rbox(0.12, 0.08, 0.09, 0.004), at(u, 0.062, v), [0, ry, 0]);
    }
    await w.build(plinth);
    for (const [x, z, a] of [[-2.0, -2.72, 0.2], [-1.86, -2.22, 0.05], [2.08, -2.62, -0.08]]) { const m = new THREE.Mesh(castFine, readyMat); m.position.set(x, 0.148 + 0.235, z); m.rotation.y = a; m.castShadow = m.receiveShadow = true; plinth.add(m); }
  };

  /* ══ effects used in the steps ═══════════════════════════ */
  seed = 1977016905;
  const E = {
    bathSparks: sparks(70, { box: [0.5, 0.02, 0.5], dir: [0, 1, 0], spread: 0.45, v: [0.8, 3.0], life: 0.9, w: 0.0026, len: 0.022 }),
    tapSparks: sparks(120, { box: [0.10, 0.02, 0.10], dir: [0, 1, 0], spread: 0.70, v: [0.8, 3.1], life: 0.62, w: 0.0028, len: 0.022 }),
    pourSparks: sparks(90, { box: [0.08, 0.02, 0.08], dir: [0, 1, 0], spread: 0.8, v: [0.4, 2.2], life: 0.7, w: 0.0024, len: 0.020 }),
    cutSparks: sparks(260, { box: [0.03, 0.02, 0.02], dir: [-0.1, -0.7, 0.35], spread: 0.55, v: [0.5, 2.6], life: 0.9, w: 0.0030, len: 0.018 }),
    grind: sparks(520, { box: [0.05, 0.005, 0.03], dir: [-1, 0.10, 0.16], spread: 0.20, v: [2.2, 8.0], life: 0.62, w: 0.0022, len: 0.026, g: 7 }),
    shotL: sparks(420, { box: [0.10, 0.16, 0.20], dir: [0.82, -1, 0.20], spread: 0.20, v: [13, 17], life: 0.10, w: 0.0016, len: 0.014, g: 0, tint: [0.62, 0.70, 0.80] }),
    shotR: sparks(420, { box: [0.10, 0.16, 0.20], dir: [-0.82, -1, 0.20], spread: 0.20, v: [13, 17], life: 0.10, w: 0.0016, len: 0.014, g: 0, tint: [0.62, 0.70, 0.80] }),
    bounce: sparks(200, { box: [0.8, 0.4, 0.4], dir: [0, 0.4, 0.5], spread: 1.0, v: [1.5, 5.0], life: 0.45, w: 0.0016, len: 0.012, tint: [0.75, 0.72, 0.62] }),
    spectro: sparks(26, { box: [0.02, 0.004, 0.004], dir: [0, 0.2, 1], spread: 0.9, v: [0.2, 0.9], life: 0.28, w: 0.0012, len: 0.010, tint: [1.6, 2.0, 3.4] }),
    fume: smoke(26, { box: [0.45, 0.05, 0.45], wind: [0.05, 0.42, -0.04], life: 4.2, size: [0.35, 1.5], col: [0.16, 0.17, 0.19] }),
    haze: smoke(22, { box: [0.5, 0.05, 0.5], wind: [0.06, 0.38, -0.05], life: 4.0, size: [0.25, 1.1], col: [0.18, 0.19, 0.21] }),
    dust: smoke(34, { box: [1.9, 0.5, 1.2], wind: [0.0, 0.16, 0.10], life: 3.4, size: [0.45, 1.5], col: [0.30, 0.245, 0.18] }),
  };
  const licks = [flame(), flame(), flame()], gas = [flame({ blue: 1 }), flame({ blue: 1 })];


  /* scrap already lying in the crucible */
  const heapHeat = { value: 0 };
  const heap = new THREE.Group(); furnace.add(heap);
  const heapParts = async () => {
    seed = -207632238;
    const mat = pbr({ key: 'heap', c: 0x4a3a32, m: 0.55, r: 0.68, t: 'rust', s: 3, b: 0.6, g: 0.5, sc: 0x74391a, sa: 0.7, s0: 0.45, s1: 0.75, u: { uHeat: heapHeat }, head: 'uniform float uHeat;',
      body: 'float ht = uHeat*(.84 + .26*td.b); glow = heat(ht)*smoothstep(.02, .3, uHeat); diffuseColor.rgb *= (1. - .6*smoothstep(0., .4, uHeat))*mix(.35, 1., smoothstep(.9, 1.5, vP.y));' });
    await soon(mat);
    const b = new Bag();
    for (let i = 0; i < 74; i++) {
      await breathe();
      const a = rnd() * TAU, r = Math.sqrt(rnd()) * 0.30, y = lerp(0.86, 1.40, i / 73), k = i % 4;
      b.add(mat, k === 0 ? rbox(rr(0.12, 0.24), rr(0.014, 0.03), rr(0.08, 0.15), 0.004) : k === 1 ? cyl(rr(0.012, 0.02), rr(0.2, 0.34), 8) : k === 2 ? rbox(rr(0.07, 0.12), rr(0.05, 0.08), rr(0.08, 0.13), 0.008) : lathe([[0.034, -0.05], [0.044, -0.05], [0.044, 0.05], [0.034, 0.05], [0.034, -0.05]], 14), [Math.cos(a) * r, y, Math.sin(a) * r], [rr(-0.7, 0.7) + (k === 1 ? 1.4 : 0), rnd() * 6, rr(-0.7, 0.7)]);
    }
    await b.build(heap);
  };

  /* ══ views ═══════════════════════════════════════════════
     progress, centre x y z, width and height that must stay in
     sight, camera direction and height (degrees), exposure.
     "cut" starts a new shot after a short dip to dark.       */
  const VIEWS = [
    [0.00, 0.14, 1.52, 0, 2.95, 3.20, 30, 9, 1.22],
    [0.42, 0.08, 1.46, 0, 2.85, 3.00, 26, 12, 1.22],
    [0.80, 0.12, 1.42, 0, 2.5, 2.60, 24, 18, 1.18],
    [1.18, 0.08, 1.46, 0, 1.75, 1.60, 20, 40, 1.05],
    [2.02, 0.08, 1.52, 0, 1.70, 1.60, 8, 34, 1.0],
    [2.34, 0.10, 1.62, 0, 1.75, 1.70, 4, 28, 1.0],
    [2.34, LX + 0.02, 1.02, 0.05, 2.15, 1.30, 16, 12, 0.92, 'cut'],
    [2.56, LX + 0.02, 1.10, 0.05, 1.85, 0.95, 10, 12, 0.92],
    [3.00, LX + 0.10, 1.12, 0.02, 1.75, 0.92, 4, 9, 0.92],
    [3.00, 0.46, 1.40, 0, 3.10, 2.85, 22, 12, 1.15, 'cut'],
    [3.24, 0.44, 1.46, 0, 3.30, 2.95, 8, 14, 1.08],
    [3.88, 0.46, 1.62, 0, 3.30, 3.25, 4, 12, 1.05],
    [4.26, MX - 0.62, 1.42, 0, 2.7, 2.35, 16, 9, 1.08],
    [4.42, MX - 0.28, 1.18, 0, 2.05, 1.75, 13, 11, 1.05],
    [5.00, MX - 0.20, 0.98, 0, 1.95, 1.45, 9, 11, 1.05],
    [5.00, MX - 0.15, 1.00, 0, 2.6, 1.95, 24, 14, 1.20, 'cut'],
    [5.40, MX - 0.15, 0.86, 0, 2.5, 1.60, 20, 15, 1.20],
    [6.00, MX - 0.12, 0.76, 0, 1.95, 1.35, 12, 15, 1.22],
    [6.00, MX - 0.16, 0.84, 0, 1.70, 1.20, 20, 14, 1.12, 'cut'],
    [6.36, MX - 0.02, 0.86, 0, 1.60, 1.15, 14, 12, 1.12],
    [6.50, MX + 0.08, 0.96, 0, 1.85, 1.30, 12, 10, 1.05],
    [6.71, MX - 0.02, 0.94, 0, 1.85, 1.30, 6, 9, 1.05],
    [6.71, BX, 1.12, -0.1, 2.35, 2.05, -10, 6, 1.12, 'cut'],
    [7.00, BX, 1.00, 0, 1.95, 1.70, 6, 6, 1.15],
    [7.00, FX, 0.76, 0, 1.40, 1.22, 24, 11, 1.18, 'cut'],
    [8.00, FX, 0.76, 0, 1.26, 1.12, 14, 13, 1.18],
  ];
  const CUTS = VIEWS.filter((v) => v[9]).map((v) => v[0]);
  const shotOf = (p) => CUTS.reduce((n, c) => n + (p >= c ? 1 : 0), 0);
  const view = new Float64Array(8);
  function viewAt(p) {
    let i = 0;
    while (i < VIEWS.length - 2 && (p >= VIEWS[i + 1][0])) i++;
    const a = VIEWS[i], b = VIEWS[i + 1], t = b[9] ? 0 : ease((p - a[0]) / (b[0] - a[0] || 1));
    for (let k = 0; k < 8; k++) view[k] = lerp(a[k + 1], b[k + 1], t);
  }

  const safe = { x: 0, y: 0, w: 1, h: 1 }, look = { x: 0, y: 0 };
  function aim(p, t) {
    viewAt(p);
    const [cx, cy, cz, w, h, az, el, ex] = view;
    const ppm = Math.min(safe.w / w, safe.h / h);             // pixels per metre at the subject
    const dist = 2.15 * Math.max(w, h * 1.05);
    camera.fov = 2 * Math.atan(H / (2 * ppm * dist)) / RAD;
    const a = (az + Math.sin(t * 0.22) * 0.9 + look.x * 3) * RAD, e = Math.max(2, el + Math.sin(t * 0.17 + 1) * 0.35 - look.y * 1.6) * RAD;
    camera.position.set(cx + dist * Math.cos(e) * Math.sin(a), cy + dist * Math.sin(e), cz + dist * Math.cos(e) * Math.cos(a));
    camera.lookAt(cx, cy, cz);
    camera.near = dist * 0.18; camera.far = dist + 34;
    camera.setViewOffset(W, H, W / 2 - (safe.x + safe.w / 2), H / 2 - (safe.y + safe.h / 2), W, H);
    scene.fog.density = 0.40 / dist;
    renderer.toneMappingExposure = ex;

    // key light and its shadow follow the view, moved in whole shadow pixels so edges stay calm
    const s = 5.4 / Math.max(512, q.shadow);
    const tx = Math.round(cx / s) * s, ty = Math.round(cy / s) * s, tz = Math.round(cz / s) * s;
    key.target.position.set(tx, ty, tz); key.position.set(tx, ty, tz).addScaledVector(KEYDIR, 0.95);
    back.target.position.set(cx, cy, cz); back.position.set(cx - 3.2, cy + 3.4, cz - 5);
  }

  /* ══ timeline ════════════════════════════════════════════ */
  const flick = (t, k = 0) => 0.86 + 0.09 * Math.sin(t * 13.1 + k) + 0.05 * Math.sin(t * 29.7 + k * 2);
  const set = (m, on) => { m.visible = on; return on; };
  const fxOn = (m, amt) => { m.visible = amt > 0.004; m.userData.u.uAmt.value = amt; };
  const light = (l, x, y, z, k, color) => { l.position.set(x, y, z); l.intensity = k; if (color !== undefined) l.color.setHex(color); };
  const tmpM = new THREE.Matrix4();

  let shotT = 0;                                     // time at which the present shot began
  function update(p, t) {
    const inFurnace = p < 2.34 || (p >= 3 && p < 4.3), inLab = p >= 2.34 && p < 3, inMould = p >= 3.85 && p < 6.71, inBlast = p >= 6.71 && p < 7, inFinal = p >= 7;
    lab.visible = inLab; furnace.visible = inFurnace; mould.visible = p >= 3.85 && p < 6; chamber.visible = inBlast; plinth.visible = inFinal;
    for (const m of effects) m.visible = false;
    licks.forEach((m) => { m.visible = false; }); gas.forEach((m) => { m.visible = false; });
    let kA = 0, kB = 0;

    /* 1 · scrap charging: the magnet carries the scrap over the furnace and lets go */
    const over = seg(p, 0.02, 0.32), away = seg(p, 0.74, 1.12);
    if (set(magnet, p < 1.15)) {
      magnet.position.set(lerp(lerp(0.92, 0, over), -1.5, away), lerp(lerp(2.86, 2.36, over), 3.7, away), lerp(lerp(-0.30, 0, over), -0.8, away));
      magnet.rotation.set(Math.sin(t * 1.1) * 0.012, 0.3, Math.sin(t * 0.9 + 1) * 0.016 + (over * (1 - over)) * 0.10);
    }
    if (inFurnace && p < 2) for (const m of scraps) {
      const u = m.userData, f = lin(p, 0.36 + u.delay * 0.62, 0.36 + u.delay * 0.62 + 0.17), y = f * f;
      const warm = seg(p, 1.10 + u.h * 0.20, 1.40 + u.h * 0.22), sink = seg(p, 1.34 + u.h * 0.20, 1.58 + u.h * 0.22);
      m.visible = sink < 1;
      if (f >= 1) { m.position.copy(u.to); m.quaternion.copy(u.qTo); m.position.y -= sink * (0.32 + u.h * 0.32); u.heat.value = warm * 0.98; } else {
        m.position.copy(magnet.position).add(u.from);
        m.position.set(lerp(m.position.x, u.to.x, f), lerp(m.position.y, u.to.y, y), lerp(m.position.z, u.to.z, f)); m.quaternion.slerpQuaternions(u.qFrom, u.qTo, ease(f)); u.heat.value = 0;
      }
    } else for (const m of scraps) m.visible = false;
    const heapSink = seg(p, 1.24, 1.62);
    if (set(heap, inFurnace && p < 1.64)) { heap.position.y = -heapSink * 0.55; heapHeat.value = seg(p, 1.06, 1.36) * 0.95; }

    /* 2 · melting: glow from below, the bath rises, slag floats */
    const melt = seg(p, 1.14, 1.70), tap = p >= 3;
    let level = lerp(0.84, 1.50, melt), theta = 0;
    if (tap) {
      theta = (14 * seg(p, 3.05, 3.17) + 60 * lin(p, 3.17, 3.82) - 74 * seg(p, 3.85, 4.06)) * RAD;
      level = lerp(lerp(1.50, LIP[1] + 0.020, seg(p, 3.05, 3.17)), 1.05, seg(p, 3.82, 3.95));
    }
    tilt.rotation.z = -theta;
    for (const g of rams) {                          // cylinders reach to the lower corner of the body
      const bx = 0.25 - LIP[0], by = 0.43 - LIP[1], c = Math.cos(theta), s = Math.sin(theta), X = LIP[0] + bx * c + by * s, Y = LIP[1] - bx * s + by * c, dx = X - g.position.x, dy = Y - g.position.y, L = Math.hypot(dx, dy);
      g.rotation.z = -Math.atan2(dx, dy); g.userData.rod.scale.y = Math.max(0.2, (L - 0.3) / 0.95); g.userData.rod.position.y = 0.3 + (L - 0.3) / 2;
    }
    furnace.updateMatrixWorld(true);
    if (set(bath, inFurnace && p > 1.13 && p < 3.97)) {
      const u = bath.material.uniforms;
      bath.position.set(0.32, level, 0); u.uInv.value.copy(tmpM.copy(body.matrixWorld).invert());
      u.uTemp.value = lerp(0.74, 1.0, seg(p, 1.14, 1.62)); u.uSlag.value = tap ? 0.12 : lerp(1.3, 0.22, seg(p, 1.55, 1.95)); u.uPull.value = tap ? seg(p, 3.1, 3.3) : 0;
      u.uC.value.set(0, 0);
    }
    fHeat.value = tap ? lerp(0.95, 0.62, seg(p, 3.85, 4.2)) : seg(p, 1.08, 1.55) * 0.92;
    if (inFurnace && p > 1.05 && p < 2.34) {
      const g = seg(p, 1.08, 1.6);
      light(hotA, 0, level + 0.62, 0.05, 6.0 * g * flick(t), 0xff9440); kA = 1;
      light(hotB, 0, level + 0.16, 0, 0.55 * g, 0xff7a26); kB = 1;
      E.bathSparks.userData.u.uO.value.set(0, level + 0.01, 0); fxOn(E.bathSparks, (0.10 + 0.5 * seg(p, 1.3, 1.5) * (1 - seg(p, 1.7, 1.95))) * seg(p, 1.25, 1.4));
      E.fume.userData.u.uO.value.set(0, 1.75, 0); E.fume.userData.u.uGlow.value.setRGB(0.30 * g, 0.12 * g, 0.03 * g); fxOn(E.fume, 0.30 * seg(p, 1.15, 1.5));
      const k = seg(p, 1.18, 1.34) * (1 - seg(p, 1.60, 1.82));
      licks.forEach((m, i) => { m.visible = k > 0.01; m.position.set([-0.17, 0.13, 0.02][i], Math.max(level, 1.34) + 0.02, [0.02, 0.10, -0.18][i]); m.scale.set(0.24, 0.55 * k, 1); m.material.uniforms.uAmt.value = 0.55 * k; });
    }

    /* sample: a spoon dips into the bath */
    if (set(spoon, p > 2.02 && p < 2.34)) {
      const dn = seg(p, 2.03, 2.13), up = seg(p, 2.18, 2.31);
      spoon.position.set(lerp(lerp(0.42, 0.06, dn), 0.20, up), lerp(lerp(2.35, level + 0.005, dn), 2.02, up), lerp(lerp(0.55, 0.06, dn), 0.30, up));
      spoon.rotation.set(0, 0.55, 0); cupHeat.value = p > 2.15 ? lerp(1, 0.86, up) : 0.0;
    }

    /* 3 · spectrometer: disc on the stand, spark, element bars */
    if (inLab) {
      const put = seg(p, 2.40, 2.50), hold = seg(p, 2.50, 2.56), on = p > 2.575 && p < 2.80;
      discs[3].position.set(-0.25, lerp(1.34, 1.098, put), lerp(0.42, 0.15, put)); discs[3].rotation.set((1 - put) * 0.9, 0, 0);
      clampArm.position.set(-0.13, lerp(1.32, 1.195, hold), 0.07); clampArm.rotation.y = lerp(0.9, 0, hold);
      const fl = on ? (0.55 + 0.45 * Math.sin(t * 47) * Math.sin(t * 31.3)) : 0;
      flash.visible = on; flash.material.color.setRGB(3.5 * fl, 4.6 * fl, 8 * fl);
      if (on) { light(hotB, LX - 0.25, 1.16, 0.34, 0.9 * fl, 0x9fc4ff); kB = 1; E.spectro.userData.u.uO.value.set(LX - 0.25, 1.09, 0.188); fxOn(E.spectro, 0.9); }
      light(hotA, LX + 0.9, 2.5, 1.3, 3.0, 0xe9f2ff); kA = 1;
      drawScreen(lin(p, 2.60, 2.86));
    }

    /* 4 · tapping, 5 · carrying the ladle to the mould */
    const go = seg(p, 3.92, 4.24), leave = seg(p, 4.70, 4.90);
    const ladleOn = p >= 3 && p < 4.92;
    ladle.visible = hook.visible = ladleOn;
    crane.visible = ladleOn || (p >= 5 && p < 5.42) || magnet.visible;
    let fill = lerp(-0.40, 0.235, lin(p, 3.205, 3.83)), pour = 0;
    if (p > 4) {
      pour = 13 * seg(p, 4.26, 4.35) + 44 * lin(p, 4.35, 4.66) - 57 * seg(p, 4.68, 4.82);
      fill = lerp(0.235, -0.30, seg(p, 4.33, 4.68));
    }
    if (ladleOn) {
      ladle.position.set(lerp(1.30, 6.54, go) - leave * 1.6, lerp(0.70, 1.99, seg(p, 3.89, 4.16)) + leave * 0.8, 0);
      ladle.rotation.z = Math.sin(t * 0.8) * 0.004 + go * (1 - go) * -0.10;
      pot.rotation.z = -pour * RAD;
      ladle.updateMatrixWorld(true);
      crane.position.x = ladle.position.x; hook.position.set(ladle.position.x, ladle.position.y + 1.165, 0); hook.rotation.y = 0;
      const lip = V3(LADLELIP[0], LADLELIP[1], 0).applyMatrix4(pot.matrixWorld);
      const pouring = p > 4.34 && p < 4.69, lv = pouring ? lip.y + 0.012 : ladle.position.y + fill;
      if (set(ladleMetal, p > 3.205 && p < 4.86)) {
        const u = ladleMetal.material.uniforms;
        ladleMetal.position.set(ladle.position.x + 0.12, p > 4.69 ? ladle.position.y - 0.28 : lv, 0); u.uInv.value.copy(tmpM.copy(pot.matrixWorld).invert()); u.uC.value.set(ladle.position.x, 0);
        u.uTemp.value = 1 - 0.04 * go; u.uSlag.value = 0.15 + 0.55 * go; u.uPull.value = p < 3.85 ? 0.7 : pouring ? 0.8 : 0;
      }
      lHeat.value = seg(p, 3.21, 3.5) * 0.92 * (1 - 0.3 * leave);

      const s1 = tapStream.material.uniforms, on1 = p > 3.165 && p < 3.87;
      if (set(tapStream, on1)) {
        const h = LIP[1] + 0.012 - (ladle.position.y + fill);
        s1.uA.value.set(LIP[0] - 0.012, LIP[1] + 0.016, 0); s1.uH.value = h; s1.uSpan.value.set(seg(p, 3.83, 3.865), seg(p, 3.165, 3.21));
        const x = LIP[0] + 0.62 * Math.sqrt(2 * h / 9.81), k = seg(p, 3.20, 3.24) * (1 - seg(p, 3.84, 3.87));
        E.tapSparks.userData.u.uO.value.set(x, ladle.position.y + fill + 0.02, 0); E.tapSparks.userData.u.uFloor.value = ladle.position.y + fill - 0.02; fxOn(E.tapSparks, 0.8 * k);
        light(hotA, 1.30, 1.55, 0.42, 6.5 * k * flick(t), 0xff9a48); kA = 1;
      }
      if (p >= 3 && p < 4.0) {
        light(hotB, ladle.position.x, ladle.position.y + 0.75, 0.1, 4.2 * seg(p, 3.22, 3.6) * flick(t, 2), 0xff8a36); kB = 1;
        E.haze.userData.u.uO.value.set(1.25, 1.35, 0); E.haze.userData.u.uGlow.value.setRGB(0.26, 0.10, 0.025); fxOn(E.haze, 0.26 * seg(p, 3.2, 3.4) * (1 - seg(p, 3.86, 3.98)));
        if (!kA) { light(hotA, 0.5, 1.9, 0.2, 4 * (1 - seg(p, 3.9, 4)), 0xff9440); kA = 1; }
      }
      const s2 = pourStream.material.uniforms, on2 = p > 4.345 && p < 4.70;
      if (set(pourStream, on2)) {
        const cupY = PART + 0.555, h = Math.max(0.05, lip.y - cupY);
        s2.uA.value.set(lip.x - 0.008, lip.y + 0.010, 0); s2.uH.value = h; s2.uSpan.value.set(seg(p, 4.675, 4.70), seg(p, 4.345, 4.375));
        // keep the stream inside the pouring cup while the ladle turns
        s2.uV.value = clamp((MX - 0.74 - lip.x) / Math.sqrt(2 * h / 9.81), 0.12, 1.1);
        const k = seg(p, 4.37, 4.40) * (1 - seg(p, 4.67, 4.70));
        E.pourSparks.userData.u.uO.value.set(MX - 0.74, cupY + 0.02, 0); E.pourSparks.userData.u.uFloor.value = PART + 0.52; fxOn(E.pourSparks, 0.8 * k);
      }
      if (p >= 4.0) {
        light(hotB, ladle.position.x + 0.1, ladle.position.y + 0.7, 0.15, 1.5 * (1 - leave) * flick(t, 2), 0xff8a36); kB = 1;
        light(hotA, MX - 0.60, PART + 0.86, 0.50, 3.0 * seg(p, 4.35, 4.42) * (1 - seg(p, 4.68, 4.95)) * flick(t), 0xff9a48); kA = 1;
      }
    } else { tapStream.visible = pourStream.visible = ladleMetal.visible = false; }

    /* 5 · mould: cut open, filled, solidifying */
    if (mould.visible) {
      const cutZ = lerp(0.62, 0, seg(p, 4.22, 4.38)), isCut = p > 4.22 && p < 5, cold = p >= 5;
      cutPlane.constant = isCut ? cutZ : 5;
      if (set(capFront, isCut && cutZ < 0.54)) capFront.position.z = cutZ - 0.001;
      su.uLevel.value = cold ? 0.5 : p > 4.37 ? lerp(-0.232, 0.500, Math.pow(lin(p, 4.38, 4.67), 0.9)) : -1;
      su.uSolid.value = cold ? 1.6 : lin(p, 4.72, 4.98);
      const hotTop = !cold && p > 4.37;
      if (set(cupMetal, hotTop && cutZ > -1)) {
        const drop = seg(p, 4.68, 4.74);
        cupMetal.position.set(-0.74, lerp(0.562, 0.522, drop), 0); cupMetal.scale.setScalar(lerp(0.95, 0.60, drop)); cupMetal.material.uniforms.uT.value = lerp(1, 0.50, su.uSolid.value);
      }
      const lift = seg(p, 5.08, 5.36);
      if (set(flasks, p < 5.38)) flasks.position.y = lift * 2.6;
      slings.visible = cold;
      if (cold && p < 5.42) {
        hook.visible = true; crane.position.x = MX + SX;
        hook.position.set(MX + SX, PART + 1.535 + lift * 2.6, 0);
      }
      const whole = p < 5.385;
      set(sandTop, whole); sandTop.userData.block.visible = cold;
      if (lumps.mesh && set(lumps.mesh, cold && !whole)) lumps.pose(lin(p, 5.42, 5.76), (seg(p, 5.385, 5.40) * (1 - seg(p, 5.46, 5.54)) + 0.5 * seg(p, 5.78, 5.80) * (1 - seg(p, 5.92, 5.96))) * (0.6 + 0.4 * Math.sin(t * 60)), lin(p, 5.77, 5.94));
      if (cold) { const k = seg(p, 5.38, 5.48) * (1 - 0.7 * seg(p, 5.66, 5.78)) * (1 - seg(p, 5.90, 5.99)); E.dust.userData.u.uO.value.set(MX + SX, 0.62, 0.1); fxOn(E.dust, 0.42 * k); }
      if (isCut) {
        const k = seg(p, 4.46, 4.52) * (1 - seg(p, 4.74, 4.90));
        gas.forEach((m, i) => { m.visible = k > 0.01; m.position.set(MX + (i ? -0.4125 : 0.4125), PART + 0.50, -0.02); m.scale.set(0.15, 0.30 * k, 1); m.material.uniforms.uAmt.value = 0.8 * k; });
        E.haze.userData.u.uO.value.set(MX - 0.15, PART + 0.66, -0.1); E.haze.userData.u.uGlow.value.setRGB(0.10, 0.045, 0.015); fxOn(E.haze, 0.17 * seg(p, 4.42, 4.55));
      }
    } else { cupMetal.visible = false; cutPlane.constant = 5; }
    set(loose, p > 5.46 && p < 6); if (loose.visible) { const k = seg(p, 5.46, 5.78); loose.scale.set(0.6 + 0.4 * k, 1, 0.6 + 0.4 * k); loose.children.forEach((m) => { m.scale.y = Math.max(0.01, k); }); loose.position.set((MX + SX) * (1 - loose.scale.x), 0, 0); }

    /* the casting itself, from knock-out to dispatch */
    const lieY = DECK + 0.237;
    if (set(casting, p >= 5.3)) {
      if (p < 6.71) {
        const f = lin(p, 5.60, 5.67);
        casting.position.set(MX, p < 6 ? lerp(PART, lieY, f * f) : lieY, 0); casting.quaternion.copy(lying);
      } else if (p < 7) { casting.position.set(BX, 0.48 + 0.235, 0); casting.rotation.set(0, t * 0.9 + p * 9, 0); spin.value = casting.rotation.y; }
      else { casting.position.set(FX, 0.47 + 0.235, 0); casting.rotation.set(0, -0.45 + (t - shotT) * 0.30, 0); spin.value = casting.rotation.y; }
      /* 7 · gate and risers are gas cut, stubs ground */
      const gateCut = lin(p, 6.035, 6.10), cutA = lin(p, 6.155, 6.235), cutB = lin(p, 6.285, 6.365);
      const heatOf = (a, b, c) => seg(p, a, b) * (1 - 0.95 * seg(p, b, c));
      cu.uCut.value.set(heatOf(6.16, 6.23, 6.40), heatOf(6.29, 6.36, 6.52), heatOf(6.04, 6.10, 6.26));
      const gf = seg(p, 6.105, 6.16);
      if (set(gateMesh, p < 6.71)) { const a = -gf * gf * Math.PI / 2, c = Math.cos(a), s = Math.sin(a); gateMesh.rotation.x = a; gateMesh.position.set(-0.13 * gf, -0.194 + 0.194 * c - 0.043 * (1 - c) + 0.0 * s, 0.194 * s + 0.16 * gf); }
      [6.24, 6.37].forEach((at, i) => {              // a cut riser topples over the back
        const f = seg(p, at, at + 0.075), m = risers[i];
        if (set(m, p < 6.71)) { m.rotation.x = -f * 1.62; m.position.set(0, lerp(0, -0.150, f * f) + 0.20 * f * (1 - f), lerp(0, -0.50, f)); }
      });
      const gA = seg(p, 6.485, 6.565), gB = seg(p, 6.605, 6.675);
      stubs[0].scale.y = 1 - 0.09 * gA; stubs[1].scale.y = 1 - 0.09 * gB; stubs[0].visible = gA < 1; stubs[1].visible = gB < 1;
      cu.uGround.value.set(gA, gB, p > 6.6 ? 1 : 0);
      cu.uClean.value = p < 6.71 ? -1 : p < 7 ? lerp(-0.25, 1.35, lin(p, 6.75, 6.955)) : 3;

      const cutting = p > 6.0 && p < 6.42;
      if (set(torch, cutting)) {
        const at = (a, b) => seg(p, a, b), y = lieY + 0.25;
        const P0 = [MX - 0.458, lieY - 0.142 - 0.058 * gateCut, 0.125], PA = [MX + 0.4125 + 0.052 - 0.104 * cutA, y, 0.075], PB = [MX - 0.4125 + 0.052 - 0.104 * cutB, y, 0.075], P9 = [MX + 1.1, y + 0.5, 0.9];
        const m1 = at(6.11, 6.15), m2 = at(6.24, 6.28), m3 = at(6.37, 6.42), m0 = 1 - at(6.0, 6.03);
        for (let k = 0; k < 3; k++) torch.position.setComponent(k, lerp(lerp(lerp(P0[k], PA[k], m1), PB[k], m2), P9[k], m3) + (k === 2 ? 0.35 * m0 : 0) + (k === 2 ? 0.16 * Math.sin(Math.PI * m1) + 0.16 * Math.sin(Math.PI * m2) : 0));
        const busy = (gateCut > 0 && gateCut < 1) || (cutA > 0 && cutA < 1) || (cutB > 0 && cutB < 1);
        jet.scale.set(1, 1 + 0.06 * Math.sin(t * 70), 1);
        if (busy) { E.cutSparks.userData.u.uO.value.set(torch.position.x, torch.position.y, torch.position.z - 0.10); fxOn(E.cutSparks, 0.9); light(hotA, torch.position.x + 0.05, torch.position.y + 0.04, torch.position.z + 0.12, 0.75 * flick(t * 2), 0xffa858); kA = 1; }
        else { light(hotA, torch.position.x, torch.position.y + 0.05, torch.position.z + 0.14, 0.12, 0x86b4ff); kA = 1; }
      }
      if (set(grinder, p > 6.42 && p < 6.71)) {
        const inn = seg(p, 6.425, 6.485), mv = seg(p, 6.565, 6.605), out = seg(p, 6.678, 6.71), sw = Math.sin(t * 3.1) * 0.022;
        const down = lieY + 0.235 + 0.170, hA = 0.019 * (1 - gA), hB = 0.019 * (1 - gB);
        grinder.position.set(lerp(lerp(MX + 1.25, MX + 0.4125, inn), MX - 0.4125, mv) + sw + out * 0.9, lerp(lerp(2.1, down + hA, inn), down + hB, mv) + 0.10 * Math.sin(Math.PI * mv) + out * 0.8, 0);
        grinder.rotation.z = 0.03 + 0.10 * (1 - inn) + sw * 0.3; wheel.rotation.z = -t * 46;
        const touch = (p > 6.485 && p < 6.567) || (p > 6.603 && p < 6.678);
        if (touch) { E.grind.userData.u.uO.value.set(grinder.position.x, grinder.position.y - 0.168, 0); E.grind.userData.u.uFloor.value = DECK + 0.004; fxOn(E.grind, 0.9); light(hotA, grinder.position.x - 0.34, grinder.position.y - 0.10, 0.34, 1.5 * flick(t * 2.2), 0xffb066); kA = 1; }
      }
      if (inBlast) {
        const k = seg(p, 6.735, 6.76) * (1 - seg(p, 6.965, 6.985));
        E.shotL.userData.u.uO.value.set(BX - 0.86, 1.80, -0.26); E.shotR.userData.u.uO.value.set(BX + 0.86, 1.80, -0.26); fxOn(E.shotL, k); fxOn(E.shotR, k);
        E.bounce.userData.u.uO.value.set(BX, 0.82, 0.02); E.bounce.userData.u.uFloor.value = 0.14; fxOn(E.bounce, 0.7 * k);
        light(hotA, BX, 2.05, 0.55, 7.5, 0xf4f1e6); light(hotB, BX - 0.7, 1.6, 0.8, 1.6, 0xbcd6ff); kA = kB = 1;
      }
      if (inFinal) { light(hotA, FX + 1.5, 1.9, 1.7, 4.2, 0xffe2bd); light(hotB, FX - 1.7, 1.5, -0.5, 4.0, 0x7fb8ff); kA = kB = 1; }
    } else { torch.visible = grinder.visible = false; }
    if (!kA) hotA.intensity = 0;
    if (!kB) hotB.intensity = 0;
    if (crane.visible && magnet.visible) crane.position.x = magnet.position.x;
    if (hook.visible) { const L = 5.95 - (hook.position.y + 0.55); for (const r of ropes) { r.scale.y = Math.max(0.05, L); r.position.y = 0.55 + L / 2; } }
    su.uCam.value.set(camera.position.x - MX, camera.position.y - PART, camera.position.z);
  }

  /* ══ picture: HDR target, bloom, tone mapping ════════════ */
  const post = { scene: null, mips: [] };
  const down = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { tSrc: { value: null }, uPx: { value: new THREE.Vector2() }, uFirst: { value: 0 } },
    vertexShader: VS_QUAD,
    fragmentShader: /* glsl */`
      uniform sampler2D tSrc; uniform vec2 uPx; uniform float uFirst; varying vec2 vUv;
      vec3 s(float x, float y){ vec3 c = min(texture2D(tSrc, vUv + vec2(x, y)*uPx).rgb, vec3(30.)); return any(isnan(c)) ? vec3(0.) : c; }
      float w(vec3 c){ return 1. / (1. + max(c.r, max(c.g, c.b))); }
      void main(){
        vec3 a = s(-2., 2.), b = s(0., 2.), c = s(2., 2.), d = s(-2., 0.), e = s(0., 0.), f = s(2., 0.), g = s(-2., -2.), h = s(0., -2.), i = s(2., -2.);
        vec3 j = s(-1., 1.), k = s(1., 1.), l = s(-1., -1.), m = s(1., -1.), o;
        if (uFirst > .5) {
          vec3 b0 = (j + k + l + m)*.25, b1 = (a + b + d + e)*.25, b2 = (b + c + e + f)*.25, b3 = (d + e + g + h)*.25, b4 = (e + f + h + i)*.25;
          float w0 = w(b0)*.5, w1 = w(b1)*.125, w2 = w(b2)*.125, w3 = w(b3)*.125, w4 = w(b4)*.125;
          o = (b0*w0 + b1*w1 + b2*w2 + b3*w3 + b4*w4) / (w0 + w1 + w2 + w3 + w4);
          float br = max(o.r, max(o.g, o.b));
          float soft = clamp(br - .7, 0., .9); soft = soft*soft / 1.8;
          o *= max(soft, br - 1.15) / max(br, 1e-4);
        } else o = e*.125 + (a + c + g + i)*.03125 + (b + d + f + h)*.0625 + (j + k + l + m)*.125;
        gl_FragColor = vec4(max(o, 0.), 1.);
      }`,
  });
  const up = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    uniforms: { tSrc: { value: null }, uPx: { value: new THREE.Vector2() }, uK: { value: 0.85 } },
    vertexShader: VS_QUAD,
    fragmentShader: /* glsl */`
      uniform sampler2D tSrc; uniform vec2 uPx; uniform float uK; varying vec2 vUv;
      vec3 s(float x, float y){ return texture2D(tSrc, vUv + vec2(x, y)*uPx).rgb; }
      void main(){
        vec3 c = s(0., 0.)*4. + (s(-1., 0.) + s(1., 0.) + s(0., -1.) + s(0., 1.))*2. + s(-1., -1.) + s(1., -1.) + s(-1., 1.) + s(1., 1.);
        gl_FragColor = vec4(c / 16. * uK, 1.);
      }`,
  });
  const final = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { tScene: { value: null }, tBloom: { value: null }, uTime: time, uAspect: { value: 1 }, uFade: { value: 0 } },
    vertexShader: VS_QUAD,
    fragmentShader: /* glsl */`
      uniform sampler2D tScene, tBloom; uniform float uTime, uAspect, uFade; varying vec2 vUv;
      float n21(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)))*43758.5453); }
      void main(){
        // hot air shimmers just above the metal
        vec3 below = texture2D(tBloom, vUv - vec2(0., .05)).rgb;
        float haze = smoothstep(.2, 2., below.r) * .00045;
        vec2 uv = vUv + haze*vec2(sin(vUv.y*150. - uTime*9.) + sin(vUv.y*83. + vUv.x*60. - uTime*6.), cos(vUv.x*120. + vUv.y*70. - uTime*7.));
        vec3 c = texture2D(tScene, uv).rgb + texture2D(tBloom, vUv).rgb * .16;
        vec2 q = (vUv - .5) * vec2(min(uAspect, 1.6)*.8, 1.);
        c *= mix(1., .62, smoothstep(.30, .95, length(q)));
        c *= 1. - uFade;
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb += (n21(vUv*917. + fract(uTime)) - .5)*.018;
      }`,
  });

  const passes = hdrOK ? [...early(down, small), ...early(up, small), ...early(final, null)] : [];

  let W = 0, H = 0, smooth = true, hdr = hdrOK;
  const complete = (t) => { const gl = renderer.getContext(); renderer.setRenderTarget(t); const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; renderer.setRenderTarget(null); return ok; };
  function makeTargets() {
    post.scene?.dispose(); post.mips.forEach((t) => t.dispose());
    post.scene = null; post.mips = [];
    if (!hdr || !W) return;
    const w = renderer.domElement.width, h = renderer.domElement.height;
    post.scene = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: smooth ? q.samples : 0, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    if (!complete(post.scene)) { if (smooth && q.samples) smooth = false; else hdr = false; makeTargets(); return; }
    let mw = w, mh = h;
    for (let i = 0; i < q.mips; i++) {
      mw = Math.max(2, mw >> 1); mh = Math.max(2, mh >> 1);
      post.mips.push(new THREE.WebGLRenderTarget(mw, mh, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }));
    }
  }
  function draw() {
    renderer.info.reset();
    if (!post.scene) { renderer.setRenderTarget(null); renderer.render(scene, camera); return; }
    renderer.setRenderTarget(post.scene);
    renderer.render(scene, camera);
    let src = post.scene;
    post.mips.forEach((t, i) => {
      down.uniforms.tSrc.value = src.texture; down.uniforms.uPx.value.set(1 / src.width, 1 / src.height); down.uniforms.uFirst.value = i === 0 ? 1 : 0;
      pass(down, t); src = t;
    });
    renderer.autoClear = false;
    for (let i = post.mips.length - 1; i > 0; i--) {
      up.uniforms.tSrc.value = post.mips[i].texture; up.uniforms.uPx.value.set(1 / post.mips[i].width, 1 / post.mips[i].height);
      pass(up, post.mips[i - 1]);
    }
    renderer.autoClear = true;
    final.uniforms.tScene.value = post.scene.texture; final.uniforms.tBloom.value = post.mips[0].texture;
    pass(final, null);
  }

  /* rect: part of the canvas that is not covered by the text card and buttons */
  function resize(w, h, rect) {
    W = w; H = h;
    Object.assign(safe, rect);
    const dpr = Math.min(window.devicePixelRatio || 1, q.dpr, Math.sqrt(q.pixels / (w * h)));
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    aspect.value = camera.aspect; minW.value = 1.1 / (h * dpr);
    final.uniforms.uAspect.value = camera.aspect;
    makeTargets();
  }
  function setTier(n) {
    tier = clamp(n, 0, TIERS.length - 1); q = TIERS[tier];
    key.shadow.normalBias = 7.4 / q.shadow;          // a little more than one shadow pixel
    if (key.shadow.mapSize.x !== q.shadow) { key.shadow.mapSize.set(q.shadow, q.shadow); key.shadow.map?.dispose(); key.shadow.map = null; }
    for (const m of effects) m.geometry.instanceCount = Math.max(6, Math.round(m.userData.n * q.fx));
    if (W) resize(W, H, safe);
  }
  setTier(tier);

  let shot = -1, fade = 0;
  /* dt = 0: show exactly p at once (used for the first frame) */
  function render(p, t, dt = 0) {
    time.value = t;
    const want = shotOf(p);
    if (shot < 0 || !dt) { if (shot !== want) shotT = t; shot = want; fade = 0; }
    if (want !== shot) {
      fade += dt / 0.16;
      if (fade >= 1) { shot = want; fade = 1; shotT = t; } else p = clamp(p, shot ? CUTS[shot - 1] : 0, shot < CUTS.length ? CUTS[shot] - 1e-4 : 8);   // hold the old shot while it darkens
    } else fade = Math.max(0, fade - dt / 0.28);
    final.uniforms.uFade.value = ease(fade);
    canvas.style.opacity = post.scene ? '' : String(1 - ease(fade));
    aim(p, t); update(p, t);
    camera.updateMatrixWorld();
    draw();
  }
  /* ══ getting ready, one shot after the other ═════════════
     parts: what stands in the picture · at: moments that together show every
     model, material and effect of the shot                    */
  const SHOTS = [
    { parts: ['furnace', 'charge', 'crane'], at: [0.2, 1.5, 2.2] },
    { parts: ['lab'], at: [2.7] },
    { parts: ['furnace', 'crane', 'ladle', 'grid', 'mould'], at: [3.5, 4.5] },
    { parts: ['crane', 'grid', 'mould', 'casting', 'lumps'], at: [5.2, 5.6] },
    { parts: ['grid', 'casting', 'tools'], at: [6.2, 6.53] },
    { parts: ['casting', 'chamber'], at: [6.85] },
    { parts: ['casting', 'finish'], at: [7.5] },
  ];
  /* made: the kind of picture that a shot has been prepared for (samples per pixel; -1: drawn straight onto the canvas) */
  const made = SHOTS.map(() => null), built = new Set(), known = new Set();
  const kindNow = () => (post.scene ? post.scene.samples : -1);
  let kind = null;                                 // the kind that the models in known have been drawn for
  const isReady = (p) => made[shotOf(p)] !== null;
  /* the shot to prepare next: the one on the screen, those that follow, the earlier ones; -1: all done */
  function next(p) {
    const s = shotOf(p), open = made.map((m, i) => i).filter((i) => made[i] !== kindNow());
    return open.find((i) => i >= s) ?? open.pop() ?? -1;
  }
  /* Builds the models of a shot, has its shaders compiled in the background and
     draws everything once out of sight, a little at a time. After that the shot
     runs without a stutter. */
  async function prepare(s) {
    const { parts, at } = SHOTS[s], now = kindNow();
    if (made[s] === now) return;
    if (kind !== now) { kind = now; known.clear(); }
    if (made.some((m) => m !== null)) castingReady();    // takes the longest: started as soon as a first shot is there
    for (const n of parts) if (!built.has(n)) { await PARTS[n](); built.add(n); await pause(); }
    if (!options.fast) {
      const fresh = [];                              // new models, with a moment at which they are in the picture
      for (const p of at) {
        update(p, p);
        scene.traverseVisible((o) => { if (o.material && !known.has(o)) { known.add(o); fresh.push([o, p]); } });
        await breathe();
      }
      for (const [o] of fresh) { askFor(o, post.scene || likeCanvas); await breathe(); }
      await settled([...fresh.map(([o]) => o.material), ...passes]);
      const sets = new Map();                        // models with the same shader are drawn together
      for (const [o, p] of fresh) { const k = p + o.material.customProgramCacheKey() + o.material.type + (o.material.isShaderMaterial ? o.material.id : ''); if (!sets.has(k)) sets.set(k, [p, []]); sets.get(k)[1].push(o); }
      for (const [p, list] of sets.values()) for (let i = 0; i < list.length; i += 6) { prime(p, list.slice(i, i + 6)); await drawn(); }
      if (broken) throw new Error('a shader does not run on this device');
    }
    made[s] = now;
  }
  /* first drawing of some models: they alone are visible to layer 1 */
  function prime(p, list) {
    update(p, p); aim(p, p); camera.updateMatrixWorld();
    const cull = list.map((o) => { const c = o.frustumCulled; o.frustumCulled = false; o.layers.enable(1); return c; });
    camera.layers.set(1);
    renderer.setRenderTarget(post.scene || likeCanvas); renderer.render(scene, camera); renderer.setRenderTarget(null);
    camera.layers.set(0);
    list.forEach((o, i) => { o.frustumCulled = cull[i]; o.layers.disable(1); });
  }
  /* milliseconds for a typical picture of a shot, waiting until the graphics card has finished */
  async function measure(s) {
    const px = new Uint8Array(4), out = [], at = SHOTS[s].at, p = at[Math.min(1, at.length - 1)];
    for (let i = 0; i < 4; i++) {
      const t0 = performance.now();
      render(p, p + i * 0.03); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      out.push(performance.now() - t0); await frame();
    }
    return out.sort((a, b) => a - b)[1];
  }
  function dispose() { renderer.dispose(); renderer.forceContextLoss(); }

  await Promise.all([surfacesDone, lightDone]);
  return { renderer, resize, setTier, render, next, prepare, isReady, measure, dispose, look, safe, get tier() { return tier; }, post: () => !!post.scene };
}
