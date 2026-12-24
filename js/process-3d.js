/* Madhav Techno Cast – scroll-driven 3D casting process (home page).

   This small file keeps the text card, the progress dots and the picture in
   step with the scroll position. A still picture of the step is on the screen
   at once. Meanwhile the 3D scene (Three.js and process-3d-scene.js) is loaded
   and built in the background, one step after the other, and takes over from
   the still pictures as soon as a step is ready.
   Without WebGL 2, with reduced motion or data saver switched on, the static
   step cards in the HTML stay as they are. */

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

/* Still pictures (images/process/step-1-tall.webp …), made from the same scene:
   size in pixels, then the point that belongs in the middle of the free area
   and the box around it that stands for this area. SIGHT: metres of the
   workshop that fit into the box, for each step. With these numbers a still
   picture lies exactly where the 3D scene will draw the same things.
   They show the moments in HERO, the first one the very beginning. */
const STILL = {
  tall: { w: 900, h: 1600, x: 450, y: 840, bw: 643, bh: 720 },
  wide: { w: 1600, h: 780, x: 1004, y: 390, bw: 900, bh: 627 },
};
const SIGHT = [[2.95, 3.2], [1.703, 1.6], [1.759, 0.923], [3.3, 3.142], [2.018, 1.653], [2.198, 1.463], [1.85, 1.3], [1.341, 1.178]];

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
  let view = null, tries = 0;
  let fetched = false, begun = false;                  // the files have been asked for · the 3D scene is being built
  section.classList.add('p3d--live');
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

  /* ── still pictures ── */
  const stills = document.createElement('div');
  stills.className = 'p3d__stills';
  stills.setAttribute('aria-hidden', 'true');
  stage.insertBefore(stills, stage.firstChild);
  let shape = '', pics = [], shown = -1, tidy = 0;

  /* size factor and position of the still picture of step i; it is enlarged
     where it would not fill the stage */
  function fit(s, i) {
    const a = areas[i], b = STILL[s], [m, n] = SIGHT[i], cx = a.x + a.w / 2, cy = a.y + a.h / 2;
    const exact = Math.min(a.w / m, a.h / n) / Math.min(b.bw / m, b.bh / n);
    const k = Math.max(exact, cx / b.x, (W - cx) / (b.w - b.x), cy / b.y, (H - cy) / (b.h - b.y));
    return { k, over: k / exact, x: cx - b.x * k, y: cy - b.y * k };
  }
  function place() {
    const s = fit('tall', 0).over < fit('wide', 0).over ? 'tall' : 'wide';
    if (s !== shape) {
      shape = s; pics = []; shown = -1; stills.textContent = '';
      if (fetched) fetchStill(active);
    }
    pics.forEach((im, i) => {
      const f = fit(shape, i);
      im.style.width = `${(STILL[shape].w * f.k).toFixed(2)}px`;
      im.style.transform = `translate(${f.x.toFixed(2)}px, ${f.y.toFixed(2)}px)`;
    });
  }
  function fetchStill(i) {
    if (pics[i] || !shape) return;
    const im = pics[i] = new Image();
    im.alt = ''; im.className = 'p3d__still'; im.draggable = false;
    im.src = new URL(`../images/process/step-${i + 1}-${shape}.webp`, import.meta.url).href;
    im.decode().then(() => { im.ok = true; if (!on) showStill(active); }, () => { /* the step is shown without a picture */ });
    place();
  }
  /* the following step, unless its 3D scene is ready already */
  function fetchNext() {
    const i = active + 1;
    if (i < N && !(view && view.isReady(HERO[i]))) fetchStill(i);
  }
  function showStill(i) {
    const im = pics[i];
    if (i === shown || !im || !im.ok) return;      // the previous picture stays until this one is there
    shown = i;
    stills.appendChild(im);                         // on top of the others
    im.style.transition = on ? 'none' : '';         // under the 3D picture, which then fades out
    im.getBoundingClientRect();
    im.classList.add('is-on');
    clearTimeout(tidy);
    tidy = setTimeout(() => pics.forEach((o) => { if (o !== im) o.classList.remove('is-on'); }), 500);
  }

  /* ── layout: which part of the picture is free of text and buttons ── */
  const nav = document.querySelector('.navbar');
  let navH = 0, W = 0, H = 0, areas = [], resized = false;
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
    const same = w === W && h === H;
    W = w; H = h;
    place();
    if (same) return;
    if (keep >= 0) window.scrollTo({ top: scrollFor(keep), behavior: 'instant' });   // phone turned: stay at the same moment
    Object.assign(area, areas[Math.max(0, active)]);
    resized = true;                                 // the 3D picture follows with its next frame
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
  let on = false;                                      // the 3D scene is on the screen, not a still picture

  layout();
  cur = target();
  setActive(cur);
  let queued = 0;
  const relayout = () => { cancelAnimationFrame(queued); queued = requestAnimationFrame(layout); };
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
  let frames = 0, mean = 16, before = 0, settled = false, busy = true;   // busy: steps are still being prepared
  function adapt(gap) {
    if (settled || busy || gap > 400) return;
    if (++frames < 30) { mean = 16; return; }            // the first frames are never typical
    mean += (gap - mean) * 0.05;
    if (frames < 100) return;
    if (before) {
      // no gain: the phone itself limits the frame rate (battery saver), so keep the better picture
      if (mean > before * 0.88) { settled = true; change(1); return; }
      before = 0;
    }
    if (mean > 24 && view.tier > 0) { before = mean; change(-1); }
  }
  async function change(by) {
    const v = view;
    busy = true;
    v.setTier(v.tier + by);
    try { await fill(v); } catch (e) { /* the present picture stays */ }
    if (v === view) { busy = false; frames = 0; }
  }
  /* gets all steps ready, beginning with the one on the screen */
  async function fill(v) {
    for (let s; v === view && (s = v.next(target())) >= 0;) await v.prepare(s);
  }

  /* ── frame loop: runs only while the section is on the screen ── */
  let visible = false, raf = 0, last = 0, t0 = 0;      // t0: when the scene started to move
  let jump = true;                                     // go straight to the scroll position
  let cost = 0;                                        // milliseconds of work for one picture
  let lag = 0, hold = 0;                               // how far the 3D scene is behind the scroll position, and how long it stays so
  function frame(now) {
    raf = 0;
    if (!visible || document.hidden || (test && test.hold)) return;
    const gap = now - last, dt = clamp(gap / 1000, 0.001, 0.05), to = target();
    // 120 Hz screens: every second picture is enough. While nobody scrolls, a slow
    // phone draws fewer pictures as long as other steps have to be prepared.
    const pace = busy && on && cost > 7 && to === cur && !lag ? 40 : 10.5;
    if (gap < pace) { raf = requestAnimationFrame(frame); return; }
    last = now;
    if (stage.clientWidth !== W || stage.clientHeight !== H) layout();
    const k = 1 - Math.exp(-dt * (Math.abs(to - cur) > 1.2 ? 9 : 6));
    if (jump || !on || Math.abs(to - cur) < 0.0004) cur = to; else cur += (to - cur) * k;
    keep = to > 0 && to < N ? to : -1;
    setActive(cur);
    if (view && view.isReady(cur)) {
      if (auto) adapt(gap);
      if (on) {
        const a = areas[active], g = 1 - Math.exp(-dt * 5);
        for (const n of ['x', 'y', 'w', 'h']) area[n] += (a[n] - area[n]) * g;
        view.look.x += (mouse.x - view.look.x) * g * 0.5; view.look.y += (mouse.y - view.look.y) * g * 0.5;
        if (now > hold) lag = lag > 0.001 && !jump ? lag * (1 - g) : 0;
      } else {
        // begins at the place and, if it lies behind the visitor, at the moment of
        // the still picture, and moves on to the scroll position when it is faded in
        const at = active ? HERO[active] : 0;
        Object.assign(area, areas[active]); view.look.x = view.look.y = 0;
        lag = shown === active && at < cur && view.isReady(at) ? cur - at : 0; hold = now + 500;
      }
      if (resized) { resized = false; view.resize(W, H, area); }
      Object.assign(view.safe, area);
      t0 = t0 || now;
      const a0 = performance.now();
      view.render(Math.max(0, cur - lag), (now - t0) / 1000, on && !jump ? dt : 0);
      cost += (performance.now() - a0 - cost) * 0.2;
      if (!on) { on = true; section.classList.add('p3d--on'); }
      if (busy && cur - active > 0.5) fetchNext();
    } else {
      fetchStill(active); showStill(active);
      if (on && (shown === active || !view)) { on = false; section.classList.remove('p3d--on'); }   // until then the last 3D picture stays
      fetchNext();
    }
    jump = false;
    raf = requestAnimationFrame(frame);
  }
  const kick = () => { if (visible && !raf && !document.hidden) { last = performance.now(); frames = 0; jump = true; raf = requestAnimationFrame(frame); } };
  new IntersectionObserver((e) => { visible = e[e.length - 1].isIntersecting; kick(); }).observe(stage);
  document.addEventListener('visibilitychange', kick);

  /* ── loading ──
     When the page itself is complete, the files and the still picture of the
     first step are fetched in the background. The 3D scene is built from the
     first touch, scroll or mouse move on: at once the step on the screen (or the
     first one), the others when the visitor has started to scroll. ── */
  const FILES = ['./vendor/three.module.min.js', './process-3d-scene.js?v=3'].map((f) => new URL(f, import.meta.url).href);
  function fetchFiles() {
    if (fetched) return;
    fetched = true;
    fetchStill(active);
    for (const href of FILES) document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'modulepreload', href }));
  }
  function begin() {
    if (begun) return;
    begun = true;
    fetchFiles();
    load();
  }
  const scrolled = new Promise((r) => {
    if (window.scrollY > 0) r(); else window.addEventListener('scroll', r, { once: true, passive: true });
  });
  scrolled.then(begin);
  for (const name of ['touchstart', 'pointermove', 'keydown']) window.addEventListener(name, begin, { once: true, passive: true });
  const idle = () => (window.requestIdleCallback ? window.requestIdleCallback(fetchFiles, { timeout: 1500 }) : setTimeout(fetchFiles, 300));
  if (document.readyState === 'complete') idle(); else window.addEventListener('load', idle, { once: true });

  async function load() {
    const mine = canvas;                             // another one if the graphics memory was lost meanwhile
    let v = null;
    mine.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (mine === canvas) again(); }, { once: true });
    try {
      const [THREE, mod] = await Promise.all(FILES.map((f) => import(f)));
      const phone = media('(pointer: coarse)');
      v = await mod.createScene(THREE, mine, { tier: test && test.tier !== undefined ? test.tier : phone ? 1 : 2, fast: !!test && !!test.fast });
      v.resize(W, H, areas[Math.max(0, active)]);
      const s = v.next(target());
      await v.prepare(s);
      if (auto) {
        let ms = await v.measure(s);
        while (ms > 30 && v.tier > 0) { v.setTier(v.tier - 1); await v.prepare(s); ms = await v.measure(s); }
        if (ms > 80) throw new Error('graphics too slow');
        if (ms < 9) v.setTier(v.tier + 1);
      }
      if (mine !== canvas) return;
      resized = true;
      view = v;
      kick();
      await scrolled;
      await fill(v);
      if (v !== view) return;
      busy = false; frames = 0;
      if (test) test.view = v;
    } catch (err) {
      if (mine !== canvas) return;
      console.warn('3D process unavailable, showing still pictures:', err);
      view = null; canvas = null;
      if (v) v.dispose();
    }
  }

  /* the phone took the graphics memory away (long time in the background) */
  async function again() {
    view = null; busy = true;
    const c = canvas.cloneNode(false);
    canvas.replaceWith(c); canvas = c;
    if (++tries > 2) return;                         // the still pictures do for the rest of the visit
    if (document.hidden) await new Promise((r) => { document.addEventListener('visibilitychange', r, { once: true }); });
    load();
  }

  if (test) Object.assign(test, {
    progress: () => cur, areas: () => areas, scrollFor, still(i) { on = false; active = i; fetchStill(i); showStill(i); },
    show(p, t) {
      test.hold = true; cur = p; setActive(p); on = true; section.classList.add('p3d--on');
      if (resized) { resized = false; view.resize(W, H, areas[active]); }
      Object.assign(area, areas[active]); Object.assign(view.safe, area); view.render(p, t);
    },
  });
}
