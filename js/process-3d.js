/* Madhav Techno Cast – scroll-driven 3D casting process (home page).
   Loads the self-hosted Three.js only when the section comes near the
   viewport. If WebGL is missing, the user prefers reduced motion, or
   anything fails, the static step cards in the HTML stay as they are. */

const section = document.getElementById('process');
const track = document.getElementById('p3d-track');
const canvas = document.getElementById('p3d-canvas');
const stepEls = section ? Array.from(section.querySelectorAll('.p3d__step')) : [];
const N = stepEls.length;

function webglOK() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) { return false; }
}

const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (section && track && canvas && N === 8 && !reduce && webglOK()) {
  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) {
      io.disconnect();
      import('./vendor/three.module.min.js')
        .then((THREE) => start(THREE))
        .catch((err) => { console.warn('3D process unavailable:', err); });
    }
  }, { rootMargin: '600px 0px' });
  io.observe(section);
}

/* ── helpers ─────────────────────────────────────────────── */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
/* 0→1 over [a,b] of the global progress p */
const seg = (p, a, b) => smooth((p - a) / (b - a));

function start(THREE) {
  const isMobile = window.matchMedia('(max-width: 768px)').matches;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobile, alpha: false, powerPreference: 'high-performance' });
  } catch (e) { console.warn('WebGL init failed', e); return; }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const BG = new THREE.Color(0x0b1630);
  scene.background = BG;
  scene.fog = new THREE.Fog(BG, 12, 26);

  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 60);

  /* lights */
  scene.add(new THREE.HemisphereLight(0xbcd7ff, 0x202530, 1.1));
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(4, 7, 6);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x38bdf8, 0.7);
  rim.position.set(-6, 4, -6);
  scene.add(rim);
  const hot = new THREE.PointLight(0xff7a1a, 0, 7, 1.6);
  scene.add(hot);

  /* materials */
  const M = {
    floor: new THREE.MeshStandardMaterial({ color: 0x1a2436, roughness: 0.95 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x5b6676, metalness: 0.7, roughness: 0.45 }),
    darkSteel: new THREE.MeshStandardMaterial({ color: 0x2b3340, metalness: 0.6, roughness: 0.55 }),
    yellow: new THREE.MeshStandardMaterial({ color: 0xf2b705, metalness: 0.3, roughness: 0.5 }),
    copper: new THREE.MeshStandardMaterial({ color: 0xc8733a, metalness: 0.9, roughness: 0.35 }),
    refractory: new THREE.MeshStandardMaterial({ color: 0x8a7f73, roughness: 0.95 }),
    molten: new THREE.MeshStandardMaterial({ color: 0xff8a1f, emissive: 0xff6a00, emissiveIntensity: 2.2, roughness: 0.4 }),
    stream: new THREE.MeshStandardMaterial({ color: 0xffa040, emissive: 0xff7a10, emissiveIntensity: 2.6, roughness: 0.3, transparent: true, opacity: 0.95 }),
    sand: new THREE.MeshStandardMaterial({ color: 0x9c8466, roughness: 1 }),
    sandDark: new THREE.MeshStandardMaterial({ color: 0x7d6a52, roughness: 1 }),
    flask: new THREE.MeshStandardMaterial({ color: 0x39424f, metalness: 0.6, roughness: 0.5 }),
    scrap: new THREE.MeshStandardMaterial({ color: 0x6b4a36, metalness: 0.5, roughness: 0.8 }),
    scrap2: new THREE.MeshStandardMaterial({ color: 0x4f5560, metalness: 0.6, roughness: 0.7 }),
    casting: new THREE.MeshStandardMaterial({ color: 0x5a4a40, metalness: 0.35, roughness: 0.95, emissive: 0xff5a00, emissiveIntensity: 0 }),
    cabinet: new THREE.MeshStandardMaterial({ color: 0xe8edf2, metalness: 0.2, roughness: 0.5 }),
    accent: new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.6 }),
    disc: new THREE.MeshStandardMaterial({ color: 0x9aa3ad, metalness: 0.8, roughness: 0.3 }),
  };

  const mesh = (geo, mat, parent, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    (parent || scene).add(m);
    return m;
  };

  /* glow sprite texture */
  const glowTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,200,120,1)');
    gr.addColorStop(0.35, 'rgba(255,120,30,0.55)');
    gr.addColorStop(1, 'rgba(255,80,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const dotTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.beginPath(); g.arc(16, 16, 14, 0, Math.PI * 2); g.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const glow = (parent, size) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    s.scale.set(size, size, 1);
    parent.add(s);
    return s;
  };

  /* ── floor ── */
  const floor = mesh(new THREE.CircleGeometry(16, 48), M.floor);
  floor.rotation.x = -Math.PI / 2;
  const ring = mesh(new THREE.RingGeometry(0.95, 1.02, 64), M.accent, scene, 2.6, 0.005, 0);
  ring.rotation.x = -Math.PI / 2;
  ring.visible = false;

  /* ── induction furnace (x = -3) ── */
  const FX = -3, FR = 0.8, FH = 1.3, FBASE = 0.35;
  const furnaceBase = mesh(new THREE.BoxGeometry(2.3, FBASE, 2.0), M.darkSteel, scene, FX, FBASE / 2, 0);
  // pivot at the pouring lip (+x side), so tilting pours toward the ladle
  const fPivot = new THREE.Group();
  fPivot.position.set(FX + FR, FBASE + FH + 0.02, 0);
  scene.add(fPivot);
  const furnace = new THREE.Group();
  furnace.position.set(-FR, -FH, 0);
  fPivot.add(furnace);
  const shell = mesh(new THREE.CylinderGeometry(FR, FR, FH, 40, 1, true), M.yellow, furnace, 0, FH / 2, 0);
  shell.material = M.yellow;
  const inner = mesh(new THREE.CylinderGeometry(FR - 0.12, FR - 0.18, FH - 0.2, 32, 1, true), M.refractory, furnace, 0, FH / 2 - 0.06, 0);
  inner.material = M.refractory.clone(); inner.material.side = THREE.BackSide;
  mesh(new THREE.CylinderGeometry(FR, FR, 0.06, 40), M.darkSteel, furnace, 0, 0.03, 0);
  const fRim = mesh(new THREE.TorusGeometry(FR - 0.06, 0.07, 10, 48), M.darkSteel, furnace, 0, FH, 0);
  fRim.rotation.x = Math.PI / 2;
  // pouring spout
  const spout = mesh(new THREE.BoxGeometry(0.32, 0.08, 0.26), M.darkSteel, furnace, FR + 0.08, FH - 0.02, 0);
  // copper induction coil (visible through cut-outs as rings)
  for (let i = 0; i < 6; i++) {
    const c = mesh(new THREE.TorusGeometry(FR + 0.05, 0.035, 8, 48), M.copper, furnace, 0, 0.2 + i * 0.18, 0);
    c.rotation.x = Math.PI / 2;
  }
  // bath (molten level) — a disc inside the crucible
  const bath = mesh(new THREE.CircleGeometry(FR - 0.15, 32), M.molten.clone(), furnace, 0, 0.3, 0);
  bath.rotation.x = -Math.PI / 2;
  const bathGlow = glow(furnace, 2.4);
  bathGlow.position.set(0, 0.4, 0);
  // furnace pouring stream (local to world, updated each frame)
  const fStream = mesh(new THREE.CylinderGeometry(0.06, 0.05, 1, 10, 1, true), M.stream, scene);
  fStream.visible = false;

  /* ── scrap pieces ── */
  const scraps = [];
  const scrapGeos = [
    new THREE.BoxGeometry(0.28, 0.08, 0.16), new THREE.BoxGeometry(0.12, 0.12, 0.34),
    new THREE.CylinderGeometry(0.05, 0.05, 0.36, 8), new THREE.BoxGeometry(0.2, 0.2, 0.06),
  ];
  const scrapCount = isMobile ? 14 : 22;
  for (let i = 0; i < scrapCount; i++) {
    const m = mesh(scrapGeos[i % 4], i % 3 ? M.scrap : M.scrap2, scene);
    const a = Math.random() * Math.PI * 2, r = Math.random() * 0.45;
    m.userData = {
      t0: (i / scrapCount) * 0.75,            // when it starts falling (within step 0)
      tx: FX + Math.cos(a) * r, tz: Math.sin(a) * r,
      ty: FBASE + 0.25 + (i / scrapCount) * 0.9, // pile height
      sx: FX - 1.8 + Math.random() * 0.6, sz: 1.6 + Math.random() * 0.8, // bucket start
      rx: Math.random() * 6, ry: Math.random() * 6,
    };
    scraps.push(m);
  }

  /* ── spectrometer ── */
  const SX = -5.1, SZ = 1.3;
  const spectro = new THREE.Group();
  spectro.position.set(SX, 0, SZ);
  spectro.rotation.y = 0.55;
  scene.add(spectro);
  mesh(new THREE.BoxGeometry(1.2, 0.9, 0.8), M.cabinet, spectro, 0, 0.45, 0);
  mesh(new THREE.BoxGeometry(0.5, 0.12, 0.4), M.darkSteel, spectro, -0.25, 0.96, 0);
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = 256; screenCanvas.height = 160;
  const screenTex = new THREE.CanvasTexture(screenCanvas);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  const screen = mesh(new THREE.PlaneGeometry(0.62, 0.39), new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }), spectro, 0.22, 1.18, 0.05);
  screen.rotation.x = -0.35;
  mesh(new THREE.BoxGeometry(0.68, 0.45, 0.05), M.darkSteel, spectro, 0.22, 1.18, 0.02).rotation.x = -0.35;
  const sample = mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 20), M.molten.clone(), scene);
  sample.visible = false;
  let screenState = -1;
  function drawScreen(state, fill) {
    const key = state * 100 + Math.round(fill * 20);
    if (key === screenState) return;
    screenState = key;
    const g = screenCanvas.getContext('2d');
    g.fillStyle = '#071226'; g.fillRect(0, 0, 256, 160);
    g.fillStyle = '#38bdf8'; g.font = 'bold 18px sans-serif'; g.fillText('SPECTRO', 14, 26);
    const labels = ['C', 'Si', 'Mn', 'Cr', 'Ni', 'Mo'];
    const vals = [0.55, 0.4, 0.7, 0.3, 0.25, 0.15];
    g.font = '13px sans-serif';
    labels.forEach((l, i) => {
      const y = 44 + i * 18;
      g.fillStyle = '#94a3b8'; g.fillText(l, 14, y + 10);
      g.fillStyle = '#1e2942'; g.fillRect(44, y, 130, 11);
      g.fillStyle = state >= 1 ? '#22c55e' : '#38bdf8';
      g.fillRect(44, y, 130 * vals[i] * fill, 11);
    });
    if (state >= 1) {
      g.strokeStyle = '#22c55e'; g.lineWidth = 8; g.lineCap = 'round';
      g.beginPath(); g.moveTo(194, 86); g.lineTo(212, 106); g.lineTo(242, 64); g.stroke();
      g.fillStyle = '#22c55e'; g.font = 'bold 14px sans-serif'; g.fillText('OK', 204, 134);
    }
    screenTex.needsUpdate = true;
  }
  drawScreen(0, 0);

  /* ── overhead crane + ladle ── */
  const CRANE_Y = 4.2;
  mesh(new THREE.BoxGeometry(11, 0.22, 0.3), M.yellow, scene, 0, CRANE_Y, -0.9);
  mesh(new THREE.BoxGeometry(11, 0.22, 0.3), M.yellow, scene, 0, CRANE_Y, 0.9);
  const trolley = mesh(new THREE.BoxGeometry(0.6, 0.25, 2.1), M.darkSteel, scene, 0, CRANE_Y + 0.05, 0);
  const cable = mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 6), M.darkSteel, scene);

  const ladlePivot = new THREE.Group(); // trunnion axis
  scene.add(ladlePivot);
  const LH = 0.75;
  const ladle = new THREE.Group();
  ladlePivot.add(ladle);
  const prof = [];
  prof.push(new THREE.Vector2(0.001, 0));
  prof.push(new THREE.Vector2(0.4, 0));
  prof.push(new THREE.Vector2(0.48, 0.12));
  prof.push(new THREE.Vector2(0.55, LH));
  prof.push(new THREE.Vector2(0.6, LH + 0.02));
  const ladleBody = mesh(new THREE.LatheGeometry(prof, 36), M.darkSteel, ladle, 0, -LH / 2, 0);
  ladleBody.material = M.darkSteel.clone(); ladleBody.material.side = THREE.DoubleSide;
  const ladleLining = mesh(new THREE.CylinderGeometry(0.48, 0.38, LH - 0.1, 30, 1, true), M.refractory, ladle, 0, 0.03, 0);
  ladleLining.material = M.refractory.clone(); ladleLining.material.side = THREE.BackSide;
  const ladleLip = mesh(new THREE.BoxGeometry(0.22, 0.05, 0.2), M.darkSteel, ladle, 0.62, LH / 2, 0);
  const ladleMetal = mesh(new THREE.CircleGeometry(0.44, 30), M.molten.clone(), ladle, 0, -0.25, 0);
  ladleMetal.rotation.x = -Math.PI / 2;
  const ladleGlow = glow(ladle, 1.6);
  // bail (U-handle) + trunnions
  const bail = mesh(new THREE.TorusGeometry(0.66, 0.035, 8, 32, Math.PI), M.steel, ladlePivot, 0, 0, 0);
  bail.rotation.y = Math.PI / 2;
  mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.36, 10), M.steel, ladle, 0, 0, 0).rotation.x = Math.PI / 2;
  const lStream = mesh(new THREE.CylinderGeometry(0.055, 0.045, 1, 10, 1, true), M.stream, scene);
  lStream.visible = false;

  /* ── CO2 sand mould (x = 2.6) ── */
  const MX = 2.6, MW = 1.9, MD = 1.5, DH = 0.55, CH = 0.5;
  const mould = new THREE.Group();
  mould.position.set(MX, 0, 0);
  scene.add(mould);
  // drag: built from chunks so it can break apart at knock-out
  const dragChunks = [];
  const nx = 4, nz = 3;
  for (let i = 0; i < nx; i++) {
    for (let k = 0; k < nz; k++) {
      const w = MW / nx, d = MD / nz;
      const c = mesh(new THREE.BoxGeometry(w * 0.985, DH, d * 0.985), (i + k) % 2 ? M.sand : M.sandDark, mould,
        -MW / 2 + w * (i + 0.5), DH / 2, -MD / 2 + d * (k + 0.5));
      c.userData = { home: c.position.clone(), dir: new THREE.Vector3(c.position.x * 1.6, 0.2 + Math.random() * 0.3, c.position.z * 1.8), spin: (Math.random() - 0.5) * 2 };
      dragChunks.push(c);
    }
  }
  const dragFrame = mesh(new THREE.BoxGeometry(MW + 0.08, 0.1, MD + 0.08), M.flask, mould, 0, DH - 0.05, 0);
  // cope
  const cope = new THREE.Group();
  cope.position.set(0, DH, 0);
  mould.add(cope);
  mesh(new THREE.BoxGeometry(MW, CH, MD), M.sand, cope, 0, CH / 2, 0);
  mesh(new THREE.BoxGeometry(MW + 0.08, 0.1, MD + 0.08), M.flask, cope, 0, 0.05, 0);
  mesh(new THREE.BoxGeometry(MW + 0.08, 0.1, MD + 0.08), M.flask, cope, 0, CH - 0.05, 0);
  // pouring basin + sprue + riser openings
  const SPRUE_X = -0.55;
  const basin = mesh(new THREE.CylinderGeometry(0.17, 0.11, 0.06, 20), M.sandDark, cope, SPRUE_X, CH + 0.03, 0);
  const sprueMetal = mesh(new THREE.CircleGeometry(0.11, 20), M.molten.clone(), cope, SPRUE_X, CH + 0.065, 0);
  sprueMetal.rotation.x = -Math.PI / 2;
  const riserTop = mesh(new THREE.CircleGeometry(0.15, 20), M.molten.clone(), cope, 0.05, CH + 0.005, 0);
  riserTop.rotation.x = -Math.PI / 2;
  const mouldGlow = glow(cope, 1.2);
  mouldGlow.position.set(SPRUE_X, CH + 0.15, 0);

  /* ── the casting: a valve body ── */
  const casting = new THREE.Group();
  casting.position.set(MX, 0.36, 0);
  scene.add(casting);
  const CM = M.casting;
  mesh(new THREE.SphereGeometry(0.3, 28, 20), CM, casting);
  [-1, 1].forEach((s) => {
    const pipe = mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.42, 24), CM, casting, s * 0.36, 0, 0);
    pipe.rotation.z = Math.PI / 2;
    const fl = mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.07, 28), CM, casting, s * 0.6, 0, 0);
    fl.rotation.z = Math.PI / 2;
    for (let b = 0; b < 6; b++) { // bolt holes (dark studs)
      const a = (b / 6) * Math.PI * 2;
      const h = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.08, 8), M.darkSteel, fl, 0, 0, 0);
      h.position.set(Math.cos(a) * 0.22, 0.005, Math.sin(a) * 0.22);
    }
  });
  mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.28, 24), CM, casting, 0, 0.3, 0);
  const bonnet = mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.06, 28), CM, casting, 0, 0.45, 0);
  // riser + gate (cut off during fettling)
  const riser = mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.3, 20), CM, casting, 0.05, 0.63, 0);
  const gate = mesh(new THREE.BoxGeometry(0.42, 0.06, 0.1), CM, casting, -0.42, 0.18, 0);
  const castGlow = glow(casting, 2.2);
  castGlow.material.opacity = 0;

  /* grinder + shot blast nozzle (fettling tools) */
  const grinder = new THREE.Group();
  scene.add(grinder);
  const gDisc = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.03, 28), M.disc, grinder);
  gDisc.rotation.z = Math.PI / 2;
  mesh(new THREE.BoxGeometry(0.12, 0.12, 0.5), M.yellow, grinder, 0, 0, 0.3);
  mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.4, 10), M.darkSteel, grinder, 0, 0, 0.7).rotation.x = Math.PI / 2;
  grinder.scale.setScalar(0.6);
  grinder.visible = false;
  const nozzle = new THREE.Group();
  scene.add(nozzle);
  const nz1 = mesh(new THREE.CylinderGeometry(0.05, 0.09, 0.5, 12), M.darkSteel, nozzle);
  nz1.rotation.x = Math.PI / 2;
  nozzle.visible = false;

  /* pedestal for the finished casting */
  const pedestal = mesh(new THREE.CylinderGeometry(0.55, 0.65, 0.25, 40), M.steel, scene, MX, -0.3, 0);

  /* ── particles ── */
  function makeParticles(count, color, size, additive) {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count * 3; i++) pos[i] = 9999;
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color, size, sizeAttenuation: true, transparent: true, depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      map: additive ? glowTex : dotTex, opacity: additive ? 1 : 0.9, alphaTest: additive ? 0 : 0.3,
    });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    scene.add(pts);
    const vel = new Float32Array(count * 3);
    const life = new Float32Array(count);
    let next = 0;
    return {
      emit(n, x, y, z, spread, up, gravity = 9.8, lifeS = 0.8, dir) {
        for (let k = 0; k < n; k++) {
          const i = next; next = (next + 1) % count;
          pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
          let vx = (Math.random() - 0.5) * spread, vy = up * (0.5 + Math.random()), vz = (Math.random() - 0.5) * spread;
          if (dir) { vx += dir.x; vy += dir.y; vz += dir.z; }
          vel[i * 3] = vx; vel[i * 3 + 1] = vy; vel[i * 3 + 2] = vz;
          life[i] = lifeS * (0.6 + Math.random() * 0.6);
          vel.g = gravity;
        }
      },
      update(dt) {
        const g = vel.g || 9.8;
        for (let i = 0; i < count; i++) {
          if (life[i] <= 0) continue;
          life[i] -= dt;
          if (life[i] <= 0) { pos[i * 3 + 1] = 9999; continue; }
          vel[i * 3 + 1] -= g * dt;
          pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
          if (pos[i * 3 + 1] < 0.01) { pos[i * 3 + 1] = 0.01; vel[i * 3] *= 0.3; vel[i * 3 + 2] *= 0.3; vel[i * 3 + 1] = 0; }
        }
        geo.attributes.position.needsUpdate = true;
      },
    };
  }
  const k = isMobile ? 0.5 : 1;
  const sparks = makeParticles(Math.round(500 * k), 0xffb347, 0.09, true);
  const sand = makeParticles(Math.round(700 * k), 0xa88d6b, 0.06, false);
  const shot = makeParticles(Math.round(500 * k), 0xc9d2db, 0.035, false);

  /* ── camera keyframes (one per step) ── */
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const KEYS = [
    { pos: V(-0.4, 3.4, 4.6), tgt: V(-3.2, 1.2, 0.4) },   // scrap
    { pos: V(-1.2, 3.0, 3.4), tgt: V(-3.0, 1.5, 0) },     // melt
    { pos: V(-3.2, 2.3, 4.0), tgt: V(-4.6, 1.1, 1.0) },   // spectro
    { pos: V(0.8, 2.6, 4.8), tgt: V(-1.9, 1.5, 0) },      // tap
    { pos: V(5.4, 3.2, 4.6), tgt: V(1.8, 1.4, 0) },       // pour
    { pos: V(5.2, 2.6, 4.0), tgt: V(2.6, 0.6, 0) },       // knock-out
    { pos: V(4.6, 1.9, 3.0), tgt: V(2.6, 0.7, 0) },       // fettling
    { pos: V(4.4, 1.9, 3.2), tgt: V(2.6, 0.75, 0) },      // finished
  ];
  // on narrow screens, step text sits at the top: pull back and aim higher so the scene sits lower
  const camPos = new THREE.Vector3(), camTgt = new THREE.Vector3(), tmp = new THREE.Vector3();
  function cameraAt(p) {
    const x = clamp(p - 0.5, 0, N - 1);
    const i = Math.min(N - 2, Math.floor(x));
    const t = smooth(x - i);
    camPos.lerpVectors(KEYS[i].pos, KEYS[i + 1].pos, t);
    camTgt.lerpVectors(KEYS[i].tgt, KEYS[i + 1].tgt, t);
    const aspect = camera.aspect;
    if (aspect < 1) {
      const f = 1 + (1 - aspect) * 0.9;
      tmp.subVectors(camPos, camTgt).multiplyScalar(f);
      camPos.copy(camTgt).add(tmp);
      camTgt.y += 0.9 * (1 - aspect);
    } else if (aspect > 1.3) {
      // wide screens: step text on the left, shift the view so the scene sits right of it
      tmp.subVectors(camTgt, camPos).normalize().cross(camera.up).multiplyScalar(-0.9);
      camPos.add(tmp); camTgt.add(tmp);
    }
    camera.position.copy(camPos);
    camera.lookAt(camTgt);
  }

  /* ── scene state as a pure function of progress p (0..N) ── */
  const castBare = new THREE.Color(0x5a4a40), castClean = new THREE.Color(0x9aa4ae);
  const world = new THREE.Vector3(), world2 = new THREE.Vector3();
  const LADLE_TAP = V(-1.95, 0.95, 0), LADLE_POUR = V(MX + SPRUE_X - 0.75, 1.75, 0);

  function setStream(m, a, b, visible, w = 1) {
    m.visible = visible;
    if (!visible) return;
    m.position.copy(a).add(b).multiplyScalar(0.5);
    const len = a.distanceTo(b);
    m.scale.set(w, Math.max(0.01, len), w);
    m.lookAt(b);
    m.rotateX(Math.PI / 2);
  }

  function update(p, dt, time) {
    /* step 0: scrap falls in (0 → 1) ; step 1: melts (1 → 2) */
    const melt = seg(p, 1.05, 1.85);
    scraps.forEach((m) => {
      const u = m.userData;
      const f = seg(p, u.t0, u.t0 + 0.25);
      if (p < u.t0 - 0.02) { m.visible = false; return; }
      m.visible = melt < 0.98;
      const arc = Math.sin(f * Math.PI) * 1.2;
      m.position.set(lerp(u.sx, u.tx, f), lerp(2.6, u.ty, f) + arc * (1 - f), lerp(u.sz, u.tz, f));
      m.position.y -= melt * 0.6;
      m.rotation.set(u.rx + f * 3, u.ry + f * 2, 0);
      const s = 1 - smooth((melt - u.t0 * 0.3) * 1.6);
      m.scale.setScalar(Math.max(0.001, s));
    });

    const fill = melt;                            // bath level in furnace
    const tap = seg(p, 3.15, 3.8);                // furnace tilt / tapping
    const drain = seg(p, 3.3, 3.95);
    const bathLevel = 0.25 + fill * 0.85 - drain * 0.55;
    bath.position.y = bathLevel;
    bath.visible = fill > 0.02 && drain < 0.99;
    bath.material.emissiveIntensity = 0.4 + 2.2 * fill;
    bathGlow.position.y = bathLevel + 0.25;
    bathGlow.material.opacity = fill * (1 - drain * 0.7);
    // gentle heat shimmer on the bath
    bath.scale.setScalar(1 + Math.sin(time * 6) * 0.01);
    fPivot.rotation.z = -tap * 0.95 * (1 - seg(p, 3.9, 4.2));

    /* step 2: spectro sample */
    const s0 = seg(p, 2.1, 2.45), s1 = seg(p, 2.45, 2.75);
    sample.visible = p > 2.05 && p < 3.05;
    world.set(FX, FBASE + FH + 0.1, 0);
    world2.set(SX - 0.25, 1.06, SZ + 0.05);
    sample.position.lerpVectors(world, world2, s0);
    sample.position.y += Math.sin(s0 * Math.PI) * 0.6;
    sample.material.emissiveIntensity = 2 * (1 - s0 * 0.85);
    drawScreen(s1 >= 1 && p > 2.75 ? 1 : 0, s1);

    /* ladle path: wait under the furnace lip (3), fill, carry to mould (4), tilt to pour */
    const carry = seg(p, 4.0, 4.45);
    const ltilt = seg(p, 4.45, 4.8) * (1 - seg(p, 5.05, 5.3));
    const lpos = ladlePivot.position;
    lpos.lerpVectors(LADLE_TAP, LADLE_POUR, carry);
    lpos.y += Math.sin(carry * Math.PI) * 0.5;
    if (p > 5.3) lpos.y += seg(p, 5.3, 5.8) * 1.6; // lift away
    ladlePivot.rotation.z = -ltilt * 1.25;
    ladlePivot.visible = p > 2.6;
    const lfill = seg(p, 3.35, 3.95) - seg(p, 4.5, 5.0);
    ladleMetal.visible = lfill > 0.02;
    ladleMetal.position.y = -0.3 + lfill * 0.48;
    ladleMetal.scale.setScalar(0.85 + lfill * 0.15);
    ladleGlow.material.opacity = lfill;
    ladleGlow.position.y = ladleMetal.position.y + 0.25;
    trolley.position.x = lpos.x;
    const topY = CRANE_Y - 0.05, bailTop = lpos.y + 0.66;
    cable.position.set(lpos.x, (topY + bailTop) / 2, 0);
    cable.scale.y = Math.max(0.05, topY - bailTop);
    cable.visible = ladlePivot.visible;

    // furnace → ladle stream
    const fPour = tap > 0.55 && drain < 0.97;
    spout.getWorldPosition(world);
    world.x += 0.12;
    world2.set(world.x + 0.04, LADLE_TAP.y + 0.12, 0);
    setStream(fStream, world, world2, fPour, 1 + Math.sin(time * 30) * 0.08);

    // ladle → sprue stream
    const lPour = ltilt > 0.75 && lfill > 0.03;
    ladleLip.getWorldPosition(world);
    world2.set(MX + SPRUE_X, DH + CH + 0.07, 0);
    world.x += 0.06;
    setStream(lStream, world, world2, lPour, 1 + Math.sin(time * 30) * 0.08);

    /* mould fill glow */
    const mfill = seg(p, 4.6, 5.0);
    const cool = seg(p, 5.1, 6.1);
    sprueMetal.visible = mfill > 0.05;
    sprueMetal.material.emissiveIntensity = 2.2 * (1 - cool);
    riserTop.visible = mfill > 0.85;
    riserTop.material.emissiveIntensity = 2.2 * (1 - cool);
    mouldGlow.material.opacity = mfill * (1 - cool);

    /* step 5: knock-out */
    const ko = seg(p, 5.35, 5.85);
    const koFly = seg(p, 5.45, 6.0);
    cope.position.set(ko * -0.4, DH + ko * 1.4, ko * -1.6);
    cope.rotation.x = -ko * 0.6;
    cope.visible = koFly < 0.99;
    dragChunks.forEach((c) => {
      const u = c.userData;
      c.position.copy(u.home).addScaledVector(u.dir, koFly);
      c.position.y = lerp(u.home.y, 0.05, koFly) + Math.sin(koFly * Math.PI) * u.dir.y;
      c.rotation.set(u.spin * koFly, 0, u.spin * koFly * 0.7);
      c.scale.setScalar(Math.max(0.001, 1 - koFly * 0.95));
      c.visible = koFly < 0.98;
    });
    dragFrame.visible = koFly < 0.5;
    dragFrame.position.y = DH - 0.05 - koFly * 0.4;

    /* casting look: hot → cool → fettled → shot blasted */
    const blast = seg(p, 6.6, 6.95);
    casting.visible = p > 5.3;
    CM.emissiveIntensity = (1 - seg(p, 5.25, 5.55)) * 0.4 * (p > 5.3 ? 1 : 0);
    castGlow.material.opacity = CM.emissiveIntensity * 0.4;
    CM.color.copy(castBare).lerp(castClean, blast);
    CM.metalness = lerp(0.35, 0.75, blast);
    CM.roughness = lerp(0.95, 0.42, blast);

    /* step 6: riser + gate off, grinding, shot blast */
    const cut = seg(p, 6.08, 6.3);
    riser.position.set(0.05 + cut * 0.6, 0.63 + Math.sin(cut * Math.PI) * 0.3 - cut * 0.55, cut * 0.4);
    riser.rotation.z = -cut * 1.2;
    riser.visible = cut < 0.99;
    gate.position.set(-0.42 - cut * 0.5, 0.18 - cut * 0.5, -cut * 0.3);
    gate.visible = cut < 0.99;
    const grind = p > 6.25 && p < 6.62;
    grinder.visible = grind;
    if (grind) {
      const gt = (p - 6.25) / 0.37;
      const a = (gt - 0.5) * 1.6;
      grinder.position.set(MX + 0.6, 0.36 + 0.4 * Math.cos(a), 0.4 * Math.sin(a));
      grinder.rotation.set(-1.1 + a * 0.5, 0.5, 0);
      gDisc.rotation.y += dt * 40;
    }
    const blasting = p > 6.55 && p < 6.98;
    nozzle.visible = blasting;
    if (blasting) {
      const bt = (p - 6.55) / 0.43;
      nozzle.position.set(MX + 0.2 + Math.sin(bt * 6) * 0.4, 1.35, 0.9);
      nozzle.lookAt(MX, 0.4, 0);
    }

    /* step 7: finished casting on pedestal */
    const fin = seg(p, 7.0, 7.4);
    pedestal.position.y = lerp(-0.3, 0.12, fin);
    casting.position.y = 0.36 + fin * 0.3;
    casting.rotation.y = fin > 0 ? time * 0.5 * fin : 0;
    ring.visible = fin > 0.05;
    ring.material.emissiveIntensity = 0.4 + 0.3 * Math.sin(time * 2);

    /* hot light follows whatever is glowing */
    let hi = 0;
    if (p < 3.2) { hot.position.set(FX, FBASE + FH + 0.6, 0.3); hi = fill; }
    else if (p < 4.4) { hot.position.set(-1.8, 1.8, 0.4); hi = Math.max(lfill, fill * (1 - drain)); }
    else if (p < 5.3) { hot.position.set(MX - 0.6, 1.8, 0.4); hi = Math.max(lfill, mfill * (1 - cool)); }
    else { hot.position.set(MX, 1.2, 0.6); hi = CM.emissiveIntensity * 0.25; }
    hot.intensity = hi * 14;

    /* particles */
    if (p > 1.1 && p < 1.95 && Math.random() < 0.6) sparks.emit(2, FX + (Math.random() - 0.5) * 0.6, bathLevel + FBASE + 0.1, (Math.random() - 0.5) * 0.6, 1.2, 2.2, 6, 0.7);
    if (fPour) sparks.emit(3, world2.x, LADLE_TAP.y + 0.15, 0, 1.6, 1.8, 7, 0.5);
    if (lPour) sparks.emit(3, MX + SPRUE_X, DH + CH + 0.1, 0, 1.6, 1.8, 7, 0.5);
    if (koFly > 0.02 && koFly < 0.9) sand.emit(14, MX + (Math.random() - 0.5) * MW, 0.4, (Math.random() - 0.5) * MD, 3, 2.5, 7, 1.2);
    if (grind) { gDisc.getWorldPosition(world); sparks.emit(6, world.x - 0.05, world.y - 0.12, world.z, 0.6, 1.2, 6, 0.45, { x: 1.4, y: 0.2, z: 1.2 }); }
    if (blasting) { nozzle.getWorldPosition(world); shot.emit(10, world.x, world.y, world.z, 0.5, 0.2, 2, 0.35, { x: (MX - world.x) * 2.6, y: -2.6, z: -world.z * 2.6 }); }
    sparks.update(dt); sand.update(dt); shot.update(dt);

    cameraAt(p);
  }

  /* ── progress dots ── */
  const dotsWrap = document.getElementById('p3d-progress');
  const dots = stepEls.map((el, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'p3d__dot';
    b.setAttribute('aria-label', `Step ${i + 1}: ${el.querySelector('.p3d__title').textContent}`);
    b.addEventListener('click', () => {
      const total = track.offsetHeight - stageH();
      const top = window.scrollY + track.getBoundingClientRect().top;
      window.scrollTo({ top: top + ((i + 0.5) / N) * total, behavior: 'smooth' });
    });
    dotsWrap.appendChild(b);
    return b;
  });

  section.classList.add('p3d--live');

  /* sticky offset = navbar height */
  const nav = document.querySelector('.navbar');
  const setNav = () => section.style.setProperty('--p3d-nav', `${nav ? Math.round(nav.getBoundingClientRect().height) : 0}px`);
  setNav();
  const stage = section.querySelector('.p3d__stage');
  const stageH = () => stage.getBoundingClientRect().height;

  function resize() {
    setNav();
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 1 ? 50 : 42;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  function targetProgress() {
    const total = track.offsetHeight - stageH();
    const r = track.getBoundingClientRect();
    const navH = parseFloat(getComputedStyle(section).getPropertyValue('--p3d-nav')) || 0;
    return clamp((navH - r.top) / Math.max(1, total)) * N;
  }

  let cur = targetProgress();
  let active = -1;
  function setActive(i) {
    if (i === active) return;
    active = i;
    stepEls.forEach((el, j) => {
      el.classList.toggle('is-active', j === i);
      el.setAttribute('aria-hidden', j === i ? 'false' : 'true');
    });
    dots.forEach((d, j) => {
      d.classList.toggle('is-active', j === i);
      d.classList.toggle('is-done', j < i);
      if (j === i) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current');
    });
  }

  let visible = false, raf = 0, last = performance.now();
  const clock0 = performance.now();
  function frame(now) {
    raf = 0;
    if (!visible || document.hidden) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const tgt = targetProgress();
    cur += (tgt - cur) * Math.min(1, dt * 6);
    if (Math.abs(tgt - cur) < 0.0005) cur = tgt;
    const p = Math.min(N - 0.001, cur);
    setActive(Math.min(N - 1, Math.floor(p)));
    update(p, dt, (now - clock0) / 1000);
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }
  const kick = () => { if (visible && !raf && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };

  new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    kick();
  }, { rootMargin: '100px 0px' }).observe(track);
  document.addEventListener('visibilitychange', kick);

  // first frame right away so the canvas is never blank
  setActive(Math.min(N - 1, Math.floor(Math.min(N - 0.001, cur))));
  update(Math.min(N - 0.001, cur), 0.016, 0);
  renderer.render(scene, camera);

  // test hook (used by local screenshots only)
  window.__p3d = { progress: () => cur };
}
