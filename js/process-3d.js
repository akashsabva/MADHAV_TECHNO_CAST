/* Madhav Techno Cast – scroll-driven 3D casting process (home page).

   This small file only decides whether 3D can run, keeps the text card,
   the progress dots and the scroll position in step, and loads the heavy
   parts (Three.js and process-3d-scene.js) when the section comes near.
   Without WebGL 2, with reduced motion or data saver switched on, or if
   anything fails, the static step cards in the HTML stay as they are. */

const section = document.getElementById('process');
const track = document.getElementById('p3d-track');
const list = document.getElementById('p3d-steps');
const dotsWrap = document.getElementById('p3d-progress');
const stage = section && section.querySelector('.p3d__stage');
const steps = section ? Array.from(section.querySelectorAll('.p3d__step')) : [];
const N = steps.length;
const test = window.__p3dTest || null;              // set by local tests only
const auto = !test || !!test.auto;                  // quality follows the speed of the device

/* scroll length of each step (in units of --p3d-unit) and the moment shown
   when a visitor jumps to that step */
const LEN = [1.0, 1.1, 1.05, 1.1, 1.6, 1.25, 1.9, 1.0];
const HERO = [0.30, 1.90, 2.92, 3.62, 4.64, 5.72, 6.55, 7.45];
const UNIT = 70;                                    // vh
const TOTAL = LEN.reduce((a, b) => a + b, 0);

const media = (q) => !!(window.matchMedia && window.matchMedia(q).matches);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* scroll fraction 0 … 1 ⇄ progress 0 … 8 */
function toProgress(f) {
  let x = clamp(f, 0, 1) * TOTAL, i = 0;
  while (i < N - 1 && x > LEN[i]) x -= LEN[i++];
  return i + Math.min(1, x / LEN[i]);
}
function toFraction(p) {
  const i = Math.min(N - 1, Math.floor(p));
  return (LEN.slice(0, i).reduce((a, b) => a + b, 0) + (p - i) * LEN[i]) / TOTAL;
}

function canRun() {
  if (media('(prefers-reduced-motion: reduce)')) return false;
  if (navigator.connection && navigator.connection.saveData) return false;
  try {
    // a browser without a real graphics card would only show a slide show
    const gl = document.createElement('canvas').getContext('webgl2', test ? {} : { failIfMajorPerformanceCaveat: true });
    if (!gl) return false;
    const lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    return true;
  } catch (e) { return false; }
}

if (section && track && list && stage && N === 8 && canRun()) start();

function start() {
  let canvas = document.getElementById('p3d-canvas');
  let view = null, dead = false, tries = 0;
  section.classList.add('p3d--live', 'p3d--loading');
  track.style.setProperty('--p3d-scroll', String(TOTAL * UNIT));

  /* the height that is visible while the phone's address bar is showing */
  const probe = document.createElement('div');
  probe.className = 'p3d__probe';
  stage.appendChild(probe);

  /* ── progress dots ── */
  const dots = steps.map((el, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'p3d__dot';
    b.setAttribute('aria-label', `Step ${i + 1}: ${el.querySelector('.p3d__title').textContent}`);
    b.addEventListener('click', () => {
      window.scrollTo({ top: scrollFor(HERO[i]), behavior: 'smooth' });
    });
    dotsWrap.appendChild(b);
    return b;
  });

  /* ── layout: which part of the picture is free of text and buttons ── */
  const nav = document.querySelector('.navbar');
  let navH = 0, W = 0, H = 0, areas = [];
  const area = { x: 0, y: 0, w: 0, h: 0 };
  function layout() {
    navH = nav ? Math.round(nav.getBoundingClientRect().height) : 0;
    section.style.setProperty('--p3d-nav', `${navH}px`);
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    const above = media('(orientation: portrait) and (max-width: 1100px)'), low = media('(max-height: 560px)');
    const s = stage.getBoundingClientRect(), l = list.getBoundingClientRect();
    const seen = Math.min(h, (probe.offsetHeight || window.innerHeight) - navH);   // above the address bar
    areas = steps.map((el) => {
      if (above) {
        const y = l.top - s.top + el.offsetHeight + 12, foot = w < 600 ? 84 : 36;    // 84: chat and back-to-top buttons
        return { x: 10, y, w: w - 20, h: Math.max(160, seen - y - foot) };
      }
      const x = l.left - s.left + l.width + 20;
      return { x, y: low ? 30 : 18, w: Math.max(160, w - x - (low ? 84 : 58)), h: seen - (low ? 38 : 36) };
    });
    if (w === W && h === H) return;
    W = w; H = h;
    if (keep >= 0) window.scrollTo({ top: scrollFor(keep), behavior: 'instant' });   // phone turned: stay at the same moment
    Object.assign(area, areas[Math.max(0, active)]);
    if (view) view.resize(W, H, area);
  }

  /* ── text card and dots ── */
  let active = -1;
  function setActive(p) {
    const i = Math.min(N - 1, Math.floor(p));
    dots[i].style.setProperty('--p3d-fill', (p - i).toFixed(3));
    if (i === active) return;
    active = i;
    steps.forEach((el, j) => {
      el.classList.toggle('is-active', j === i);
      el.setAttribute('aria-hidden', j === i ? 'false' : 'true');
    });
    dots.forEach((d, j) => {
      d.classList.toggle('is-active', j === i);
      d.classList.toggle('is-done', j < i);
      if (j === i) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current');
    });
  }

  /* scroll position ⇄ progress */
  const span = () => Math.max(1, track.offsetHeight - stage.offsetHeight);
  const target = () => toProgress((navH - track.getBoundingClientRect().top) / span());
  const scrollFor = (p) => window.scrollY + track.getBoundingClientRect().top - navH + toFraction(p) * span();
  let cur = 0, keep = -1;                              // keep: progress to hold when the screen size changes

  layout();
  cur = target();
  setActive(cur);
  let wait = 0;
  const relayout = () => { cancelAnimationFrame(wait); wait = requestAnimationFrame(layout); };
  window.addEventListener('resize', relayout);
  window.addEventListener('load', relayout);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);

  /* a gentle turn of the camera with the mouse */
  const mouse = { x: 0, y: 0 };
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    mouse.x = e.clientX / window.innerWidth * 2 - 1; mouse.y = e.clientY / window.innerHeight * 2 - 1;
  }, { passive: true });

  /* ── speed: a device that cannot keep up gets a lighter picture ── */
  let frames = 0, mean = 16, before = 0, settled = false;
  function adapt(gap) {
    if (settled || gap > 400) return;
    if (++frames < 30) { mean = 16; return; }            // the first frames are never typical
    mean += (gap - mean) * 0.05;
    if (frames < 100) return;
    if (before) {
      // no gain: the phone itself limits the frame rate (battery saver), so keep the better picture
      if (mean > before * 0.88) { view.setTier(view.tier + 1); settled = true; return; }
      before = 0;
    }
    if (mean > 24 && view.tier > 0) { before = mean; view.setTier(view.tier - 1); frames = 0; }
  }

  /* ── frame loop: runs only while the section is on the screen ── */
  let visible = false, raf = 0, last = 0;
  const t0 = performance.now();
  function frame(now) {
    raf = 0;
    if (!visible || document.hidden || dead || (test && test.hold)) return;
    const gap = now - last, dt = clamp(gap / 1000, 0.001, 0.05);
    if (gap < 10.5) { raf = requestAnimationFrame(frame); return; }   // 120 Hz screens: every second frame is enough
    last = now;
    if (stage.clientWidth !== W || stage.clientHeight !== H) layout();
    const to = target(), k = 1 - Math.exp(-dt * (Math.abs(to - cur) > 1.2 ? 9 : 6));
    cur += (to - cur) * k;
    if (Math.abs(to - cur) < 0.0004) cur = to;
    keep = to > 0 && to < N ? to : -1;
    setActive(cur);
    if (view) {
      const a = areas[active], g = 1 - Math.exp(-dt * 5);
      for (const n of ['x', 'y', 'w', 'h']) area[n] += (a[n] - area[n]) * g;
      Object.assign(view.safe, area);
      view.look.x += (mouse.x - view.look.x) * g * 0.5; view.look.y += (mouse.y - view.look.y) * g * 0.5;
      view.render(cur, (now - t0) / 1000, dt);
      if (auto) adapt(gap);
    }
    raf = requestAnimationFrame(frame);
  }
  const kick = () => { if (visible && !raf && !document.hidden && !dead) { last = performance.now(); frames = 0; raf = requestAnimationFrame(frame); } };
  new IntersectionObserver((e) => { visible = e[e.length - 1].isIntersecting; kick(); }).observe(stage);
  document.addEventListener('visibilitychange', kick);

  /* ── loading: the files are fetched once the page itself is complete, the
        scene is built when the visitor starts to scroll towards it ── */
  const FILES = ['./vendor/three.module.min.js', './process-3d-scene.js?v=2'].map((f) => new URL(f, import.meta.url).href);
  const near = new IntersectionObserver((e) => {
    if (!e.some((x) => x.isIntersecting)) return;
    near.disconnect();
    load();
  }, { rootMargin: '1500px 0px' });
  const fetchFiles = () => {
    for (const href of FILES) { const l = document.createElement('link'); l.rel = 'modulepreload'; l.href = href; document.head.appendChild(l); }
    if (window.scrollY > 0) near.observe(section);
    else window.addEventListener('scroll', () => near.observe(section), { once: true, passive: true });
  };
  const idle = () => (window.requestIdleCallback ? window.requestIdleCallback(fetchFiles, { timeout: 1500 }) : setTimeout(fetchFiles, 200));
  if (document.readyState === 'complete') idle(); else window.addEventListener('load', idle, { once: true });

  async function load() {
    try {
      const [THREE, mod] = await Promise.all(FILES.map((f) => import(f)));
      const phone = media('(pointer: coarse)');
      const v = await mod.createScene(THREE, canvas, { tier: test && test.tier !== undefined ? test.tier : phone ? 1 : 2 });
      v.resize(W, H, area);
      if (!test || !test.fast) await v.warm();
      if (auto) {
        let ms = await v.measure();
        while (ms > 30 && v.tier > 0) { v.setTier(v.tier - 1); ms = await v.measure(); }
        if (ms > 80) throw new Error('graphics too slow');
        if (ms < 9) v.setTier(v.tier + 1);
      }
      canvas.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); again(); }, { once: true });
      view = v;
      Object.assign(area, areas[Math.max(0, active)]);
      v.resize(W, H, area);
      v.render(cur, (performance.now() - t0) / 1000);
      section.classList.remove('p3d--loading');
      kick();
      if (test) test.view = v;
    } catch (err) { console.warn('3D process unavailable:', err); giveUp(); }
  }

  /* the phone took the graphics memory away (long time in the background) */
  function again() {
    view = null;
    if (++tries > 2) { giveUp(); return; }
    section.classList.add('p3d--loading');
    const c = canvas.cloneNode(false);
    canvas.replaceWith(c); canvas = c;
    load();
  }

  /* back to the plain step cards, without losing the visitor's place */
  function giveUp() {
    dead = true; view = null;
    const r = section.getBoundingClientRect(), before = section.offsetHeight;
    section.classList.remove('p3d--live', 'p3d--loading');
    steps.forEach((el) => el.removeAttribute('aria-hidden'));
    if (r.bottom < 0) {
      // most browsers hold the place themselves (scroll anchoring); Safari does not
      if (!(window.CSS && CSS.supports('overflow-anchor', 'auto'))) window.scrollBy({ top: section.offsetHeight - before, behavior: 'instant' });
    }
    else if (r.top < 0) steps[Math.max(0, active)].scrollIntoView({ block: 'center', behavior: 'instant' });
  }

  if (test) Object.assign(test, {
    progress: () => cur, areas: () => areas, scrollFor,
    show(p, t) { test.hold = true; cur = p; setActive(p); Object.assign(area, areas[active]); Object.assign(view.safe, area); view.render(p, t); },
  });
}
