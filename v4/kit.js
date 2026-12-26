/* Ohana Arcade V4 - shared engine. Classic script, one global: Kit. API contract: KIT.md */
(function (global) {
'use strict';

const doc = document;
const Kit = { version: '4.0.0', errors: 0, lastError: null, paused: false, menuHref: 'index.html' };
global.Kit = Kit;

// ---------------------------------------------------------------- events + errors
const listeners = {};
Kit.on = (type, fn) => {
  (listeners[type] = listeners[type] || []).push(fn);
  return () => Kit.off(type, fn);
};
Kit.off = (type, fn) => {
  const l = listeners[type];
  if (l && l.includes(fn)) listeners[type] = l.filter(f => f !== fn);
};
Kit.emit = (type, data) => {
  for (const fn of listeners[type] || []) {
    try { fn(data); } catch (e) { Kit.reportError('event:' + type, e); }
  }
};

const errorLog = {};
Kit.reportError = (where, e) => {
  Kit.errors++;
  Kit.lastError = e;
  const key = where + '|' + (e && e.message);
  const now = performance.now();
  const rec = errorLog[key] || (errorLog[key] = { last: -1e9, skipped: 0 });
  if (now - rec.last > 2000) {
    console.error('[Kit] ' + where + (rec.skipped ? ' (+' + rec.skipped + ' repeats)' : ''), e);
    rec.last = now;
    rec.skipped = 0;
  } else rec.skipped++;
};
const guard = (where, fn, a, b) => {
  try { return fn(a, b); } catch (e) { Kit.reportError(where, e); }
};
global.addEventListener('error', e => { if (e.error) { Kit.errors++; Kit.lastError = e.error; } });
global.addEventListener('unhandledrejection', e => { Kit.errors++; Kit.lastError = e.reason; });

// ---------------------------------------------------------------- math
const TAU = Math.PI * 2;
const clamp = (v, lo = 0, hi = 1) => v < lo ? lo : v > hi ? hi : v;
const lerp = (a, b, t) => a + (b - a) * t;
const wrapAngle = a => { a = (a + Math.PI) % TAU; return (a < 0 ? a + TAU : a) - Math.PI; };
Kit.math = {
  TAU, clamp, lerp, wrapAngle,
  DEG: Math.PI / 180,
  invLerp: (a, b, v) => a === b ? 0 : (v - a) / (b - a),
  remap: (v, a, b, c, d) => lerp(c, d, clamp(a === b ? 0 : (v - a) / (b - a))),
  smoothstep: (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); },
  mod: (a, n) => ((a % n) + n) % n,
  approach: (v, target, step) => v < target ? Math.min(v + step, target) : Math.max(v - step, target),
  damp: (a, b, lambda, dt) => lerp(a, b, 1 - Math.exp(-lambda * dt)),
  angleDiff: (from, to) => wrapAngle(to - from),
  lerpAngle: (a, b, t) => a + wrapAngle(b - a) * t,
  dampAngle: (a, b, lambda, dt) => a + wrapAngle(b - a) * (1 - Math.exp(-lambda * dt)),
  dist: (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1),
};

Kit.rng = (seed = (Math.random() * 2 ** 32) >>> 0) => {
  if (typeof seed === 'string') {
    let h = 2166136261;
    for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
    seed = h >>> 0;
  }
  let s = seed >>> 0;
  const r = () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.seed = seed;
  r.range = (a, b) => a + (b - a) * r();
  r.int = (a, b) => a + Math.floor(r() * (b - a + 1));
  r.chance = p => r() < p;
  r.sign = () => r() < 0.5 ? -1 : 1;
  r.pick = arr => arr[Math.floor(r() * arr.length)];
  r.gauss = (mean = 0, sd = 1) => mean + sd * Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(TAU * r());
  r.shuffle = arr => {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };
  return r;
};

Kit.ease = {
  linear: t => t,
  inQuad: t => t * t, outQuad: t => t * (2 - t), inOutQuad: t => t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t),
  inCubic: t => t * t * t, outCubic: t => 1 - (1 - t) ** 3, inOutCubic: t => t < 0.5 ? 4 * t ** 3 : 1 - 4 * (1 - t) ** 3,
  outExpo: t => t >= 1 ? 1 : 1 - 2 ** (-10 * t),
  inBack: t => t * t * (2.70158 * t - 1.70158),
  outBack: t => 1 + 2.70158 * (t - 1) ** 3 + 1.70158 * (t - 1) ** 2,
  outElastic: t => t <= 0 ? 0 : t >= 1 ? 1 : 2 ** (-10 * t) * Math.sin((t * 10 - 0.75) * TAU / 3) + 1,
  outBounce: t => {
    if (t < 1 / 2.75) return 7.5625 * t * t;
    if (t < 2 / 2.75) return 7.5625 * (t -= 1.5 / 2.75) * t + 0.75;
    if (t < 2.5 / 2.75) return 7.5625 * (t -= 2.25 / 2.75) * t + 0.9375;
    return 7.5625 * (t -= 2.625 / 2.75) * t + 0.984375;
  },
};

Kit.tweens = () => {
  let list = [];
  const T = {
    get count() { return list.length; },
    to(obj, props, dur, o = {}) {
      const tw = { obj, props, dur: Math.max(dur, 1e-6), t: -(o.delay || 0), from: null, dead: false,
        ease: typeof o.ease === 'function' ? o.ease : Kit.ease[o.ease || 'outCubic'], onUpdate: o.onUpdate };
      tw.done = new Promise(res => { tw.finish = () => { if (o.onDone) guard('tween', o.onDone); res(); }; });
      tw.cancel = () => { tw.dead = true; };
      list.push(tw);
      return tw;
    },
    wait: (dur, fn) => T.to({}, {}, dur, { onDone: fn }),
    update(dt) {
      for (const tw of list.slice()) {
        if (tw.dead) continue;
        tw.t += dt;
        if (tw.t < 0) continue;
        if (!tw.from) { tw.from = {}; for (const k in tw.props) tw.from[k] = tw.obj[k]; }
        const p = clamp(tw.t / tw.dur), e = tw.ease(p);
        for (const k in tw.props) tw.obj[k] = p >= 1 ? tw.props[k] : lerp(tw.from[k], tw.props[k], e);
        if (tw.onUpdate) tw.onUpdate(p);
        if (p >= 1) { tw.dead = true; tw.finish(); }
      }
      list = list.filter(t => !t.dead);
    },
    clear() { list.forEach(t => { t.dead = true; }); list = []; },
  };
  return T;
};

Kit.spring = (o = {}) => ({
  value: o.value || 0, target: o.target !== undefined ? o.target : o.value || 0, velocity: 0,
  stiffness: o.stiffness || 180, damping: o.damping || 18,
  update(dt) {
    const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
    for (let i = 0; i < n; i++) {
      this.velocity += ((this.target - this.value) * this.stiffness - this.velocity * this.damping) * h;
      this.value += this.velocity * h;
    }
    return this.value;
  },
  kick(v) { this.velocity += v; },
});

const motionQuery = global.matchMedia ? global.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
let motionOverride = null;
Object.defineProperty(Kit, 'reducedMotion', {
  get: () => motionOverride === null ? motionQuery.matches : motionOverride,
  set: v => { motionOverride = v; },
});

Kit.shake = (o = {}) => {
  const max = o.max === undefined ? 1 : o.max, maxRot = o.maxRot === undefined ? 0.03 : o.maxRot, decay = o.decay || 1.6, freq = o.freq || 22;
  let t = 0;
  const n = k => Math.sin(t * freq + k * 1.7) * 0.6 + Math.sin(t * freq * 1.73 + k * 4.1) * 0.4;
  return {
    trauma: 0, x: 0, y: 0, rot: 0,
    add(v) { this.trauma = clamp(this.trauma + v); },
    update(dt) {
      t += dt;
      this.trauma = Math.max(0, this.trauma - decay * dt);
      const a = this.trauma * this.trauma * (Kit.reducedMotion ? 0.15 : 1);
      this.x = max * a * n(1); this.y = max * a * n(2); this.rot = maxRot * a * n(3);
    },
  };
};

// ---------------------------------------------------------------- pause state
const pauseReasons = new Set();
const loops = new Set();
const inputs = new Set();
const releaseInputs = () => inputs.forEach(i => i.releaseAll());

Kit.pause = (reason = 'game') => {
  const was = pauseReasons.size > 0;
  pauseReasons.add(reason);
  if (was) return;
  Kit.paused = true;
  releaseInputs();
  Kit.emit('pause', reason);
};
Kit.resume = (reason = 'game') => {
  if (!pauseReasons.delete(reason) || pauseReasons.size) return;
  Kit.paused = false;
  releaseInputs();
  loops.forEach(l => l._resync());
  Kit.emit('resume', reason);
};

const goAway = reason => { releaseInputs(); Kit.pause(reason); Kit.emit('away', reason); };
const comeBack = () => {
  if (doc.hidden) return;
  Kit.resume('hidden'); Kit.resume('blur');
  loops.forEach(l => l._resync());
  Kit.emit('back');
};
doc.addEventListener('visibilitychange', () => doc.hidden ? goAway('hidden') : comeBack());
global.addEventListener('blur', () => goAway('blur'));
global.addEventListener('focus', comeBack);
global.addEventListener('pagehide', () => goAway('hidden'));
global.addEventListener('pageshow', comeBack);
// A tap always proves the page is active, even if Safari never sent `focus`.
global.addEventListener('pointerdown', () => { if (pauseReasons.has('blur') || pauseReasons.has('hidden')) comeBack(); }, true);

// ---------------------------------------------------------------- loop
Kit.loop = opts => {
  const hz = opts.hz || 120, step = 1 / hz, maxFrame = opts.maxFrame || 0.1;
  let id = 0, last = -1, acc = 0, lastBeat = 0;
  const L = {
    running: false, time: 0, steps: 0, frames: 0, step, fps: 60, frameMs: 16.7, workMs: 0, alpha: 1,
    start() {
      if (L.running) return L;
      L.running = true; last = -1; acc = 0; lastBeat = performance.now();
      loops.add(L);
      id = requestAnimationFrame(frame);
      return L;
    },
    stop() { L.running = false; cancelAnimationFrame(id); loops.delete(L); },
    _resync() { last = -1; },
    _watchdog() {
      if (!L.running || doc.hidden || performance.now() - lastBeat < 1500) return;
      cancelAnimationFrame(id); last = -1;
      id = requestAnimationFrame(frame);
    },
  };
  function frame(now) {
    if (!L.running) return;
    id = requestAnimationFrame(frame); // scheduled first: nothing below can stop the game
    lastBeat = performance.now();
    let dt = last < 0 ? 0 : (now - last) / 1000;
    last = now;
    if (!(dt > 0)) dt = 0;
    if (dt > 0 && dt < 0.25) { L.frameMs += (dt * 1000 - L.frameMs) * 0.08; L.fps = 1000 / L.frameMs; }
    dt = Math.min(dt, maxFrame);
    inputs.forEach(i => guard('input', () => i._poll()));
    if (!Kit.paused) {
      acc += dt;
      while (acc >= step && !Kit.paused) {
        acc -= step;
        L.time += step; L.steps++;
        try { if (opts.update) opts.update(step, L); } catch (e) { Kit.reportError('update', e); }
        inputs.forEach(i => i._endStep());
        if (performance.now() - lastBeat > 80) acc = Math.min(acc, step * 0.99); // too slow to catch up: drop time
      }
      L.alpha = clamp(acc / step);
    }
    L.frames++;
    try { if (opts.render) opts.render(L.alpha, L); } catch (e) { Kit.reportError('render', e); }
    L.workMs += (performance.now() - lastBeat - L.workMs) * 0.08;
  }
  if (opts.autoStart !== false) L.start();
  return L;
};
setInterval(() => loops.forEach(l => l._watchdog()), 1000);

// ---------------------------------------------------------------- i18n
const texts = { en: {}, ro: {} };
let lang = 'en';
try { lang = localStorage.getItem('ohanaLang') === 'ro' ? 'ro' : 'en'; } catch (e) { /* storage blocked */ }
doc.documentElement.lang = lang;

Object.defineProperty(Kit, 'lang', { get: () => lang });
Kit.setLang = l => {
  l = l === 'ro' ? 'ro' : 'en';
  try { localStorage.setItem('ohanaLang', l); } catch (e) { /* storage blocked */ }
  if (l === lang) return;
  lang = l;
  doc.documentElement.lang = l;
  Kit.applyText(doc);
  Kit.emit('lang', l);
};
Kit.addText = t => { Object.assign(texts.en, t.en); Object.assign(texts.ro, t.ro); Kit.applyText(doc); };
Kit.textParity = () => ({
  missingInRo: Object.keys(texts.en).filter(k => !(k in texts.ro)),
  missingInEn: Object.keys(texts.ro).filter(k => !(k in texts.en)),
});
const fill = (s, p) => p ? s.replace(/\{(\w+)\}/g, (m, k) => k in p ? p[k] : m) : s;
Kit.t = (key, params) => {
  const v = key in texts[lang] ? texts[lang][key] : key in texts.en ? texts.en[key] : key;
  return typeof v === 'function' ? v(params || {}) : fill(String(v), params);
};
// {en, ro} object, or plain string, to the current language
// Lists, numbers, nodes and other values come back as they are; functions are called with params.
Kit.L = (v, params) => {
  if (v !== null && typeof v === 'object' && (v.en !== undefined || v.ro !== undefined)) v = v[lang] !== undefined ? v[lang] : v.en;
  if (typeof v === 'function') v = v(params || {});
  return v === null || v === undefined ? '' : typeof v === 'string' ? fill(v, params) : v;
};
// Romanian: 1 punct, 2-19 puncte, 20+ de puncte
Kit.plural = (n, forms) => {
  const f = forms[lang] || forms.en;
  if (n === 1) return '1 ' + f[0];
  const r = Math.abs(n) % 100;
  return Kit.num(n) + (lang === 'ro' && n !== 0 && (r === 0 || r > 19) ? ' de ' : ' ') + f[1];
};
Kit.num = n => Math.round(n).toLocaleString(lang === 'ro' ? 'ro-RO' : 'en-US');
Kit.time = s => {
  if (!isFinite(s)) return '--:--.--';
  const c = Math.round(s * 100);
  return Math.floor(c / 6000) + ':' + String(Math.floor(c / 100) % 60).padStart(2, '0') + '.' + String(c % 100).padStart(2, '0');
};
Kit.applyText = root => {
  root.querySelectorAll('[data-t]').forEach(el => { el.textContent = Kit.t(el.dataset.t); });
  root.querySelectorAll('[data-t-aria]').forEach(el => { el.setAttribute('aria-label', Kit.t(el.dataset.tAria)); });
};
global.addEventListener('storage', e => { if (e.key === 'ohanaLang') Kit.setLang(e.newValue); });

// ---------------------------------------------------------------- save
const PREFIX = 'ohanaV4.';
const memoryStore = {};
const store = {
  get(k) { try { const v = localStorage.getItem(k); return v === null ? (k in memoryStore ? memoryStore[k] : null) : v; } catch (e) { return k in memoryStore ? memoryStore[k] : null; } },
  set(k, v) { memoryStore[k] = v; try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
  del(k) { delete memoryStore[k]; try { localStorage.removeItem(k); } catch (e) { /* storage blocked */ } },
};
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const copy = v => JSON.parse(JSON.stringify(v));

Kit.save = (id, o = {}) => {
  const key = PREFIX + id, version = o.version || 1, lower = !!o.lowerIsBetter, max = o.maxScores || 10;
  let data, scores, best;
  const S = {
    id, key, persistent: true, recovered: false,
    get data() { return data; },
    get: (k, def) => k in data ? data[k] : def,
    set(k, v) { data[k] = v; return S.write(); },
    update(fn) { fn(data); return S.write(); },
    write() { S.persistent = store.set(key, JSON.stringify({ v: version, d: data, s: scores, b: best })); return S.persistent; },
    reset() { data = copy(o.defaults || {}); scores = []; best = null; store.del(key); },
    reload() {
      const raw = store.get(key);
      data = copy(o.defaults || {}); scores = []; best = null; S.recovered = false;
      if (raw === null) return S;
      try {
        const p = JSON.parse(raw);
        if (!isObj(p) || !isObj(p.d)) throw new Error('bad save shape');
        let d = p.d;
        if (p.v !== version) d = o.migrate ? o.migrate(d, p.v) : d;
        if (isObj(d)) Object.assign(data, d);
        if (Array.isArray(p.s)) scores = p.s.filter(r => isObj(r) && isFinite(r.score) && r.score !== null).sort(cmp).slice(0, max);
        if (isObj(p.b) && typeof p.b.value === 'number') best = p.b;
      } catch (e) {
        S.recovered = true;
        data = copy(o.defaults || {}); scores = []; best = null;
        store.set(key + '.corrupt', String(raw).slice(0, 20000));
      }
      return S;
    },
    best: () => best ? best.value : null,
    bestText: () => !best ? '' : best.unit === 'time' ? Kit.time(best.value) : Kit.num(best.value),
    submitBest(value, unit = 'points') {
      if (!isFinite(value) || (best && (lower ? value >= best.value : value <= best.value))) return false;
      best = { value, unit };
      S.write();
      return true;
    },
    scores: {
      list: () => scores.slice(),
      qualifies: score => isFinite(score) && (lower || score > 0) && (scores.length < max || cmp({ score }, scores[scores.length - 1]) < 0),
      add(row) {
        if (!S.scores.qualifies(row.score)) return -1;
        const r = Object.assign({}, row, { name: String(row.name || '???').trim().slice(0, 14) || '???', at: Date.now() });
        scores.push(r); scores.sort(cmp); scores = scores.slice(0, max);
        S.write();
        return scores.indexOf(r);
      },
      clear() { scores = []; S.write(); },
    },
  };
  const cmp = (a, b) => (lower ? a.score - b.score : b.score - a.score) || (a.at || 0) - (b.at || 0);
  return S.reload();
};

const settings = Kit.save('settings', { defaults: { sfx: 0.8, music: 0.6, sfxOn: true, musicOn: true, name: '' } });
Kit.settings = settings;

// ---------------------------------------------------------------- viewport
const probe = doc.createElement('div');
probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;top:0;left:0;width:0;height:0;' +
  'padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
Kit.view = { w: 1, h: 1, dpr: 1, portrait: false, safe: { top: 0, right: 0, bottom: 0, left: 0 } };
const canvases = new Set();
function measure() {
  const v = Kit.view;
  if (!probe.isConnected && doc.body) doc.body.appendChild(probe);
  const w = Math.max(1, global.innerWidth), h = Math.max(1, global.innerHeight), dpr = Math.min(2, global.devicePixelRatio || 1);
  const c = getComputedStyle(probe), px = s => parseFloat(s) || 0;
  const safe = { top: px(c.paddingTop), right: px(c.paddingRight), bottom: px(c.paddingBottom), left: px(c.paddingLeft) };
  const changed = w !== v.w || h !== v.h || dpr !== v.dpr || ['top', 'right', 'bottom', 'left'].some(k => safe[k] !== v.safe[k]);
  if (!changed) return;
  Object.assign(v, { w, h, dpr, safe, portrait: h > w });
  canvases.forEach(cv => guard('resize', () => cv._fit()));
  Kit.emit('resize', v);
}
const remeasure = () => { measure(); setTimeout(measure, 120); setTimeout(measure, 450); }; // iOS reports late after rotation
global.addEventListener('resize', remeasure);
global.addEventListener('orientationchange', remeasure);
if (global.visualViewport) global.visualViewport.addEventListener('resize', remeasure);
Kit.on('back', remeasure);
if (doc.body) measure(); else doc.addEventListener('DOMContentLoaded', measure);

// Stops page scroll, pinch and double-tap zoom, selection and callouts. Called by shell() and input().
let locked = false;
Kit.lockPage = () => {
  if (locked) return;
  locked = true;
  doc.documentElement.classList.add('kit-lock');
  const scrollable = t => t && t.closest && t.closest('.kit-scroll');
  const field = t => t && t.closest && t.closest('input,textarea,select');
  doc.addEventListener('touchmove', e => { if (e.touches.length > 1 || !scrollable(e.target) && !field(e.target)) { if (e.cancelable) e.preventDefault(); } }, { passive: false });
  for (const g of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick']) doc.addEventListener(g, e => e.preventDefault(), { passive: false });
  for (const g of ['contextmenu', 'selectstart', 'dragstart']) doc.addEventListener(g, e => { if (!field(e.target)) e.preventDefault(); });
  doc.addEventListener('wheel', e => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });
};

// ---------------------------------------------------------------- input
Kit.KEYS = {
  solo: { left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'], a: ['Space', 'Enter'], b: ['ShiftLeft', 'ShiftRight', 'KeyE'], x: ['KeyQ'], y: ['KeyF'] },
  p1: { left: ['ArrowLeft'], right: ['ArrowRight'], up: ['ArrowUp'], down: ['ArrowDown'], a: ['Enter', 'Numpad0'], b: ['ShiftRight', 'Slash'], x: ['Period'], y: ['Comma'] },
  p2: { left: ['KeyA'], right: ['KeyD'], up: ['KeyW'], down: ['KeyS'], a: ['Space'], b: ['ShiftLeft', 'KeyQ'], x: ['KeyE'], y: ['KeyF'] },
};
Kit.PAD = { a: [0], b: [1], x: [2], y: [3], lb: [4], rb: [5], lt: [6], rt: [7], select: [8], start: [9], up: [12], down: [13], left: [14], right: [15] };
const DEAD = 0.18;
const stick = v => Math.abs(v) < DEAD ? 0 : Math.sign(v) * clamp((Math.abs(v) - DEAD) / (1 - DEAD - 0.04));
Kit.pads = () => {
  try { return Array.from(navigator.getGamepads ? navigator.getGamepads() : []).filter(p => p && p.connected); } catch (e) { return []; }
};
const coarse = global.matchMedia ? global.matchMedia('(pointer: coarse)') : { matches: false };
Kit.isTouch = coarse.matches;
const markTouch = on => {
  if (Kit.isTouch === on) return;
  Kit.isTouch = on;
  doc.documentElement.classList.toggle('kit-is-touch', on);
  Kit.emit('touch', on);
};
doc.documentElement.classList.toggle('kit-is-touch', Kit.isTouch);
global.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') markTouch(true); setDevice(e.pointerType === 'mouse' ? 'mouse' : 'touch'); }, true);
// Input last used: touch, mouse, keys or pad. Control hints should follow it.
Kit.device = Kit.isTouch ? 'touch' : 'keys';
function setDevice(d) {
  if (Kit.device === d) return;
  Kit.device = d;
  doc.documentElement.dataset.device = d;
  Kit.emit('device', d);
}
doc.documentElement.dataset.device = Kit.device;
let travel = 0, travelAt = 0, lastX = 0, lastY = 0;
global.addEventListener('pointermove', e => { // a nudged mouse is not a change of mind: ask for 24 px of travel
  if (e.pointerType !== 'mouse' || Kit.device === 'mouse') return;
  const now = performance.now();
  travel = now - travelAt > 400 ? 0 : travel + Math.abs(e.clientX - lastX) + Math.abs(e.clientY - lastY);
  travelAt = now; lastX = e.clientX; lastY = e.clientY;
  if (travel > 24) { travel = 0; setDevice('mouse'); }
}, true);
global.addEventListener('keydown', e => { if (!/^(Meta|Control|Alt|OS)/.test(e.code) && !e.metaKey && !e.ctrlKey) setDevice('keys'); }, true);
const typing = e => e.target && e.target.closest && e.target.closest('input,textarea,select');
const uiOpen = () => !!(Kit.ui && Kit.ui.active);

let touchLayer = null;
const getTouchLayer = () => {
  if (!touchLayer) { touchLayer = doc.createElement('div'); touchLayer.className = 'kit-touch'; doc.body.appendChild(touchLayer); }
  return touchLayer;
};

Kit.input = (o = {}) => {
  Kit.lockPage();
  const target = o.target || doc.body;
  const players = (o.players || [{ keys: Kit.KEYS.solo }]).map((p, i) => ({
    keys: p.keys || (i ? Kit.KEYS.p2 : Kit.KEYS.solo), pad: p.pad || Kit.PAD,
    held: {}, down: new Set(), up: new Set(), value: {}, joy: { x: 0, y: 0 }, steer: 0, stick: { x: 0, y: 0 }, stick2: { x: 0, y: 0 },
  }));
  const widgets = [], pointers = new Map(), cbs = { down: [], move: [], up: [], tap: [], swipe: [], hover: [] };
  const mouse = { x: 0, y: 0, dx: 0, dy: 0, inside: false, type: 'mouse' };
  let dead = false;
  const P = i => players[i || 0];
  const fire = (type, p) => cbs[type].forEach(f => guard('pointer', f, p));

  const I = {
    players: players.length,
    // sources let the same action be held by a key, a pad and a finger at once
    press(action, p = 0, src = 'code') {
      const s = P(p), h = s.held[action] || (s.held[action] = new Set());
      if (!h.size) s.down.add(action);
      h.add(src);
    },
    release(action, p = 0, src = 'code') {
      const s = P(p), h = s.held[action];
      if (h && h.delete(src) && !h.size) s.up.add(action);
    },
    down: (action, p = 0) => !!(P(p).held[action] && P(p).held[action].size) || P(p).down.has(action),
    pressed: (action, p = 0) => P(p).down.has(action),
    released: (action, p = 0) => P(p).up.has(action),
    value: (action, p = 0) => Math.max(P(p).value[action] || 0, P(p).held[action] && P(p).held[action].size ? (P(p).value[action] || 1) : 0),
    axis(which, p = 0) {
      const s = P(p), dig = (a, b) => (I.down(b, p) ? 1 : 0) - (I.down(a, p) ? 1 : 0);
      const c = which === 'y' ? [dig('up', 'down'), s.joy.y, s.stick.y] : which === 'rx' ? [s.stick2.x] : which === 'ry' ? [s.stick2.y] : [dig('left', 'right'), s.joy.x, s.steer, s.stick.x];
      return c.reduce((a, b) => Math.abs(b) > Math.abs(a) ? b : a, 0);
    },
    mouse,
    get pointers() { return Array.from(pointers.values()); },
    on(type, fn) { cbs[type].push(fn); return () => { cbs[type] = cbs[type].filter(f => f !== fn); }; },
    releaseAll() {
      players.forEach(s => {
        for (const a in s.held) { if (s.held[a].size) s.up.add(a); s.held[a].clear(); }
        s.down.clear(); s.value = {}; s.joy.x = s.joy.y = s.steer = s.stick.x = s.stick.y = s.stick2.x = s.stick2.y = 0;
      });
      const old = Array.from(pointers.values());
      pointers.clear();
      old.forEach(p => { p.cancelled = true; fire('up', p); });
      widgets.forEach(w => w.reset());
    },
    clearEdges() { players.forEach(s => { s.down.clear(); s.up.clear(); }); },
    rumble(p = 0, strength = 0.5, ms = 120) {
      const pad = Kit.pads()[p], v = pad && pad.vibrationActuator;
      if (v && v.playEffect) v.playEffect('dual-rumble', { duration: ms, strongMagnitude: strength, weakMagnitude: strength }).catch(() => {});
    },
    _endStep() { I.clearEdges(); },
    _poll() {
      const pads = Kit.pads();
      players.forEach((s, i) => {
        const mine = players.length === 1 ? pads : pads[i] ? [pads[i]] : [];
        let sx = 0, sy = 0, rx = 0, ry = 0;
        const on = {}, val = {};
        if (!uiOpen()) for (const g of mine) {
          const big = (a, b) => Math.abs(b) > Math.abs(a) ? b : a;
          sx = big(sx, stick(g.axes[0] || 0)); sy = big(sy, stick(g.axes[1] || 0));
          rx = big(rx, stick(g.axes[2] || 0)); ry = big(ry, stick(g.axes[3] || 0));
          for (const a in s.pad) for (const b of s.pad[a]) {
            const btn = g.buttons[b];
            if (btn && (btn.pressed || btn.value > 0.3)) { on[a] = true; val[a] = Math.max(val[a] || 0, btn.value || 1); }
          }
        }
        if (sx < -0.5) on.left = true; if (sx > 0.5) on.right = true;
        if (sy < -0.5) on.up = true; if (sy > 0.5) on.down = true;
        s.stick.x = sx; s.stick.y = sy; s.stick2.x = rx; s.stick2.y = ry; s.value = val;
        for (const a in on) if (!(s.held[a] && s.held[a].has('pad'))) I.press(a, i, 'pad');
        for (const a in s.held) if (!on[a] && s.held[a].has('pad')) I.release(a, i, 'pad');
      });
    },
    setTouchVisible(v) { widgets.forEach(w => { w.el.hidden = !v; if (!v) w.reset(); }); },
    removeWidgets() { widgets.slice().forEach(w => w.remove()); },

    // Floating stick. Zone is in fractions of the screen.
    joystick(j = {}) {
      const p = j.player || 0, radius = j.radius || 56;
      const z = j.zone || (j.side === 'right' ? { left: 0.5, top: 0.35, width: 0.5, height: 0.65 } : { left: 0, top: 0.35, width: 0.5, height: 0.65 });
      const el = widgetZone(z, 'kit-joy' + (j.side === 'right' ? ' right' : '') + (j.always ? ' always' : ''));
      const base = doc.createElement('i'), knob = doc.createElement('b');
      base.style.width = base.style.height = radius * 2 + 'px';
      base.appendChild(knob); el.appendChild(base);
      let ox = 0, oy = 0;
      return addWidget(el, {
        start(e, r) {
          ox = clamp(e.clientX - r.left, radius * 0.7, Math.max(radius * 0.7, r.width - radius * 0.7));
          oy = clamp(e.clientY - r.top, radius * 0.7, Math.max(radius * 0.7, r.height - radius * 0.7));
          base.style.left = ox + 'px'; base.style.top = oy + 'px'; base.style.bottom = base.style.right = 'auto'; base.style.margin = -radius + 'px';
          el.classList.add('on');
          this.move(e, r);
        },
        move(e, r) {
          let dx = e.clientX - r.left - ox, dy = e.clientY - r.top - oy;
          const d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / radius);
          dx = dx / d * k; dy = dy / d * k;
          knob.style.transform = `translate(${dx * radius}px,${dy * radius}px)`;
          const m = k < 0.12 ? 0 : 1;
          P(p).joy.x = dx * m; P(p).joy.y = dy * m;
        },
        end() {
          P(p).joy.x = P(p).joy.y = 0;
          knob.style.transform = ''; base.style.cssText = `width:${radius * 2}px;height:${radius * 2}px`;
          el.classList.remove('on');
        },
      });
    },

    // Invisible horizontal drag zone -> axis('x'). The origin trails the finger, so reversing is instant.
    steer(j = {}) {
      const p = j.player || 0, range = j.range || 70;
      const el = widgetZone(j.zone || { left: 0, top: 0.3, width: 0.55, height: 0.7 }, 'kit-steer' + (j.always ? ' always' : ''));
      const track = doc.createElement('i'), knob = doc.createElement('b');
      track.appendChild(knob); el.appendChild(track);
      let ox = 0;
      return addWidget(el, {
        start(e, r) {
          ox = e.clientX;
          track.style.width = range * 2 + 'px'; track.style.top = e.clientY - r.top + 'px';
          el.classList.add('on'); this.move(e, r);
        },
        move(e, r) {
          let d = e.clientX - ox;
          if (Math.abs(d) > range) { ox = e.clientX - Math.sign(d) * range; d = Math.sign(d) * range; }
          track.style.left = ox - r.left - range + 'px';
          const v = d / range;
          knob.style.transform = `translate(${d}px,0)`;
          P(p).steer = Math.sign(v) * Math.pow(Math.abs(v), 1.25);
        },
        end() { P(p).steer = 0; el.classList.remove('on'); },
      });
    },

    // Round button. slot 0 is the thumb position, 1-3 fan out around it. Or give right/left/bottom in px.
    button(j) {
      const p = j.player || 0, size = Math.max(44, j.size || (j.slot ? 60 : 78));
      const el = doc.createElement('button');
      el.type = 'button'; el.tabIndex = -1;
      el.className = 'kit-tbtn' + (j.always ? ' always' : '') + (j.className ? ' ' + j.className : '');
      const name = () => Kit.L(j.label) || j.action;
      const draw = () => { el.setAttribute('aria-label', name()); el.innerHTML = j.icon ? Kit.ui.icon(j.icon) : ''; if (!j.icon) el.textContent = name(); };
      draw(); const offLang = Kit.on('lang', draw);
      const pos = [[14, 22], [100, 14], [84, 92], [10, 112]][j.slot || 0], side = j.side === 'left' ? 'left' : 'right';
      const off = j[side] !== undefined ? j[side] : pos[0], bot = j.bottom !== undefined ? j.bottom : pos[1];
      el.style.cssText = `width:${size}px;height:${size}px;${side}:calc(${off}px + env(safe-area-inset-${side},0px));bottom:calc(${bot}px + env(safe-area-inset-bottom,0px));${j.color ? '--tb:' + j.color : ''}`;
      getTouchLayer().appendChild(el);
      return addWidget(el, {
        gone: offLang,
        start() { I.press(j.action, p, 'touch'); el.classList.add('on'); if (navigator.vibrate) guard('vibrate', () => navigator.vibrate(8)); },
        move() {},
        end() { I.release(j.action, p, 'touch'); el.classList.remove('on'); },
      });
    },
    destroy() {
      dead = true;
      I.releaseAll(); I.removeWidgets(); inputs.delete(I);
      offs.forEach(f => f());
    },
  };

  function widgetZone(z, cls) {
    const el = doc.createElement('div');
    el.className = cls;
    el.style.cssText = `left:${z.left * 100}%;top:${z.top * 100}%;width:${z.width * 100}%;height:${z.height * 100}%`;
    getTouchLayer().appendChild(el);
    return el;
  }
  function addWidget(el, h) {
    let id = null, r = null;
    const w = { el, reset() { if (id !== null) { id = null; h.end(); } }, remove() { w.reset(); el.remove(); if (h.gone) h.gone(); const i = widgets.indexOf(w); if (i >= 0) widgets.splice(i, 1); } };
    el.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation();
      if (id !== null || dead || uiOpen()) return;
      id = e.pointerId; r = el.getBoundingClientRect();
      try { el.setPointerCapture(id); } catch (err) { /* synthetic pointer */ }
      h.start(e, r);
    });
    el.addEventListener('pointermove', e => { if (e.pointerId === id) h.move(e, r); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, e => { if (e.pointerId === id) { id = null; h.end(); } });
    widgets.push(w);
    return w;
  }

  const offs = [];
  const listen = (el, type, fn, opt) => { el.addEventListener(type, fn, opt); offs.push(() => el.removeEventListener(type, fn, opt)); };
  const PAGE_KEYS = /^(Arrow|Space$|Page|Home$|End$)/;
  listen(global, 'keydown', e => {
    if (typing(e) || uiOpen()) return;
    if (e.ctrlKey && !/^Control/.test(e.code) || e.metaKey || e.altKey && !/^Alt/.test(e.code)) return;
    let mine = false;
    players.forEach((s, i) => { for (const a in s.keys) if (s.keys[a].includes(e.code)) { mine = true; if (!e.repeat) I.press(a, i, e.code); } });
    if (mine || PAGE_KEYS.test(e.code)) e.preventDefault();
  });
  listen(global, 'keyup', e => {
    if (/^Meta/.test(e.code)) return releaseKeys(); // macOS drops keyup while Cmd is held
    players.forEach((s, i) => { for (const a in s.keys) if (s.keys[a].includes(e.code)) I.release(a, i, e.code); });
  });
  const releaseKeys = () => players.forEach((s, i) => { for (const a in s.held) for (const src of Array.from(s.held[a])) if (src !== 'pad' && src !== 'touch') I.release(a, i, src); });

  const local = e => { const r = target.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  listen(target, 'pointerdown', e => {
    if (uiOpen() || e.button > 0 || e.target.closest && e.target.closest('.kit-ui,.kit-touch,.kit-pausebtn')) return;
    const [x, y] = local(e);
    const p = { id: e.pointerId, type: e.pointerType, x, y, startX: x, startY: y, dx: 0, dy: 0, vx: 0, vy: 0, t0: performance.now(), t: performance.now(), swiped: false, cancelled: false };
    pointers.set(e.pointerId, p);
    fire('down', p);
  });
  const hover = (e, inside) => { const [x, y] = local(e); mouse.dx = mouse.inside ? x - mouse.x : 0; mouse.dy = mouse.inside ? y - mouse.y : 0; mouse.x = x; mouse.y = y; mouse.inside = inside; };
  listen(global, 'pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const on = !uiOpen() && (e.target === target || !!(target.contains && target.contains(e.target))) && !(e.target.closest && e.target.closest('.kit-ui,.kit-touch,.kit-pausebtn')), was = mouse.inside;
    hover(e, on);
    if ((on || was) && !e.buttons) fire('hover', mouse);
  });
  listen(doc.documentElement, 'pointerleave', e => { if (mouse.inside && e.pointerType === 'mouse') { hover(e, false); fire('hover', mouse); } });
  listen(global, 'pointermove', e => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const [x, y] = local(e), now = performance.now(), dt = Math.max(1, now - p.t) / 1000;
    p.dx = x - p.x; p.dy = y - p.y;
    p.vx = lerp(p.vx, p.dx / dt, 0.4); p.vy = lerp(p.vy, p.dy / dt, 0.4);
    p.x = x; p.y = y; p.t = now;
    fire('move', p);
    const sx = x - p.startX, sy = y - p.startY;
    if (!p.swiped && Math.hypot(sx, sy) > 28 && now - p.t0 < 500) {
      p.swiped = true;
      p.dir = Math.abs(sx) > Math.abs(sy) ? (sx > 0 ? 'right' : 'left') : (sy > 0 ? 'down' : 'up');
      fire('swipe', p);
    }
  });
  const end = e => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    pointers.delete(e.pointerId);
    p.cancelled = e.type === 'pointercancel';
    p.held = (performance.now() - p.t0) / 1000;
    fire('up', p);
    if (!p.cancelled && p.held < 0.3 && Math.hypot(p.x - p.startX, p.y - p.startY) < 14) fire('tap', p);
  };
  listen(global, 'pointerup', end);
  listen(global, 'pointercancel', end);
  inputs.add(I);
  return I;
};

// ---------------------------------------------------------------- audio
const NOTE = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const midiOf = n => {
  if (typeof n === 'number') return n;
  const m = /^([a-g])([#b]?)(-?\d)$/i.exec(n);
  return m ? NOTE[m[1].toLowerCase()] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) + 1) * 12 : 60;
};
const midiHz = m => 440 * Math.pow(2, (m - 69) / 12);
const hz = f => typeof f === 'string' ? midiHz(midiOf(f)) : f;

const audio = Kit.audio = (() => {
  let ctx = null, master, sfxBus, musicBus, duck, noiseBuf, voices = [];
  const MAX_VOICES = 28;
  const bank = {};
  const A = {
    get ctx() { return ctx; },
    get ready() { return !!ctx && ctx.state === 'running'; },
    get time() { return ctx ? ctx.currentTime : performance.now() / 1000; },
    get voices() { prune(); return voices.length; },
    maxVoices: MAX_VOICES,
  };
  const prune = () => { const t = ctx ? ctx.currentTime : 0; voices = voices.filter(v => v.end > t); };

  function create() {
    const AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC({ latencyHint: 'interactive' });
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -10; limiter.ratio.value = 12; limiter.attack.value = 0.003; limiter.release.value = 0.18;
    master = ctx.createGain(); sfxBus = ctx.createGain(); musicBus = ctx.createGain();
    duck = ctx.createBiquadFilter(); duck.type = 'lowpass'; duck.frequency.value = 18000;
    sfxBus.connect(master); musicBus.connect(duck).connect(master); master.connect(limiter).connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0), r = Kit.rng(7);
    for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1;
    A.master = master; A.sfxBus = sfxBus; A.musicBus = musicBus;
    applyVolumes(true);
    ctx.onstatechange = () => Kit.emit('audio', ctx.state);
    return true;
  }
  // iOS suspends or "interrupts" the context after calls, Siri and tab switches: every gesture retries.
  A.unlock = () => {
    if (!ctx && !guard('audio', create)) return;
    if (ctx.state !== 'running' && !doc.hidden) { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); }
  };
  for (const g of ['pointerup', 'touchend', 'keydown', 'click']) global.addEventListener(g, A.unlock, true);
  Kit.on('away', r => { if (r === 'hidden' && ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); });
  Kit.on('back', () => { if (ctx) A.unlock(); });

  function applyVolumes(now) {
    if (!ctx) return;
    const s = settings.data, t = ctx.currentTime, k = now ? 0.001 : 0.04;
    sfxBus.gain.setTargetAtTime(s.sfxOn ? s.sfx * s.sfx : 0, t, k);
    musicBus.gain.setTargetAtTime((s.musicOn ? s.music * s.music * 0.8 : 0) * (ducked ? 0.45 : 1), t, k);
    duck.frequency.setTargetAtTime(ducked ? 700 : 18000, t, 0.08);
  }
  let ducked = false;
  A.duck = on => { ducked = !!on; applyVolumes(); };
  const setting = (k, v) => { settings.set(k, v); applyVolumes(); Kit.emit('sound'); };
  A.setSfx = v => setting('sfx', clamp(v));
  A.setMusic = v => setting('music', clamp(v));
  A.toggleSfx = on => setting('sfxOn', on === undefined ? !settings.data.sfxOn : !!on);
  A.toggleMusic = on => setting('musicOn', on === undefined ? !settings.data.musicOn : !!on);
  Object.defineProperties(A, { sfxOn: { get: () => settings.data.sfxOn }, musicOn: { get: () => settings.data.musicOn } });

  function env(g, t, o, peak) {
    const a = o.attack === undefined ? 0.004 : o.attack, dur = o.dur || 0.2, hold = Math.min(o.hold || 0, Math.max(0, dur - a));
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    if (hold) g.gain.setValueAtTime(peak, t + a + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(a + hold + 0.01, dur));
  }
  function chain(src, g, o, bus) {
    let n = src;
    if (o.filter) {
      const f = ctx.createBiquadFilter(), t = ctx.currentTime + (o.delay || 0);
      f.type = o.filter; f.Q.value = o.q || 1;
      f.frequency.setValueAtTime(o.cutoff || 1000, t);
      if (o.cutoffTo) f.frequency.exponentialRampToValueAtTime(o.cutoffTo, t + (o.dur || 0.2));
      n.connect(f); n = f;
    }
    n.connect(g); n = g;
    if (o.pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = clamp(o.pan, -1, 1); n.connect(p); n = p; }
    n.connect(bus || sfxBus);
  }
  function voice(src, g, t, dur, prio) {
    prune();
    if (voices.length >= MAX_VOICES) {
      let i = 0;
      voices.forEach((v, k) => { if (v.prio < voices[i].prio || v.prio === voices[i].prio && v.end < voices[i].end) i = k; });
      if (voices[i].prio > prio) return false;
      const v = voices.splice(i, 1)[0], now = ctx.currentTime;
      v.g.gain.cancelScheduledValues(now); v.g.gain.setTargetAtTime(0, now, 0.008);
      try { v.src.stop(now + 0.05); } catch (e) { /* already stopped */ }
    }
    voices.push({ src, g, end: t + dur, prio });
    return true;
  }
  A.tone = (o = {}) => {
    if (!A.ready || !settings.data.sfxOn) return;
    const t = ctx.currentTime + (o.delay || 0), dur = o.dur || 0.2, k = o.pitch || 1;
    const g = ctx.createGain(), osc = ctx.createOscillator();
    if (!voice(osc, g, t, dur, o.priority || 0)) return;
    osc.type = o.type || 'sine';
    const f = hz(o.freq || 440) * k;
    osc.frequency.setValueAtTime(f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(1, hz(o.to) * k), t + (o.sweep || dur));
    if (o.detune) osc.detune.value = o.detune;
    if (o.vibrato) {
      const l = ctx.createOscillator(), lg = ctx.createGain();
      l.frequency.value = o.vibratoHz || 7; lg.gain.value = o.vibrato; l.connect(lg).connect(osc.detune); l.start(t); l.stop(t + dur + 0.02);
    }
    env(g, t, o, (o.vol === undefined ? 0.3 : o.vol));
    chain(osc, g, o);
    osc.start(t); osc.stop(t + dur + 0.03);
  };
  A.noise = (o = {}) => {
    if (!A.ready || !settings.data.sfxOn) return;
    const t = ctx.currentTime + (o.delay || 0), dur = o.dur || 0.2;
    const g = ctx.createGain(), src = ctx.createBufferSource();
    if (!voice(src, g, t, dur, o.priority || 0)) return;
    src.buffer = noiseBuf; src.loop = true; src.playbackRate.value = o.pitch || 1;
    env(g, t, o, (o.vol === undefined ? 0.3 : o.vol));
    chain(src, g, Object.assign({ filter: 'lowpass', cutoff: 2000 }, o));
    src.start(t, Math.random()); src.stop(t + dur + 0.03);
  };
  // spec: array of {noise:true, ...} / tone options, or function({vol, pitch, pan})
  A.define = (name, spec) => { bank[name] = spec; };
  A.sounds = () => Object.keys(bank);
  A.play = (name, o = {}) => {
    const spec = bank[name];
    if (!spec || !A.ready || !settings.data.sfxOn) return;
    if (typeof spec === 'function') return guard('sfx', spec, o);
    const vol = o.vol === undefined ? 1 : o.vol, pitch = o.pitch || 1;
    for (const s of spec) {
      const m = Object.assign({}, s, { vol: (s.vol === undefined ? 0.3 : s.vol) * vol, pitch: (s.pitch || 1) * pitch, delay: (s.delay || 0) + (o.delay || 0), pan: o.pan || s.pan || 0, priority: o.priority || s.priority || 0 });
      if (s.noise) A.noise(m); else A.tone(m);
    }
  };
  const seq = (notes, gap, o) => notes.map((n, i) => Object.assign({ freq: n, delay: i * gap }, o));
  Object.entries({
    hover: [{ freq: 880, dur: 0.05, vol: 0.06, type: 'triangle' }],
    click: [{ freq: 520, to: 780, dur: 0.08, vol: 0.22, type: 'triangle' }],
    back: [{ freq: 620, to: 360, dur: 0.1, vol: 0.2, type: 'triangle' }],
    coin: seq(['B5', 'E6'], 0.07, { dur: 0.22, vol: 0.2, type: 'triangle' }),
    pop: [{ freq: 300, to: 900, dur: 0.09, vol: 0.3 }],
    jump: [{ freq: 240, to: 620, dur: 0.2, vol: 0.26, type: 'triangle' }],
    land: [{ freq: 150, to: 60, dur: 0.12, vol: 0.4 }, { noise: true, cutoff: 700, dur: 0.08, vol: 0.18 }],
    hit: [{ freq: 210, to: 70, dur: 0.16, vol: 0.45, type: 'triangle' }, { noise: true, cutoff: 2600, cutoffTo: 400, dur: 0.12, vol: 0.35 }],
    kick: [{ freq: 170, to: 48, dur: 0.16, vol: 0.7 }, { noise: true, filter: 'bandpass', cutoff: 1800, dur: 0.05, vol: 0.35 }],
    boom: [{ freq: 110, to: 30, dur: 0.6, vol: 0.7, priority: 1 }, { noise: true, cutoff: 1400, cutoffTo: 90, dur: 0.7, vol: 0.5, priority: 1 }],
    whoosh: [{ noise: true, filter: 'bandpass', cutoff: 400, cutoffTo: 2600, q: 1.4, dur: 0.28, attack: 0.09, vol: 0.35 }],
    boost: [{ freq: 130, to: 520, dur: 0.5, vol: 0.2, type: 'sawtooth', filter: 'lowpass', cutoff: 900, cutoffTo: 3000 }, { noise: true, filter: 'bandpass', cutoff: 500, cutoffTo: 3200, dur: 0.55, attack: 0.05, vol: 0.3 }],
    skid: [{ noise: true, filter: 'bandpass', cutoff: 2300, q: 5, dur: 0.18, vol: 0.2 }],
    powerup: seq(['G4', 'C5', 'E5', 'G5', 'C6'], 0.055, { dur: 0.2, vol: 0.2, type: 'triangle', priority: 1 }),
    error: [{ freq: 220, to: 160, dur: 0.22, vol: 0.2, type: 'square', filter: 'lowpass', cutoff: 1200 }],
    count: [{ freq: 'A4', dur: 0.22, vol: 0.32, type: 'triangle', priority: 2 }],
    go: [{ freq: 'A5', dur: 0.5, vol: 0.32, type: 'triangle', priority: 2 }, { freq: 'E5', dur: 0.5, vol: 0.2, type: 'triangle', priority: 2 }],
    star: [{ freq: 'E6', dur: 0.5, vol: 0.16, priority: 1 }, { freq: 'B6', dur: 0.6, vol: 0.1, delay: 0.05, priority: 1 }],
    tick: [{ freq: 1300, dur: 0.03, vol: 0.09, type: 'square' }],
    whistle: [{ freq: 2350, dur: 0.45, hold: 0.36, vol: 0.13, vibrato: 90, vibratoHz: 32, priority: 2 }],
    win: seq(['C5', 'E5', 'G5', 'C6', 'G5', 'C6'], 0.11, { dur: 0.36, vol: 0.24, type: 'triangle', priority: 2 }),
    lose: seq(['G4', 'E4', 'D4', 'C4'], 0.17, { dur: 0.42, vol: 0.22, type: 'triangle', priority: 2 }),
    cheer: [{ noise: true, filter: 'bandpass', cutoff: 900, cutoffTo: 1500, q: 0.7, dur: 1.9, attack: 0.25, hold: 0.6, vol: 0.4, priority: 1 }, { noise: true, filter: 'bandpass', cutoff: 2400, q: 2, dur: 1.5, attack: 0.3, vol: 0.14, priority: 1 }],
    ooh: [{ noise: true, filter: 'bandpass', cutoff: 700, cutoffTo: 320, q: 1.2, dur: 1.1, attack: 0.12, vol: 0.4, priority: 1 }],
  }).forEach(([k, v]) => A.define(k, v));

  // Continuous sounds. set({level 0..1, pitch 0..1}); stop(). Safe to create before unlock.
  A.loop = (kind = 'engine', o = {}) => {
    const vol = o.vol === undefined ? 0.25 : o.vol;
    let n = null, level = 0, pitch = 0, dead = false;
    const build = () => {
      const g = ctx.createGain(), f = ctx.createBiquadFilter(), src = [];
      g.gain.value = 0; f.connect(g);
      let out = g;
      if (ctx.createStereoPanner) { out = ctx.createStereoPanner(); out.pan.value = o.pan || 0; g.connect(out); }
      out.connect(sfxBus);
      if (kind === 'engine') {
        f.type = 'lowpass'; f.Q.value = 2;
        for (const [type, mul, v] of [['sawtooth', 1, 0.5], ['square', 0.5, 0.35], ['triangle', 2.01, 0.25]]) {
          const osc = ctx.createOscillator(), og = ctx.createGain();
          osc.type = type; og.gain.value = v; osc.connect(og).connect(f); osc.start(); src.push([osc, mul]);
        }
      } else {
        const b = ctx.createBufferSource();
        b.buffer = noiseBuf; b.loop = true; b.connect(f); b.start(); src.push([b, 0]);
        f.type = 'bandpass'; f.Q.value = kind === 'crowd' ? 0.6 : 1.1;
      }
      n = { g, f, src };
    };
    const H = {
      set(s) {
        if (dead) return;
        if (s.level !== undefined) level = clamp(s.level);
        if (s.pitch !== undefined) pitch = clamp(s.pitch);
        if (!A.ready) return;
        if (!n) build();
        const t = ctx.currentTime, k = 0.05;
        n.g.gain.setTargetAtTime(Kit.paused ? 0 : level * vol, t, k);
        if (kind === 'engine') {
          const base = (o.base || 52) * (1 + pitch * 2.6);
          n.src.forEach(([osc, mul]) => osc.frequency.setTargetAtTime(base * mul, t, k));
          n.f.frequency.setTargetAtTime(260 + pitch * 1500, t, k);
        } else n.f.frequency.setTargetAtTime(kind === 'crowd' ? 500 + pitch * 900 : 250 + pitch * 1800, t, k);
      },
      stop() {
        if (dead) return;
        dead = true; offPause(); offResume();
        if (n) { const t = ctx.currentTime; n.g.gain.setTargetAtTime(0, t, 0.05); n.src.forEach(([s]) => s.stop(t + 0.4)); }
      },
    };
    const offPause = Kit.on('pause', () => H.set({})), offResume = Kit.on('resume', () => H.set({}));
    return H;
  };

  // ---- generative music
  const SCALES = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], mixolydian: [0, 2, 4, 5, 7, 9, 10], lydian: [0, 2, 4, 6, 7, 9, 11] };
  A.songs = {
    menu: { bpm: 92, root: 'C3', scale: 'major', chords: [0, 5, 3, 4], swing: 0.18, seed: 11, pluck: 'x..xx.x.x..xx.x.', bass: 'x.....x.x.......', drums: { kick: 'x.......x.......', shaker: '..x...x...x...x.', conga: '......x..x....x.' }, lead: 'steel', density: 0.4 },
    race: { bpm: 138, root: 'D3', scale: 'mixolydian', chords: [0, 0, 3, 6, 0, 3, 4, 4], seed: 23, pluck: 'x.xx.xx.x.xx.xx.', bass: 'x.x.x.xxx.x.x.x.', drums: { kick: 'x...x...x...x...', snare: '....x.......x..x', hat: 'x.x.x.x.x.x.x.x.', conga: '..x..x....x..x..' }, lead: 'square', density: 0.6 },
    match: { bpm: 116, root: 'G2', scale: 'major', chords: [0, 3, 4, 0, 5, 3, 1, 4], seed: 5, pluck: 'x..x..x.x..x..x.', bass: 'x..x..x...x.x...', drums: { kick: 'x..x..x.x..x..x.', snare: '....x..x....x...', hat: '..x...x...x...x.', conga: 'x.xx.x.xx.xx.x.x' }, lead: 'marimba', density: 0.5 },
    arena: { bpm: 124, root: 'A2', scale: 'dorian', chords: [0, 0, 3, 3, 5, 6, 0, 0], seed: 77, pluck: 'x.x..x.xx.x..x.x', bass: 'x..xx.x.x..xx.x.', drums: { kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...xx', conga: 'x..x..x..x..x.x.' }, lead: 'marimba', density: 0.55 },
    night: { bpm: 84, root: 'F2', scale: 'lydian', chords: [0, 1, 0, 4], swing: 0.12, seed: 41, pluck: 'x...x..x..x.x...', bass: 'x.........x.....', drums: { kick: 'x.........x.....', shaker: 'x.x.x.x.x.x.x.x.' }, lead: 'steel', density: 0.35 },
  };
  const plucks = {};
  function pluckBuffer(m) { // Karplus-Strong nylon string
    if (plucks[m]) return plucks[m];
    const sr = ctx.sampleRate, len = Math.floor(sr * 1.1), b = ctx.createBuffer(1, len, sr), d = b.getChannelData(0), f = midiHz(m);
    const per = sr / f - 0.5, n = Math.floor(per), frac = per - n, r = Kit.rng(m);
    let lp = 0;
    for (let i = 0; i < n; i++) { lp += (r() * 2 - 1 - lp) * 0.5; d[i] = lp; }
    for (let i = n + 1; i < len; i++) d[i] = ((d[i - n] * (1 - frac) + d[i - n - 1] * frac) + d[i - n]) * 0.4975;
    for (let i = 0; i < 400; i++) d[len - 1 - i] *= i / 400;
    return (plucks[m] = b);
  }
  let song = null, timer = 0, beatCbs = [];
  const mus = (src, g, t, dur) => { g.connect(song.out); src.start(t); src.stop(t + dur + 0.05); };
  const mgain = (t, peak, a, dur) => { const g = ctx.createGain(); env(g, t, { attack: a, dur }, Math.max(0.0002, peak)); return g; };
  function mtone(type, m, t, dur, vol, o = {}) {
    const osc = ctx.createOscillator(), g = mgain(t, vol, o.attack || 0.005, dur);
    osc.type = type; osc.frequency.setValueAtTime(midiHz(m), t);
    if (o.from) { osc.frequency.setValueAtTime(midiHz(o.from), t); osc.frequency.exponentialRampToValueAtTime(midiHz(m), t + 0.09); }
    if (o.vibrato) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 5.5; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(o.vibrato, t + 0.3); l.connect(lg).connect(osc.detune); l.start(t); l.stop(t + dur + 0.05); }
    let n = osc;
    if (o.cut) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.cut; osc.connect(f); n = f; }
    n.connect(g); mus(osc, g, t, dur);
  }
  function mnoise(t, dur, vol, type, freq) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = mgain(t, vol, 0.002, dur);
    s.buffer = noiseBuf; f.type = type; f.frequency.value = freq; s.connect(f).connect(g); mus(s, g, t, dur);
  }
  const degNote = (S, deg, oct = 0) => { const n = S.scale.length, d = Math.floor(deg / n); return S.root + S.scale[deg - d * n] + 12 * (d + oct); };
  const at = (pat, i) => !!pat && pat[i % pat.length] === 'x';

  function makeMotif(r, density) {
    const out = []; let d = r.pick([0, 2, 4]);
    for (let i = 0; i < 16; i++) {
      const strong = i % 4 === 0;
      if (!r.chance(strong ? density + 0.3 : i % 2 ? density * 0.25 : density)) { out.push(null); continue; }
      d = clamp(d + r.pick([-2, -1, -1, 1, 1, 2]), -2, 7);
      if (strong) d = [0, 2, 4, 7].reduce((a, b) => Math.abs(b - d) < Math.abs(a - d) ? b : a);
      out.push(d);
    }
    return out;
  }
  function playStep(S, step, t) {
    const i = step % 16, bar = Math.floor(step / 16), chord = S.chords[bar % S.chords.length], it = S.intensity, six = 15 / S.bpm;
    const D = S.drums || {};
    if (it > 0.2) {
      if (at(D.kick, i)) mtoneDrop(t, 0.5);
      if (at(D.shaker, i)) mnoise(t, 0.05, 0.1, 'highpass', 6500);
    }
    if (it > 0.35 && at(D.conga, i)) { const hi = i % 3 === 0; mtone('sine', hi ? 62 : 55, t, 0.16, 0.22, { from: hi ? 67 : 60 }); }
    if (it > 0.45) {
      if (at(D.hat, i)) mnoise(t, i % 4 === 2 ? 0.09 : 0.035, 0.09, 'highpass', 8000);
      if (at(D.snare, i)) { mnoise(t, 0.13, 0.22, 'bandpass', 2100); mtone('triangle', 55, t, 0.08, 0.16); }
    }
    if (at(S.bass, i)) mtone('triangle', degNote(S, chord + (i % 8 === 6 ? 4 : 0)), t, six * 2.6, 0.34, { cut: 700 });
    if (it > 0.1 && at(S.pluck, i)) {
      const up = i % 4 === 3, notes = [0, 2, 4, 7];
      notes.slice(it > 0.3 ? 0 : 2).forEach((n, k, l) => {
        const s = ctx.createBufferSource(), g = ctx.createGain();
        s.buffer = pluckBuffer(degNote(S, chord + n, 1));
        g.gain.value = (i % 4 === 0 ? 0.24 : 0.15); s.connect(g);
        mus(s, g, t + (up ? l.length - 1 - k : k) * 0.011, 1);
      });
    }
    if (i === 0) [0, 2, 4].forEach(n => mtone('sine', degNote(S, chord + n, 1), t, six * 17, 0.055 * (1.3 - it * 0.7), { attack: 0.4 }));
    const phrase = bar % 8, resting = phrase === 3 || phrase === 7;
    if (it > 0.3 && !(resting && i > 7)) {
      const motif = S.motifs[[0, 1, 0, 2, 0, 1, 3, 2][phrase]], d = motif[i];
      if (d !== null) {
        const m = degNote(S, chord + d, 2), v = i % 4 === 0 ? 1 : 0.75;
        if (S.lead === 'steel') { mtone('triangle', m, t, six * 5, 0.13 * v, { from: m - 1, vibrato: 14, attack: 0.02, cut: 3000 }); }
        else if (S.lead === 'marimba') { mtone('sine', m, t, 0.32, 0.2 * v); mtone('sine', m + 24, t, 0.07, 0.06 * v); }
        else { mtone('square', m, t, six * 1.8, 0.055 * v, { cut: 2600 }); mtone('triangle', m, t, six * 2.2, 0.09 * v); }
      }
    }
    if (it > 0.75 && i % 2 === 0) mtone('triangle', degNote(S, chord + [0, 4, 2, 7][(i / 2) % 4], 3), t, 0.1, 0.05);
  }
  function mtoneDrop(t, vol) {
    const o = ctx.createOscillator(), g = mgain(t, vol, 0.002, 0.2);
    o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(44, t + 0.12); o.connect(g); mus(o, g, t, 0.2);
  }
  function schedule() {
    if (!song) return;
    song.intensity += clamp(song.target - song.intensity, -0.03, 0.03);
    if (!A.ready) return;
    if (!song.out) { song.out = ctx.createGain(); song.out.connect(musicBus); song.t0 = ctx.currentTime + 0.08; song.step = 0; }
    const six = 15 / song.bpm;
    let t = song.t0 + song.step * six;
    if (t < ctx.currentTime - 0.3) { song.step = Math.ceil((ctx.currentTime - song.t0) / six); t = song.t0 + song.step * six; }
    while (t < ctx.currentTime + 0.16) {
      const s = song.step;
      if (settings.data.musicOn && t >= ctx.currentTime - 0.02) guard('music', () => playStep(song, s, Math.max(ctx.currentTime, t) + (s % 2 ? (song.swing || 0) * six : 0)));
      if (s % 4 === 0) { const b = s / 4, S = song; setTimeout(() => { if (song === S) beatCbs.forEach(f => guard('beat', f, b)); }, Math.max(0, (t - ctx.currentTime) * 1000)); }
      song.step++;
      t = song.t0 + song.step * six;
    }
  }
  A.music = (spec, o = {}) => {
    if (typeof spec === 'string') { if (song && song.name === spec) { if (o.intensity !== undefined) song.target = clamp(o.intensity); return; } spec = Object.assign({ name: spec }, A.songs[spec]); }
    A.stopMusic(o.fade);
    if (!spec || !spec.bpm) return;
    const r = Kit.rng(spec.seed || 1), density = spec.density || 0.5;
    song = Object.assign({}, spec, {
      root: midiOf(spec.root || 'C3'), scale: Array.isArray(spec.scale) ? spec.scale : SCALES[spec.scale || 'major'], chords: spec.chords || [0, 3, 4, 0],
      motifs: [0, 1, 2, 3].map(() => makeMotif(r, density)), step: 0, out: null, t0: 0, wall: performance.now(),
    });
    song.intensity = song.target = o.intensity === undefined ? 0.6 : clamp(o.intensity);
    if (!timer) timer = setInterval(() => guard('music', schedule), 30);
    schedule();
  };
  A.stopMusic = (fade = 0.4) => {
    if (!song) return;
    const s = song; song = null;
    if (s.out) { s.out.gain.setTargetAtTime(0, ctx.currentTime, Math.max(0.01, fade / 3)); setTimeout(() => s.out.disconnect(), fade * 1000 + 300); }
  };
  A.intensity = v => { if (v !== undefined && song) song.target = clamp(v); return song ? song.target : 0; };
  // Runs even before audio is unlocked, so visuals can always follow it.
  A.beat = () => {
    const bpm = song ? song.bpm : 100;
    const s = song && song.out ? ctx.currentTime - song.t0 : (performance.now() - (song ? song.wall : 0)) / 1000;
    const beat = Math.max(0, s * bpm / 60);
    return { bpm, beat, index: Math.floor(beat), phase: beat % 1, bar: Math.floor(beat / 4), pulse: Math.pow(1 - beat % 1, 3) };
  };
  A.onBeat = fn => { beatCbs.push(fn); return () => { beatCbs = beatCbs.filter(f => f !== fn); }; };
  return A;
})();

// ---------------------------------------------------------------- canvas 2D
Kit.canvas2d = (o = {}) => {
  const el = o.el || doc.createElement('canvas'), ctx = el.getContext('2d', { alpha: o.alpha !== false, desynchronized: false });
  const maxDpr = o.maxDpr || 2, parent = o.parent || doc.body, full = !o.parent;
  if (o.className) el.className = o.className; else if (full) el.className = 'kit-canvas';
  if (!el.isConnected) parent.appendChild(el);
  const C = {
    el, ctx, w: 1, h: 1, dpr: 1, get safe() { return Kit.view.safe; }, onResize: o.onResize,
    _fit() {
      const w = full ? Kit.view.w : Math.max(1, parent.clientWidth), h = full ? Kit.view.h : Math.max(1, parent.clientHeight), dpr = Math.min(maxDpr, global.devicePixelRatio || 1);
      if (w === C.w && h === C.h && dpr === C.dpr) return;
      C.w = w; C.h = h; C.dpr = dpr;
      el.width = Math.round(w * dpr); el.height = Math.round(h * dpr);
      el.style.width = w + 'px'; el.style.height = h + 'px';
      if (C.onResize) C.onResize(C);
    },
    begin(clear = true) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      if (clear) ctx.clearRect(0, 0, el.width, el.height);
      ctx.setTransform(C.dpr, 0, 0, C.dpr, 0, 0);
      return ctx;
    },
    destroy() { canvases.delete(C); el.remove(); },
  };
  measure(); C._fit(); canvases.add(C);
  return C;
};

const spriteCache = new Map();
// Pre-rendered drawing. draw(ctx, w, h) in CSS px. Same key returns the cached canvas.
Kit.sprite = (key, w, h, draw, dpr = Kit.view.dpr) => {
  const k = key + '|' + w + '|' + h + '|' + dpr;
  if (key && spriteCache.has(k)) return spriteCache.get(k);
  const c = doc.createElement('canvas'), x = c.getContext('2d');
  c.width = Math.max(1, Math.ceil(w * dpr)); c.height = Math.max(1, Math.ceil(h * dpr)); x.scale(dpr, dpr);
  draw(x, w, h); c.cssW = w; c.cssH = h;
  if (key) spriteCache.set(k, c);
  return c;
};

const FONT = '"Avenir Next", ui-rounded, "SF Pro Rounded", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const parseColor = (() => {
  const cache = {};
  let x = null;
  return c => {
    if (Array.isArray(c)) return c;
    if (cache[c]) return cache[c];
    let m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(c), out;
    if (m) {
      const h = m[1].length === 3 ? m[1].replace(/./g, '$&$&') : m[1], n = parseInt(h, 16);
      out = [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
    } else {
      x = x || doc.createElement('canvas').getContext('2d', { willReadFrequently: true });
      x.clearRect(0, 0, 1, 1); x.fillStyle = c; x.fillRect(0, 0, 1, 1);
      const d = x.getImageData(0, 0, 1, 1).data; out = [d[0] / 255, d[1] / 255, d[2] / 255];
    }
    return (cache[c] = out);
  };
})();
Kit.color = parseColor;
const cssColor = (c, a = 1) => { const p = parseColor(c); return `rgba(${Math.round(p[0] * 255)},${Math.round(p[1] * 255)},${Math.round(p[2] * 255)},${a})`; };
const mixColor = (a, b, t) => { a = parseColor(a); b = parseColor(b); return [0, 1, 2].map(i => lerp(a[i], b[i], t)); };
Kit.draw = {
  FONT, css: cssColor, mix: (a, b, t) => cssColor(mixColor(a, b, t)),
  font: (size, weight = 800) => `${weight} ${size}px ${FONT}`,
  roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  },
  star(ctx, x, y, r, points = 5, inner = 0.5, rot = -Math.PI / 2) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) { const a = rot + i * Math.PI / points, q = i % 2 ? r * inner : r; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
    ctx.closePath();
  },
  // o: {size, color, weight, align, baseline, outline, outlineWidth, maxWidth (shrinks to fit), alpha}
  text(ctx, str, x, y, o = {}) {
    let size = o.size || 20;
    ctx.save();
    if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
    ctx.font = Kit.draw.font(size, o.weight);
    if (o.maxWidth) { const w = ctx.measureText(str).width; if (w > o.maxWidth) { size *= o.maxWidth / w; ctx.font = Kit.draw.font(size, o.weight); } }
    ctx.textAlign = o.align || 'left'; ctx.textBaseline = o.baseline || 'alphabetic';
    if (o.outline) { ctx.lineJoin = 'round'; ctx.lineWidth = o.outlineWidth || Math.max(3, size * 0.2); ctx.strokeStyle = o.outline; ctx.strokeText(str, x, y); }
    ctx.fillStyle = o.color || '#fff'; ctx.fillText(str, x, y);
    ctx.restore();
    return size;
  },
};

// Pooled 2D particles. shapes: circle, square, star, ring, glow, streak
Kit.particles2d = (max = 400) => {
  const pool = Array.from({ length: max }, () => ({ life: 0 }));
  let next = 0;
  const S = {
    get count() { return pool.reduce((n, p) => n + (p.life > 0 ? 1 : 0), 0); },
    emit(o) {
      const p = pool[next]; next = (next + 1) % max;
      p.x = o.x; p.y = o.y; p.vx = o.vx || 0; p.vy = o.vy || 0; p.life = p.max = o.life || 0.6;
      p.size = o.size || 6; p.sizeEnd = o.sizeEnd === undefined ? 0 : o.sizeEnd; p.color = cssColor(o.color || '#fff'); p.alpha = o.alpha === undefined ? 1 : o.alpha;
      p.gravity = o.gravity || 0; p.drag = o.drag || 0; p.rot = o.rot || 0; p.spin = o.spin || 0; p.shape = o.shape || 'circle'; p.add = !!o.additive;
      return p;
    },
    // o: emit() options plus {count, speed, speedVar 0..1, angle, spread, colors[]}
    burst(x, y, o = {}) {
      const n = Math.round((o.count || 12) * (Kit.reducedMotion ? 0.5 : 1));
      for (let i = 0; i < n; i++) {
        const a = (o.angle || 0) + (Math.random() - 0.5) * (o.spread === undefined ? TAU : o.spread), v = (o.speed || 160) * (1 - Math.random() * (o.speedVar === undefined ? 0.6 : o.speedVar));
        S.emit(Object.assign({}, o, { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: (o.life || 0.6) * (0.6 + Math.random() * 0.4), rot: Math.random() * TAU, color: o.colors ? o.colors[Math.floor(Math.random() * o.colors.length)] : o.color }));
      }
    },
    update(dt) {
      for (const p of pool) {
        if (p.life <= 0) continue;
        p.life -= dt; p.vy += p.gravity * dt;
        const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy *= k;
        p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.spin * dt;
      }
    },
    draw(ctx) {
      ctx.save();
      for (const p of pool) {
        if (p.life <= 0) continue;
        const k = p.life / p.max, s = lerp(p.sizeEnd, p.size, k);
        if (s < 0.2) continue;
        ctx.globalAlpha = p.alpha * Math.min(1, k * 2); ctx.globalCompositeOperation = p.add ? 'lighter' : 'source-over';
        ctx.fillStyle = ctx.strokeStyle = p.color;
        if (p.shape === 'circle') { ctx.beginPath(); ctx.arc(p.x, p.y, s, 0, TAU); ctx.fill(); }
        else if (p.shape === 'ring') { ctx.lineWidth = Math.max(1, s * 0.2 * k); ctx.beginPath(); ctx.arc(p.x, p.y, s, 0, TAU); ctx.stroke(); }
        else if (p.shape === 'streak') { const v = Math.hypot(p.vx, p.vy) || 1; ctx.lineWidth = s * 0.5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx / v * s * 4, p.y - p.vy / v * s * 4); ctx.stroke(); }
        else if (p.shape === 'glow') { const g = Kit.sprite('glow' + p.color, 64, 64, c => { const q = c.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, p.color); q.addColorStop(1, p.color.replace(/[\d.]+\)$/, '0)')); c.fillStyle = q; c.fillRect(0, 0, 64, 64); }, 1); ctx.drawImage(g, p.x - s, p.y - s, s * 2, s * 2); }
        else { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); if (p.shape === 'star') { Kit.draw.star(ctx, 0, 0, s); ctx.fill(); } else ctx.fillRect(-s, -s * 0.6, s * 2, s * 1.2); ctx.restore(); }
      }
      ctx.restore();
    },
    clear() { pool.forEach(p => { p.life = 0; }); },
  };
  return S;
};

// ---------------------------------------------------------------- UI
Kit.addText({
  en: {
    'kit.pause': 'Pause', 'kit.paused': 'Paused', 'kit.resume': 'Resume', 'kit.restart': 'Restart', 'kit.help': 'How to play', 'kit.quit': 'Back to arcade',
    'kit.sound': 'Sound', 'kit.music': 'Music', 'kit.language': 'Language', 'kit.on': 'On', 'kit.off': 'Off', 'kit.ok': 'Got it', 'kit.back': 'Back', 'kit.close': 'Close',
    'kit.score': 'Score', 'kit.best': 'Best', 'kit.newBest': 'New record!', 'kit.again': 'Play again', 'kit.next': 'Next', 'kit.leaderboard': 'Top 10', 'kit.name': 'Name',
    'kit.enterName': 'You made the top 10!', 'kit.yourName': 'Your name', 'kit.save': 'Save', 'kit.noScores': 'No scores yet. Be the first!', 'kit.go': 'Go!', 'kit.stars': '{n} of 3 stars', 'kit.locked': 'Locked',
    'kit.noGl': 'This game needs WebGL 2', 'kit.noGlBody': 'Your browser cannot draw 3D right now. Update it, or turn on hardware acceleration, then try again.',
  },
  ro: {
    'kit.pause': 'Pauză', 'kit.paused': 'Pauză', 'kit.resume': 'Continuă', 'kit.restart': 'De la capăt', 'kit.help': 'Cum se joacă', 'kit.quit': 'Toate jocurile',
    'kit.sound': 'Sunete', 'kit.music': 'Muzică', 'kit.language': 'Limbă', 'kit.on': 'Pornit', 'kit.off': 'Oprit', 'kit.ok': 'Am înțeles', 'kit.back': 'Înapoi', 'kit.close': 'Închide',
    'kit.score': 'Scor', 'kit.best': 'Record', 'kit.newBest': 'Record nou!', 'kit.again': 'Joacă din nou', 'kit.next': 'Mai departe', 'kit.leaderboard': 'Top 10', 'kit.name': 'Nume',
    'kit.enterName': 'Ai intrat în top 10!', 'kit.yourName': 'Numele tău', 'kit.save': 'Salvează', 'kit.noScores': 'Niciun scor încă. Fii primul!', 'kit.go': 'Start!', 'kit.stars': '{n} din 3 stele', 'kit.locked': 'Blocat',
    'kit.noGl': 'Jocul are nevoie de WebGL 2', 'kit.noGlBody': 'Browserul tău nu poate desena 3D acum. Actualizează-l sau activează accelerarea hardware, apoi încearcă din nou.',
  },
});

const ICONS = {
  pause: '<path d="M8 5v14M16 5v14"/>', play: '<path d="M8 5l11 7-11 7z" fill="currentColor"/>', restart: '<path d="M5 12a7 7 0 1 0 2.3-5.2M5 4v4.5h4.5"/>',
  home: '<path d="M4 11.5L12 5l8 6.5M6.5 10v9h11v-9"/>', help: '<path d="M8.5 9a3.5 3.5 0 1 1 5 3.2c-1 .5-1.5 1.1-1.5 2.3M12 18.5v.01"/>',
  sound: '<path d="M4 10v4h3.5L12 18V6L7.5 10zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>', soundOff: '<path d="M4 10v4h3.5L12 18V6L7.5 10zM16 9.5l5 5M21 9.5l-5 5"/>',
  music: '<path d="M9 17.5V6l10-2v11.5"/><circle cx="6.8" cy="17.5" r="2.3" fill="currentColor"/><circle cx="16.8" cy="15.5" r="2.3" fill="currentColor"/>', musicOff: '<path d="M9 17.5V6l10-2v11.5M4 4l16 16"/>',
  star: '<path d="M12 3.5l2.6 5.5 6 .8-4.4 4.2 1.1 6L12 17.1 6.7 20l1.1-6L3.4 9.8l6-.8z" fill="currentColor"/>', trophy: '<path d="M8 4h8v6a4 4 0 0 1-8 0zM8 6H4.5c0 3 1.5 4.5 3.7 4.5M16 6h3.5c0 3-1.5 4.5-3.7 4.5M12 14v4M8 20h8"/>',
  left: '<path d="M14.5 5.5L8 12l6.5 6.5"/>', right: '<path d="M9.5 5.5L16 12l-6.5 6.5"/>', up: '<path d="M5.5 14.5L12 8l6.5 6.5"/>', down: '<path d="M5.5 9.5L12 16l6.5-6.5"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', lock: '<rect x="6" y="11" width="12" height="9" rx="2" fill="currentColor"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/>',
  flag: '<path d="M6 20V4h12l-3 4 3 4H6"/>', bolt: '<path d="M13 3L5.5 13.5H11L10 21l8-11h-5.5z" fill="currentColor"/>', heart: '<path d="M12 19.5C5 14.5 4 11 4.5 8.5 5.2 5.5 9.5 4.5 12 8c2.5-3.5 6.8-2.5 7.5.5.5 2.5-.5 6-7.5 11z" fill="currentColor"/>',
  user: '<circle cx="12" cy="8" r="3.7" fill="currentColor"/><path d="M5 20c0-8 14-8 14 0z" fill="currentColor"/>', users: '<circle cx="8.5" cy="8.5" r="3" fill="currentColor"/><circle cx="16" cy="9.5" r="2.5" fill="currentColor"/><path d="M3 19c0-7 11-7 11 0zM15.5 19c0-2-.5-3.5-1.3-4.6 3-1.4 6.8 0 6.8 4.6z" fill="currentColor"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>', target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3" fill="currentColor"/>', jump: '<path d="M12 18V6M6.5 11L12 5.5 17.5 11M6 20h12"/>', drift: '<path d="M4 17c5 1 5-9 10-9h5M15.5 4.5L19 8l-3.5 3.5"/>',
  globe: '<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c-5 5-5 11 0 16M12 4c5 5 5 11 0 16"/>',
};
const h = (tag, cls, kids) => {
  const el = doc.createElement(tag);
  if (cls) el.className = cls;
  if (typeof kids === 'string') el.textContent = kids;
  else if (kids) (Array.isArray(kids) ? kids : [kids]).forEach(k => k && el.appendChild(typeof k === 'string' ? doc.createTextNode(k) : k));
  return el;
};
// Text that follows the language: a key, an {en,ro} object, or a function returning a string.
const live = (el, v, params) => {
  if (v === undefined || v === null) return el;
  el._live = () => { el.textContent = typeof v === 'function' ? v() : typeof v === 'object' ? Kit.L(v, params) : Kit.t(v, params); };
  el._live(); el.dataset.live = '';
  return el;
};
Kit.on('lang', () => doc.querySelectorAll('[data-live]').forEach(el => el._live && el._live()));

const ui = Kit.ui = (() => {
  const stack = [];
  let root = null, toastBox = null, statBox = null;
  const getRoot = () => {
    if (!root) {
      root = h('div', 'kit-ui'); toastBox = h('div', 'kit-toasts'); toastBox.setAttribute('aria-live', 'polite');
      root.appendChild(toastBox); doc.body.appendChild(root);
    }
    return root;
  };
  const U = {
    get active() { return stack.length > 0; },
    get top() { return stack[stack.length - 1] || null; },
    get root() { return getRoot(); },
    el: h, live,
    icon: name => `<svg class="kit-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`,
    icons: Object.keys(ICONS),
  };
  // 'auto' stays at the bottom unless that would cover a button of the open screen
  let toastAt = 'auto';
  const placeToasts = () => {
    if (!toastBox) return;
    toastBox.classList.toggle('top', toastAt === 'top');
    const s = stack[stack.length - 1];
    if (toastAt !== 'auto' || !s || !toastBox.children.length) return;
    const boxes = Array.from(toastBox.children, c => c.getBoundingClientRect());
    if (U.focusables(s.el).some(b => { const q = b.getBoundingClientRect(); return boxes.some(r => q.left < r.right && q.right > r.left && q.top < r.bottom + 6 && q.bottom > r.top - 6); })) toastBox.classList.add('top');
  };
  const sync = () => {
    placeToasts();
    doc.documentElement.classList.toggle('kit-screen-open', stack.length > 0);
    stack.forEach((s, i) => { s.el.inert = i !== stack.length - 1; });
    Kit.emit('screens', stack.length);
  };

  // o: {label, icon, kind: primary|secondary|ghost|danger, onClick, small, aria, sound}
  U.button = o => {
    const b = h('button', 'kit-btn ' + (o.kind || 'secondary') + (o.small ? ' small' : ''));
    b.type = 'button';
    if (o.icon) { const i = h('span', 'kit-btn-icon'); i.innerHTML = U.icon(o.icon); b.appendChild(i); }
    if (o.label !== undefined) b.appendChild(live(h('span'), o.label)); else b.classList.add('icon-only');
    if (o.aria) { const a = () => b.setAttribute('aria-label', typeof o.aria === 'object' ? Kit.L(o.aria) : Kit.t(o.aria)); b._live = a; b.dataset.live = ''; a(); }
    if (o.disabled) b.disabled = true;
    b.addEventListener('click', e => { Kit.audio.play(o.sound || 'click'); if (o.onClick) guard('button', o.onClick, e); });
    return b;
  };
  U.toggle = o => {
    const b = h('button', 'kit-toggle'), i = h('span', 'kit-btn-icon'), sw = h('i');
    b.type = 'button'; b.setAttribute('role', 'switch');
    b.append(i, live(h('span'), o.label), sw);
    const draw = () => { const on = !!o.get(); b.setAttribute('aria-checked', on); i.innerHTML = o.icon ? U.icon(on ? o.icon : o.iconOff || o.icon) : ''; };
    b.addEventListener('click', () => { guard('toggle', o.set, !o.get()); draw(); Kit.audio.play('click'); });
    draw(); b.refresh = draw;
    return b;
  };
  // o: {options: [{value, label}], value, onChange, aria}
  U.segmented = o => {
    const g = h('div', 'kit-seg'); g.setAttribute('role', 'group');
    if (o.aria) g.setAttribute('aria-label', typeof o.aria === 'object' ? Kit.L(o.aria) : Kit.t(o.aria));
    g.value = o.value;
    const btns = o.options.map(op => {
      const b = live(h('button'), op.label); b.type = 'button';
      b.addEventListener('click', () => { g.set(op.value); Kit.audio.play('click'); if (o.onChange) guard('segmented', o.onChange, op.value); });
      g.appendChild(b); return [b, op.value];
    });
    g.set = v => { g.value = v; btns.forEach(([b, val]) => b.setAttribute('aria-pressed', val === v)); };
    g.set(o.value);
    return g;
  };
  U.languagePicker = () => {
    const s = U.segmented({ aria: 'kit.language', value: lang, options: [{ value: 'en', label: () => 'EN' }, { value: 'ro', label: () => 'RO' }], onChange: Kit.setLang });
    s.children[0].setAttribute('aria-label', 'English'); s.children[1].setAttribute('aria-label', 'Română');
    s._live = () => s.set(lang); s.dataset.live = ''; // refreshed with the live texts: no listener to forget
    return s;
  };

  // o: {title, subtitle, body (node|node[]|{en,ro}), buttons[], onBack, pause (reason held while open), wide, className, clear (no dimming), closeButton}
  U.screen = o => {
    const el = h('div', 'kit-screen kit-scroll' + (o.clear ? ' clear' : '') + (o.className ? ' ' + o.className : '')), card = h('div', 'kit-card' + (o.wide ? ' wide' : ''));
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    const body = h('div', 'kit-body'), foot = h('div', 'kit-actions');
    if (o.title) { const t = live(h('h2', 'kit-title'), o.title); t.id = 'kit-t' + Math.random().toString(36).slice(2, 8); el.setAttribute('aria-labelledby', t.id); card.appendChild(t); }
    if (o.subtitle) card.appendChild(live(h('p', 'kit-sub'), o.subtitle));
    card.append(body, foot); el.appendChild(card);
    let restore = null;
    const S = {
      el, card, body, open: false,
      setBody(b) {
        body.textContent = '';
        for (const k of Array.isArray(b) ? b : b ? [b] : []) body.appendChild(k.nodeType ? k : live(h('p', 'kit-text'), k));
        return S;
      },
      setButtons(list) { foot.textContent = ''; (list || []).forEach(b => foot.appendChild(b.nodeType ? b : U.button(b))); foot.hidden = !(list || []).length; return S; },
      show() {
        if (S.open) return S;
        S.open = true; restore = doc.activeElement; el.querySelectorAll('[data-live]').forEach(n => n._live && n._live()); // the language may have changed while closed
        getRoot().insertBefore(el, toastBox); stack.push(S);
        if (o.pause) Kit.pause(o.pause === true ? 'screen' : o.pause);
        releaseInputs(); sync(); el.scrollTop = 0;
        S.focus();
        return S;
      },
      focus() { const f = el.querySelector('[data-focus]') || el.querySelector('.kit-btn.primary:not(:disabled)') || U.focusables(el)[0]; if (f) f.focus({ preventScroll: true }); },
      close() {
        if (!S.open) return S;
        S.open = false;
        const i = stack.indexOf(S); if (i >= 0) stack.splice(i, 1);
        el.inert = true; el.classList.add('out'); setTimeout(() => { if (!S.open) { el.remove(); el.classList.remove('out'); } }, Kit.reducedMotion ? 0 : 160);
        sync();
        if (o.pause) Kit.resume(o.pause === true ? 'screen' : o.pause);
        if (U.top) { if (restore && restore.isConnected && U.top.el.contains(restore)) restore.focus({ preventScroll: true }); else U.top.focus(); } else if (doc.activeElement && doc.activeElement.blur) doc.activeElement.blur();
        if (o.onClose) guard('close', o.onClose);
        return S;
      },
      back() { if (o.onBack) { Kit.audio.play('back'); guard('back', o.onBack, S); } },
    };
    S.setBody(o.body); S.setButtons(o.buttons);
    return S;
  };
  U.closeAll = () => stack.slice().reverse().forEach(s => s.close());

  U.toast = (text, o = {}) => {
    getRoot();
    const t = h('div', 'kit-toast');
    if (o.icon) { const i = h('span', 'kit-btn-icon'); i.innerHTML = U.icon(o.icon); t.appendChild(i); }
    t.appendChild(live(h('span'), text)); toastBox.appendChild(t);
    toastAt = o.at || U.toastAt || 'auto'; placeToasts();
    while (toastBox.children.length > 3) toastBox.firstChild.remove();
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 250); }, o.ms || 2200);
    return t;
  };
  // Big announcement that never blocks play
  U.banner = (text, o = {}) => {
    getRoot().querySelectorAll('.kit-banner').forEach(b => b.remove());
    const b = h('div', 'kit-banner', [live(h('strong'), text), o.sub ? live(h('span'), o.sub) : null]);
    if (o.color) b.style.setProperty('--banner', o.color);
    if (typeof o.at === 'number') { b.style.top = clamp(o.at) * 100 + '%'; b.style.bottom = 'auto'; } else if (o.at) b.classList.add('at-' + o.at);
    b.setAttribute('role', 'status'); root.insertBefore(b, root.firstChild);
    setTimeout(() => b.remove(), o.ms || 1500);
    return b;
  };
  // Resolves after "Go!". Freezes while the game is paused. Resolves false if cancelled.
  U.countdown = (o = {}) => {
    const from = o.from || 3, stepMs = o.stepMs || 800;
    let n = from, left = 0, last = performance.now(), cancelled = false;
    const p = new Promise(res => {
      const id = setInterval(() => {
        const now = performance.now(), dt = now - last; last = now;
        if (cancelled) { clearInterval(id); res(false); return; }
        if (Kit.paused) return;
        left -= Math.min(dt, 100);
        if (left > 0) return;
        left = stepMs;
        if (n > 0) { U.banner(() => String(n + 1), { ms: stepMs, color: 'var(--sun)' }).classList.add('count'); Kit.audio.play('count'); if (o.onStep) guard('countdown', o.onStep, n); n--; }
        else { clearInterval(id); U.banner(o.go || 'kit.go', { ms: 900, color: 'var(--leaf-bright)' }).classList.add('count'); Kit.audio.play('go'); res(true); }
      }, 30);
    });
    p.cancel = () => { cancelled = true; };
    return p;
  };
  U.stars = n => {
    const s = h('div', 'kit-stars'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', Kit.t('kit.stars', { n }));
    for (let i = 0; i < 3; i++) { const e = h('span', i < n ? 'on' : ''); e.style.setProperty('--i', i); e.innerHTML = U.icon('star'); s.appendChild(e); }
    return s;
  };
  // o: {title, subtitle, score, scoreLabel, unit:'points'|'time', stars 0-3|undefined, best (text), isBest, rows:[[label,value]], extra (node), buttons}
  U.results = o => {
    const body = [];
    if (o.stars !== undefined) body.push(U.stars(o.stars));
    const fmt = v => o.unit === 'time' ? Kit.time(v) : Kit.num(v);
    let out = null;
    if (o.score !== undefined) {
      out = h('output', 'kit-score', fmt(o.unit === 'time' ? o.score : 0));
      body.push(h('div', 'kit-scorebox', [live(h('small'), o.scoreLabel || 'kit.score'), out]));
    }
    if (o.isBest) body.push(live(h('div', 'kit-ribbon'), 'kit.newBest'));
    else if (o.best) body.push(live(h('div', 'kit-best'), () => Kit.t('kit.best') + ': ' + o.best));
    if (o.rows && o.rows.length) body.push(h('dl', 'kit-rows', o.rows.map(([k, v]) => h('div', '', [live(h('dt'), k), h('dd', '', String(v))]))));
    if (o.extra) body.push(o.extra);
    const split = o.layout === 'split';
    if (split) { // headline on the left, details on the right when the screen is short and wide
      const detail = body.filter(n => n === o.extra || n.classList.contains('kit-rows')), head = body.filter(n => !detail.includes(n));
      body.splice(0, body.length, ...[head, detail].filter(l => l.length).map(l => h('div', 'kit-col', l)));
    }
    const s = U.screen({ title: o.title, subtitle: o.subtitle, body, className: 'kit-results' + (split ? ' split' + (body.length > 1 ? '' : ' one') : '') + (o.className ? ' ' + o.className : ''), buttons: o.buttons, onBack: o.onBack }).show();
    if (out && o.unit !== 'time' && !Kit.reducedMotion) {
      const t0 = performance.now(), dur = clamp(o.score / 400, 0.5, 1.4) * 1000; let lastTick = 0;
      const run = () => {
        if (!s.open) return;
        const p = clamp((performance.now() - t0 - 250) / dur); out.textContent = fmt(o.score * Kit.ease.outCubic(p));
        if (p > 0 && p < 1 && performance.now() - lastTick > 60) { Kit.audio.play('tick'); lastTick = performance.now(); }
        if (p < 1) requestAnimationFrame(run);
      };
      run();
    } else if (out) out.textContent = fmt(o.score);
    for (let i = 0; i < (o.stars || 0); i++) setTimeout(() => { if (s.open) Kit.audio.play('star', { pitch: 1 + i * 0.12 }); }, 420 + i * 260);
    return s;
  };
  // o: {save, highlight (index), unit}
  U.leaderboard = o => {
    const list = o.save.scores.list();
    if (!list.length) return live(h('p', 'kit-text center'), 'kit.noScores');
    const ol = h('ol', 'kit-board');
    list.forEach((r, i) => {
      const li = h('li', i === o.highlight ? 'me' : '', [h('b', '', String(i + 1)), h('span', '', r.name), h('em', '', o.unit === 'time' ? Kit.time(r.score) : Kit.num(r.score))]);
      ol.appendChild(li);
    });
    return ol;
  };
  U.showLeaderboard = o => { const s = U.screen({ title: o.title || 'kit.leaderboard', body: U.leaderboard(o), onBack: () => s.close(), buttons: [{ label: 'kit.back', kind: 'primary', onClick: () => s.close() }] }).show(); return s; };
  // Asks for a name when the score makes the top 10. Resolves to the rank index, or -1.
  U.submitScore = (save, score, extra) => {
    if (!save.scores.qualifies(score)) return Promise.resolve(-1);
    return new Promise(res => {
      const input = h('input', 'kit-input');
      input.type = 'text'; input.maxLength = 14; input.value = settings.data.name; input.autocomplete = 'off'; input.spellcheck = false; input.setAttribute('enterkeyhint', 'done');
      input.setAttribute('aria-label', Kit.t('kit.yourName')); input.placeholder = Kit.t('kit.yourName');
      const done = () => { if (!s.open) return; const name = input.value.trim() || '???'; settings.set('name', input.value.trim()); s.close(); res(save.scores.add(Object.assign({}, extra, { name, score }))); };
      input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); done(); } });
      const s = U.screen({ title: 'kit.enterName', body: [input], onBack: done, buttons: [{ label: 'kit.save', kind: 'primary', icon: 'check', onClick: done }] }).show();
      if (!Kit.isTouch) input.focus();
    });
  };
  // Grid picker. o: {title, subtitle, items:[{id,label,desc,thumb,locked}], value, onPick(id), onChange(id), onBack, confirm (label)}
  U.select = o => {
    let value = o.value !== undefined ? o.value : (o.items.find(i => !i.locked) || {}).id;
    const count = o.items.length, grid = h('div', 'kit-grid');
    grid.style.setProperty('--cols', count <= 6 ? count : Math.ceil(count / 2)); grid.style.setProperty('--cols-s', count <= 2 ? count : count === 4 ? 2 : 3);
    const desc = h('p', 'kit-text center kit-desc'); desc.setAttribute('aria-live', 'polite');
    const cells = o.items.map(it => {
      const b = h('button', 'kit-cell' + (it.locked ? ' locked' : '')), th = h('span', 'kit-thumb');
      b.type = 'button'; b.disabled = !!it.locked;
      if (it.thumb) th.appendChild(typeof it.thumb === 'function' ? it.thumb() : it.thumb);
      if (it.locked) { const l = h('span', 'kit-lockmark'); l.innerHTML = U.icon('lock'); th.appendChild(l); }
      b.append(th, live(h('span', 'kit-cell-label'), it.label));
      // detail is 0 for Enter, Space and pad A: a second press on the chosen cell confirms. Fingers and mice use the button.
      b.addEventListener('click', e => { if (value === it.id && (!o.confirm || e.detail === 0)) { if (o.confirm) Kit.audio.play('click'); return pick(); } set(it.id); Kit.audio.play('click'); if (!o.confirm) pick(); });
      grid.appendChild(b); return [b, it];
    });
    const set = id => {
      value = id;
      cells.forEach(([b, it]) => { b.setAttribute('aria-pressed', it.id === id); b.toggleAttribute('data-focus', it.id === id); if (it.id === id) live(desc, it.desc || { en: '', ro: '' }); });
      if (o.onChange) guard('select', o.onChange, id);
    };
    const pick = () => { if (o.keepOpen !== true) s.close(); guard('select', o.onPick, value); };
    const buttons = [];
    if (o.onBack) buttons.push({ label: 'kit.back', icon: 'left', kind: 'ghost', sound: 'back', onClick: () => { s.close(); o.onBack(); } });
    if (o.confirm) buttons.push({ label: o.confirm, icon: 'play', kind: 'primary', onClick: pick });
    const s = U.screen({ title: o.title, subtitle: o.subtitle, wide: true, className: 'kit-select', body: [grid, desc], buttons, onBack: o.onBack && (() => { s.close(); o.onBack(); }) });
    desc.hidden = !o.items.some(i => i.desc);
    set(value);
    return s.show();
  };
  // HUD chip. o: {icon, label, value, side:'left'|'center'|'right'}. Returns {el, set(value), bump(), remove()}
  U.stat = o => {
    getRoot();
    if (!statBox) { statBox = h('div', 'kit-stats', [h('div', 'l'), h('div', 'c'), h('div', 'r')]); root.insertBefore(statBox, root.firstChild); }
    const el = h('div', 'kit-stat'), val = h('b');
    if (o.icon) { const i = h('span', 'kit-btn-icon'); i.innerHTML = U.icon(o.icon); el.appendChild(i); }
    if (o.label) el.appendChild(live(h('small'), o.label));
    el.appendChild(val); statBox.children[{ left: 0, center: 1, right: 2 }[o.side || 'left']].appendChild(el);
    let last = null;
    const S = {
      el,
      set(v) { v = String(v); if (v !== last) { last = v; val.textContent = v; } return S; },
      bump() { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); return S; },
      remove() { el.remove(); },
    };
    return S.set(o.value === undefined ? '' : o.value);
  };
  U.clearStats = () => { if (statBox) { statBox.remove(); statBox = null; } };

  // ---- spatial focus navigation, shared by keyboard and gamepads
  U.focusables = scope => Array.from(scope.querySelectorAll('button,a[href],input,[tabindex="0"]')).filter(e => !e.disabled && !e.closest('[hidden],[inert]') && e.getClientRects().length);
  const keynav = on => doc.documentElement.classList.toggle('kit-keynav', on);
  U.navScope = null; // pages without screens (the arcade menu) set this to an element
  const scope = () => U.top ? U.top.el : U.navScope;
  U.move = dir => {
    const sc = scope(); if (!sc) return false;
    keynav(true);
    const list = U.focusables(sc), cur = list.includes(doc.activeElement) ? doc.activeElement : null;
    if (!list.length) return false;
    let best = null;
    if (!cur) best = sc.querySelector('[data-focus]') || list[0];
    else {
      const r = cur.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let bd = 1e9;
      const vert = dir === 'up' || dir === 'down', sgn = dir === 'up' || dir === 'left' ? -1 : 1;
      for (const e of list) {
        if (e === cur) continue;
        const q = e.getBoundingClientRect(), dx = q.left + q.width / 2 - cx, dy = q.top + q.height / 2 - cy;
        const main = (vert ? dy : dx) * sgn; if (main < 6) continue;
        const gap = vert ? Math.max(0, q.left - r.right, r.left - q.right) : Math.max(0, q.top - r.bottom, r.top - q.bottom);
        if (!vert && gap > 0) continue;
        const d = main + gap * 2 + Math.abs(vert ? dx : dy) * 0.3; if (d < bd) { bd = d; best = e; }
      }
      if (!best && vert) best = sgn > 0 ? list[0] : list[list.length - 1];
    }
    if (!best) return false;
    best.focus({ preventScroll: true }); best.scrollIntoView({ block: 'nearest', behavior: Kit.reducedMotion ? 'auto' : 'smooth' });
    Kit.audio.play('hover');
    return true;
  };
  global.addEventListener('pointerdown', () => keynav(false), true);
  global.addEventListener('keydown', e => {
    if (e.key === 'Tab') {
      keynav(true);
      if (!U.top) return;
      const l = U.focusables(U.top.el); if (!l.length) return e.preventDefault();
      const i = l.indexOf(doc.activeElement);
      if (i < 0 || e.shiftKey && i === 0 || !e.shiftKey && i === l.length - 1) { e.preventDefault(); l[e.shiftKey ? l.length - 1 : 0].focus(); }
      return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const dir = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[e.key];
    if (dir && scope() && !(typing(e) && (dir === 'left' || dir === 'right'))) { e.preventDefault(); U.move(dir); }
    else if ((e.key === 'Enter' || e.key === ' ') && U.top && !typing(e)) { keynav(true); if (e.repeat) e.preventDefault(); }
    else if (e.key === 'Escape' && U.top && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); U.top.back(); }
  });
  // Pads have no events: poll only while one is connected.
  let padTimer = 0, prev = {}, repeatAt = 0;
  const padTick = () => {
    const pads = Kit.pads();
    if (!pads.length) { clearInterval(padTimer); padTimer = 0; prev = {}; return; }
    const now = {}, b = (g, i) => !!(g.buttons[i] && g.buttons[i].pressed);
    for (const g of pads) {
      now.up = now.up || b(g, 12) || g.axes[1] < -0.6; now.down = now.down || b(g, 13) || g.axes[1] > 0.6; now.left = now.left || b(g, 14) || g.axes[0] < -0.6; now.right = now.right || b(g, 15) || g.axes[0] > 0.6;
      now.ok = now.ok || b(g, 0); now.back = now.back || b(g, 1); now.start = now.start || b(g, 9);
    }
    if (pads.some(g => g.buttons.some(q => q.pressed) || g.axes.slice(0, 4).some(a => Math.abs(a) > 0.5))) setDevice('pad');
    const hit = k => now[k] && !prev[k], t = performance.now();
    if (hit('start')) Kit.emit('padstart');
    if (scope() && !doc.hidden) {
      for (const d of ['up', 'down', 'left', 'right']) if (hit(d) || now[d] && t > repeatAt) { repeatAt = t + (hit(d) ? 380 : 130); U.move(d); break; }
      if (hit('ok')) { Kit.audio.unlock(); keynav(true); const f = doc.activeElement; if (f && scope().contains(f)) f.click(); else U.move('down'); }
      if (hit('back') && U.top) U.top.back();
    }
    prev = now;
  };
  const padStart = () => { if (!padTimer) padTimer = setInterval(() => guard('pad', padTick), 16); };
  global.addEventListener('gamepadconnected', padStart);
  if (Kit.pads().length) padStart();
  return U;
})();

// ---------------------------------------------------------------- game shell
Kit.goto = href => {
  if (Kit.reducedMotion) { global.location.href = href; return; }
  doc.documentElement.classList.add('kit-leave');
  setTimeout(() => { global.location.href = href; }, 180);
};
global.addEventListener('pageshow', () => doc.documentElement.classList.remove('kit-leave'));

Kit.shell = o => {
  Kit.lockPage();
  const G = { id: o.id, menuOpen: false, enabled: true };
  const setTitle = () => { doc.title = Kit.L(o.title); };
  setTitle(); const offTitle = Kit.on('lang', setTitle);
  const btn = ui.button({ icon: 'pause', aria: 'kit.pause', onClick: () => G.pause() });
  btn.className = 'kit-pausebtn'; btn.tabIndex = -1;
  doc.body.appendChild(btn);

  const body = () => {
    const box = h('div', 'kit-settings', [
      ui.toggle({ label: 'kit.sound', icon: 'sound', iconOff: 'soundOff', get: () => Kit.audio.sfxOn, set: Kit.audio.toggleSfx }),
      ui.toggle({ label: 'kit.music', icon: 'music', iconOff: 'musicOff', get: () => Kit.audio.musicOn, set: Kit.audio.toggleMusic }),
      h('div', 'kit-langrow', [live(h('span'), 'kit.language'), ui.languagePicker()]),
    ]);
    items().forEach(i => { if (i.nodeType) box.insertBefore(i, box.lastChild); else if (i.get) box.insertBefore(ui.toggle(i), box.lastChild); });
    return box;
  };
  // menuItems: nodes and toggles join the settings, buttons go above "Back to arcade"
  const items = () => (typeof o.menuItems === 'function' ? guard('menuItems', o.menuItems) || [] : o.menuItems || []).filter(Boolean);
  const itemButtons = () => items().filter(i => !i.nodeType && !i.get).map(i => Object.assign({}, i, { onClick: e => { if (!i.keepOpen) G.resume(); if (i.onClick) i.onClick(e); } }));
  let menu = null;
  G.pause = () => {
    if (G.menuOpen || ui.active || !G.enabled) return false;
    G.menuOpen = true;
    Kit.pause('menu'); Kit.audio.duck(true);
    menu = ui.screen({
      title: 'kit.paused', subtitle: o.title, body: body(), className: 'kit-pausemenu', onBack: G.resume,
      buttons: [
        { label: 'kit.resume', icon: 'play', kind: 'primary', onClick: G.resume },
        o.onRestart && { label: 'kit.restart', icon: 'restart', onClick: () => { G.resume(); o.onRestart(); } },
        o.help && { label: 'kit.help', icon: 'help', onClick: G.showHelp },
        ...itemButtons(),
        { label: 'kit.quit', icon: 'home', onClick: G.quit },
      ].filter(Boolean),
    }).show();
    if (o.onPause) guard('onPause', o.onPause);
    return true;
  };
  G.resume = () => {
    if (!G.menuOpen) return;
    G.menuOpen = false; menu.close(); Kit.audio.duck(false); Kit.resume('menu');
    if (o.onResume) guard('onResume', o.onResume);
  };
  // help: {en,ro} string (blank line = new paragraph), or an array of {icon, text:{en,ro}}
  G.showHelp = () => {
    const items = Array.isArray(o.help) ? h('ul', 'kit-help', o.help.map(i => { const li = h('li'), ic = h('span', 'kit-btn-icon'); ic.innerHTML = ui.icon(i.icon || 'star'); li.append(ic, live(h('span'), i.text)); return li; })) : live(h('p', 'kit-text pre'), o.help);
    const s = ui.screen({ title: 'kit.help', body: items, onBack: () => s.close(), pause: 'help', buttons: [{ label: 'kit.ok', icon: 'check', kind: 'primary', onClick: () => s.close() }] }).show();
    return s;
  };
  G.quit = () => { if (o.onQuit && guard('onQuit', o.onQuit) === false) return; Kit.audio.stopMusic(0.15); Kit.goto(Kit.menuHref); };
  G.setEnabled = on => { G.enabled = on; btn.hidden = !on; };
  G.destroy = () => { offTitle(); offs.forEach(f => f()); global.removeEventListener('keydown', onKey); btn.remove(); if (menu) menu.close(); };
  const onKey = e => {
    if (e.repeat || typing(e) || e.metaKey || e.ctrlKey) return;
    if (e.code === 'KeyP' && G.menuOpen && ui.top === menu) { e.preventDefault(); G.resume(); }
    else if ((e.code === 'Escape' || e.code === 'KeyP') && !ui.active) { e.preventDefault(); G.pause(); }
  };
  global.addEventListener('keydown', onKey);
  const offs = [Kit.on('padstart', () => { if (G.menuOpen && ui.top === menu) G.resume(); else G.pause(); }), Kit.on('away', () => G.pause())];
  G.button = btn;
  return G;
};

// ---------------------------------------------------------------- 3D maths (right-handed, Y up, metres, column-major)
const v3 = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  scale: (a, s) => [a[0] * s, a[1] * s, a[2] * s], mad: (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: a => Math.hypot(a[0], a[1], a[2]), dist: (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]),
  norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  lerp: (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)],
};
const quat = {
  identity: () => [0, 0, 0, 1],
  axis: (ax, ang) => { const s = Math.sin(ang / 2), n = v3.norm(ax); return [n[0] * s, n[1] * s, n[2] * s, Math.cos(ang / 2)]; },
  mul: (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]],
  norm: q => { const l = Math.hypot(...q) || 1; return q.map(v => v / l); },
  // same order as node.rotation: yaw (Y), then pitch (X), then roll (Z)
  euler: (x, y, z) => quat.mul(quat.mul(quat.axis([0, 1, 0], y), quat.axis([1, 0, 0], x)), quat.axis([0, 0, 1], z)),
  slerp: (a, b, t) => {
    let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = 1;
    if (d < 0) { d = -d; s = -1; }
    if (d > 0.9995) return quat.norm(a.map((v, i) => lerp(v, b[i] * s, t)));
    const o = Math.acos(d), so = Math.sin(o), p = Math.sin((1 - t) * o) / so, q = Math.sin(t * o) / so * s;
    return a.map((v, i) => v * p + b[i] * q);
  },
  rotate: (q, v) => { const u = [q[0], q[1], q[2]], t = v3.scale(v3.cross(u, v), 2); return v3.add(v3.add(v, v3.scale(t, q[3])), v3.cross(u, t)); },
};
const m4 = {
  create: () => { const m = new Float32Array(16); m[0] = m[5] = m[10] = m[15] = 1; return m; },
  mul(a, b, o = new Float32Array(16)) {
    for (let c = 0; c < 16; c += 4) {
      const x = b[c], y = b[c + 1], z = b[c + 2], w = b[c + 3];
      o[c] = a[0] * x + a[4] * y + a[8] * z + a[12] * w; o[c + 1] = a[1] * x + a[5] * y + a[9] * z + a[13] * w;
      o[c + 2] = a[2] * x + a[6] * y + a[10] * z + a[14] * w; o[c + 3] = a[3] * x + a[7] * y + a[11] * z + a[15] * w;
    }
    return o;
  },
  perspective(fovY, aspect, near, far) { const f = 1 / Math.tan(fovY / 2), m = new Float32Array(16); m[0] = f / aspect; m[5] = f; m[10] = (far + near) / (near - far); m[11] = -1; m[14] = 2 * far * near / (near - far); return m; },
  ortho(l, r, b, t, n, f) { const m = m4.create(); m[0] = 2 / (r - l); m[5] = 2 / (t - b); m[10] = -2 / (f - n); m[12] = -(r + l) / (r - l); m[13] = -(t + b) / (t - b); m[14] = -(f + n) / (f - n); return m; },
  lookAt(eye, at, up) {
    const z = v3.norm(v3.sub(eye, at)); let x = v3.cross(up, z);
    x = v3.len(x) < 1e-6 ? [1, 0, 0] : v3.norm(x);
    const y = v3.cross(z, x);
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -v3.dot(x, eye), -v3.dot(y, eye), -v3.dot(z, eye), 1]);
  },
  // T * Ry * Rx * Rz * S, or T * Q * S when q is given
  compose(p, r, s, q, o = new Float32Array(16)) {
    let a, b, c, d, e, f, g, h2, i;
    if (q) {
      const [x, y, z, w] = q;
      a = 1 - 2 * (y * y + z * z); b = 2 * (x * y + z * w); c = 2 * (x * z - y * w); d = 2 * (x * y - z * w); e = 1 - 2 * (x * x + z * z); f = 2 * (y * z + x * w); g = 2 * (x * z + y * w); h2 = 2 * (y * z - x * w); i = 1 - 2 * (x * x + y * y);
    } else {
      const cx = Math.cos(r.x), sx = Math.sin(r.x), cy = Math.cos(r.y), sy = Math.sin(r.y), cz = Math.cos(r.z), sz = Math.sin(r.z);
      a = cy * cz + sy * sx * sz; b = cx * sz; c = -sy * cz + cy * sx * sz; d = -cy * sz + sy * sx * cz; e = cx * cz; f = sy * sz + cy * sx * cz; g = sy * cx; h2 = -sx; i = cy * cx;
    }
    o[0] = a * s.x; o[1] = b * s.x; o[2] = c * s.x; o[3] = 0; o[4] = d * s.y; o[5] = e * s.y; o[6] = f * s.y; o[7] = 0; o[8] = g * s.z; o[9] = h2 * s.z; o[10] = i * s.z; o[11] = 0; o[12] = p.x; o[13] = p.y; o[14] = p.z; o[15] = 1;
    return o;
  },
  invert(m) {
    const o = new Float32Array(16), a = m, b00 = a[0] * a[5] - a[1] * a[4], b01 = a[0] * a[6] - a[2] * a[4], b02 = a[0] * a[7] - a[3] * a[4], b03 = a[1] * a[6] - a[2] * a[5], b04 = a[1] * a[7] - a[3] * a[5], b05 = a[2] * a[7] - a[3] * a[6],
      b06 = a[8] * a[13] - a[9] * a[12], b07 = a[8] * a[14] - a[10] * a[12], b08 = a[8] * a[15] - a[11] * a[12], b09 = a[9] * a[14] - a[10] * a[13], b10 = a[9] * a[15] - a[11] * a[13], b11 = a[10] * a[15] - a[11] * a[14];
    let d = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06; if (!d) return m4.create(); d = 1 / d;
    o[0] = (a[5] * b11 - a[6] * b10 + a[7] * b09) * d; o[1] = (a[2] * b10 - a[1] * b11 - a[3] * b09) * d; o[2] = (a[13] * b05 - a[14] * b04 + a[15] * b03) * d; o[3] = (a[10] * b04 - a[9] * b05 - a[11] * b03) * d;
    o[4] = (a[6] * b08 - a[4] * b11 - a[7] * b07) * d; o[5] = (a[0] * b11 - a[2] * b08 + a[3] * b07) * d; o[6] = (a[14] * b02 - a[12] * b05 - a[15] * b01) * d; o[7] = (a[8] * b05 - a[10] * b02 + a[11] * b01) * d;
    o[8] = (a[4] * b10 - a[5] * b08 + a[7] * b06) * d; o[9] = (a[1] * b08 - a[0] * b10 - a[3] * b06) * d; o[10] = (a[12] * b04 - a[13] * b02 + a[15] * b00) * d; o[11] = (a[9] * b02 - a[8] * b04 - a[11] * b00) * d;
    o[12] = (a[5] * b07 - a[4] * b09 - a[6] * b06) * d; o[13] = (a[0] * b09 - a[1] * b07 + a[2] * b06) * d; o[14] = (a[13] * b01 - a[12] * b03 - a[14] * b00) * d; o[15] = (a[8] * b03 - a[9] * b01 + a[10] * b00) * d;
    return o;
  },
  point: (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]],
  dir: (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2], m[1] * p[0] + m[5] * p[1] + m[9] * p[2], m[2] * p[0] + m[6] * p[1] + m[10] * p[2]],
};
class XYZ {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { if (Array.isArray(x)) { this.x = x[0]; this.y = x[1]; this.z = x[2]; } else { this.x = x; this.y = y === undefined ? x : y; this.z = z === undefined ? x : z; } return this; }
  toArray() { return [this.x, this.y, this.z]; }
}
const xyz = v => new XYZ(v[0], v[1], v[2]);

// ---------------------------------------------------------------- mesh builder
// Vertex: position f32x3, normal i8x3 + gloss i8, colour u8x3 + emissive u8, uv f32x2 = 28 bytes
const STRIDE = 28;
let geomId = 0;
function triangulate(p) { // ear clipping, returns CCW triangles
  let area = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) area += p[j][0] * p[i][1] - p[i][0] * p[j][1];
  const idx = p.map((_, i) => i), out = []; if (area < 0) idx.reverse();
  const cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  let fuse = idx.length * idx.length;
  while (idx.length > 3 && fuse-- > 0) {
    let cut = false;
    for (let i = 0; i < idx.length; i++) {
      const ia = idx[(i + idx.length - 1) % idx.length], ib = idx[i], ic = idx[(i + 1) % idx.length], a = p[ia], b = p[ib], c = p[ic];
      if (cr(a, b, c) <= 1e-12) continue;
      if (idx.some(k => k !== ia && k !== ib && k !== ic && cr(a, b, p[k]) >= 0 && cr(b, c, p[k]) >= 0 && cr(c, a, p[k]) >= 0)) continue;
      out.push(ia, ib, ic); idx.splice(i, 1); cut = true; break;
    }
    if (!cut) idx.splice(0, 1);
  }
  if (idx.length === 3) out.push(...idx);
  return out;
}

class Builder {
  constructor() { this.P = []; this.N = []; this.C = []; this.U = []; this.I = []; this.stack = [m4.create()]; this.def = { color: [1, 1, 1], emissive: 0, gloss: 0 }; }
  get vertexCount() { return this.P.length / 3; }
  // sticky defaults for the next shapes
  color(c) { this.def.color = parseColor(c); return this; }
  gloss(g) { this.def.gloss = g; return this; }
  emissive(e) { this.def.emissive = e; return this; }
  push(at = [0, 0, 0], rot = [0, 0, 0], scale = 1) { const s = Array.isArray(scale) ? scale : [scale, scale, scale]; this.stack.push(m4.mul(this.stack[this.stack.length - 1], m4.compose(xyz(at), xyz(rot), xyz(s)))); return this; }
  pop() { if (this.stack.length > 1) this.stack.pop(); return this; }
  // raw surface: pos/norm/uv arrays of triples/pairs, idx triples (CCW = outside)
  add(pos, nor, uv, idx, o = {}) {
    let m = this.stack[this.stack.length - 1];
    if (o.at || o.rot || o.scale) { const s = Array.isArray(o.scale) ? o.scale : [o.scale || 1, o.scale || 1, o.scale || 1]; m = m4.mul(m, m4.compose(xyz(o.at || [0, 0, 0]), xyz(o.rot || [0, 0, 0]), xyz(s))); }
    const s2 = [m[0] ** 2 + m[1] ** 2 + m[2] ** 2, m[4] ** 2 + m[5] ** 2 + m[6] ** 2, m[8] ** 2 + m[9] ** 2 + m[10] ** 2].map(v => v || 1e-9);
    const det = v3.dot(v3.cross([m[0], m[1], m[2]], [m[4], m[5], m[6]]), [m[8], m[9], m[10]]), flip = det < 0;
    const col = o.color ? parseColor(o.color) : this.def.color, col2 = o.color2 ? parseColor(o.color2) : null;
    const em = Math.round(255 * clamp((o.emissive === undefined ? this.def.emissive : o.emissive))), gl = Math.round(127 * clamp(o.gloss === undefined ? this.def.gloss : o.gloss));
    let lo = 1e9, hi = -1e9;
    if (col2) for (let i = 1; i < pos.length; i += 3) { lo = Math.min(lo, pos[i]); hi = Math.max(hi, pos[i]); }
    const put = (i, n) => {
      const p = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], w = m4.point(m, p);
      this.P.push(w[0], w[1], w[2]);
      const q = v3.norm(m4.dir(m, [n[0] / s2[0], n[1] / s2[1], n[2] / s2[2]]));
      this.N.push(q[0] * 127, q[1] * 127, q[2] * 127, gl);
      const c = o.colorAt ? parseColor(o.colorAt(p, n)) : col2 ? mixColor(col, col2, (p[1] - lo) / (hi - lo || 1)) : col;
      this.C.push(c[0] * 255, c[1] * 255, c[2] * 255, em);
      this.U.push(uv ? uv[i * 2] : 0, uv ? uv[i * 2 + 1] : 0);
    };
    const base = this.vertexCount;
    if (o.flat || !nor) {
      for (let t = 0; t < idx.length; t += 3) {
        const [a, b, c] = [0, 1, 2].map(k => { const i = idx[t + k] * 3; return [pos[i], pos[i + 1], pos[i + 2]]; }), cr = v3.cross(v3.sub(b, a), v3.sub(c, a));
        if (v3.len(cr) < 1e-12) continue;
        const n = v3.norm(cr), k = this.vertexCount;
        put(idx[t], n); put(idx[t + 1], n); put(idx[t + 2], n);
        flip ? this.I.push(k, k + 2, k + 1) : this.I.push(k, k + 1, k + 2);
      }
    } else {
      for (let i = 0; i < pos.length / 3; i++) put(i, [nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]]);
      for (let t = 0; t < idx.length; t += 3) flip ? this.I.push(base + idx[t], base + idx[t + 2], base + idx[t + 1]) : this.I.push(base + idx[t], base + idx[t + 1], base + idx[t + 2]);
    }
    return this;
  }
  // grid(u 0..1, v 0..1) -> {p, n}. (dp/du x dp/dv) must point outside
  grid(nu, nv, f, o) {
    const P = [], N = [], U = [], I = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const r = f(i / nu, j / nv); P.push(...r.p); N.push(...(r.n || [0, 1, 0])); U.push(i / nu, j / nv); }
    const w = nu + 1;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * w + i; I.push(a, a + 1, a + w + 1, a, a + w + 1, a + w); }
    return this.add(P, N, U, I, o);
  }
  box(o = {}) {
    const w = (o.w || 1) / 2, q = (o.h || 1) / 2, d = (o.d || 1) / 2, P = [], N = [], U = [], I = [];
    for (const [n, u, v] of [[[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]]]) {
      const b = P.length / 3;
      for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push((n[0] + u[0] * a + v[0] * c) * w, (n[1] + u[1] * a + v[1] * c) * q, (n[2] + u[2] * a + v[2] * c) * d); N.push(...n); U.push((a + 1) / 2, (c + 1) / 2); }
      I.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    return this.add(P, N, U, I, o);
  }
  roundedBox(o = {}) {
    const w = (o.w || 1) / 2, q = (o.h || 1) / 2, d = (o.d || 1) / 2, r = Math.min(o.r === undefined ? 0.1 : o.r, w, q, d), k = o.seg || 3, n = 2 * k + 1;
    const co = (i, half) => { const t = i <= k ? -1 + i / k : (i - k - 1) / k; return { c: i <= k ? -(half - r) : half - r, a: t * Math.PI / 4 }; };
    for (const [N, U, V, hn, hu, hv] of [[[1, 0, 0], [0, 0, -1], [0, 1, 0], w, d, q], [[-1, 0, 0], [0, 0, 1], [0, 1, 0], w, d, q], [[0, 1, 0], [1, 0, 0], [0, 0, -1], q, w, d], [[0, -1, 0], [1, 0, 0], [0, 0, 1], q, w, d], [[0, 0, 1], [1, 0, 0], [0, 1, 0], d, w, q], [[0, 0, -1], [-1, 0, 0], [0, 1, 0], d, w, q]]) {
      this.grid(n, n, (a, b) => {
        const s = co(Math.round(a * n), hu), t = co(Math.round(b * n), hv);
        const e = v3.norm(v3.add(N, v3.add(v3.scale(U, Math.tan(s.a)), v3.scale(V, Math.tan(t.a)))));
        return { p: v3.add(v3.add(v3.scale(N, hn - r), v3.add(v3.scale(U, s.c), v3.scale(V, t.c))), v3.scale(e, r)), n: e };
      }, o);
    }
    return this;
  }
  // r, or rx/ry/rz for an ellipsoid. top/bottom (0..1 of the height) cut a dome
  sphere(o = {}) {
    const r = o.r || 0.5, x = o.rx || r, y = o.ry || r, z = o.rz || r, a0 = (o.bottom || 0) * Math.PI, a1 = (o.top === undefined ? 1 : o.top) * Math.PI;
    return this.grid(o.seg || 20, o.rings || Math.max(6, Math.round((o.seg || 20) * 0.6)), (u, v) => {
      const a = u * TAU, b = lerp(a0, a1, v), s = Math.sin(b), n = [Math.sin(a) * s, -Math.cos(b), Math.cos(a) * s];
      return { p: [n[0] * x, n[1] * y, n[2] * z], n: v3.norm([n[0] / x, n[1] / y, n[2] / z]) };
    }, o);
  }
  // profile: [[radius, y], ...] from bottom to top. Smooth unless flat
  lathe(o) {
    const pr = o.profile, seg = o.seg || 20, k = pr.length - 1;
    const nn = pr.map((_, i) => { const a = pr[Math.max(0, i - 1)], b = pr[Math.min(k, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
    return this.grid(seg, k, (u, v) => { const i = Math.round(v * k), a = u * TAU, s = Math.sin(a), c = Math.cos(a); return { p: [s * pr[i][0], pr[i][1], c * pr[i][0]], n: [s * nn[i][0], nn[i][1], c * nn[i][0]] }; }, o);
  }
  capsule(o = {}) {
    const r = o.r || 0.25, r2 = o.r2 || r, half = Math.max(0, (o.h || 1) / 2), pr = [], k = 6;
    for (let i = 0; i <= k; i++) { const a = -Math.PI / 2 + i / k * Math.PI / 2; pr.push([Math.max(0, Math.cos(a) * r), -half + r + Math.sin(a) * r]); }
    for (let i = 0; i <= k; i++) { const a = i / k * Math.PI / 2; pr.push([Math.max(0, Math.cos(a) * r2), half - r2 + Math.sin(a) * r2]); }
    return this.lathe(Object.assign({}, o, { profile: pr, seg: o.seg || 16 }));
  }
  // r bottom, r2 top (0 = cone), h. Centred
  cylinder(o = {}) {
    const r = o.r === undefined ? 0.5 : o.r, r2 = o.r2 === undefined ? r : o.r2, q = (o.h || 1) / 2, seg = o.seg || 20, l = Math.hypot(2 * q, r - r2), ny = (r - r2) / l, nr = 2 * q / l;
    this.grid(seg, 1, (u, v) => { const a = u * TAU, R = v ? r2 : r; return { p: [Math.sin(a) * R, v ? q : -q, Math.cos(a) * R], n: [Math.sin(a) * nr, ny, Math.cos(a) * nr] }; }, o);
    if (o.open) return this;
    for (const [R, y, s] of [[r, -q, -1], [r2, q, 1]]) {
      if (R <= 0) continue;
      const P = [0, y, 0], N = [0, s, 0], U = [0.5, 0.5], I = [];
      for (let i = 0; i <= seg; i++) { const a = i / seg * TAU; P.push(Math.sin(a) * R, y, Math.cos(a) * R); N.push(0, s, 0); U.push(0.5 + Math.sin(a) / 2, 0.5 + Math.cos(a) / 2); if (i) s > 0 ? I.push(0, i, i + 1) : I.push(0, i + 1, i); }
      this.add(P, N, U, I, o);
    }
    return this;
  }
  cone(o = {}) { return this.cylinder(Object.assign({}, o, { r2: 0 })); }
  // ring lies in the XZ plane. arc in radians
  torus(o = {}) {
    const R = o.r || 0.5, t = o.tube || 0.12, arc = o.arc || TAU;
    return this.grid(o.seg || 28, o.sides || 12, (u, v) => { const a = u * arc, b = v * TAU, n = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)]; return { p: [Math.sin(a) * R + n[0] * t, n[1] * t, Math.cos(a) * R + n[2] * t], n }; }, o);
  }
  // faces +Y, in XZ
  plane(o = {}) { const w = o.w || 1, d = o.d || 1, k = o.seg || 1; return this.grid(k, k, (u, v) => ({ p: [(u - 0.5) * w, 0, (0.5 - v) * d], n: [0, 1, 0] }), o); }
  // polygon in XY extruded along Z, centred, optional bevel
  extrude(o) {
    let pts = o.points; const d = (o.depth || 0.1) / 2, b = Math.min(o.bevel || 0, d), n = pts.length;
    let area = 0; for (let i = 0, j = n - 1; i < n; j = i++) area += pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1];
    if (area < 0) pts = pts.slice().reverse();
    const nor = pts.map((p, i) => { const a = pts[(i + n - 1) % n], c = pts[(i + 1) % n], e = [c[0] - a[0], c[1] - a[1]], l = Math.hypot(...e) || 1; return [e[1] / l, -e[0] / l]; });
    const inner = pts.map((p, i) => [p[0] - nor[i][0] * b, p[1] - nor[i][1] * b]), T = triangulate(inner);
    for (const s of [1, -1]) { const P = [], N = []; inner.forEach(p => { P.push(p[0], p[1], s * d); N.push(0, 0, s); }); this.add(P, N, null, s > 0 ? T : T.map((_, i) => T[i - i % 3 + [0, 2, 1][i % 3]]), o); }
    const rings = b ? [[1, d, 0.7], [0, d - b, 0.5], [0, -d + b, -0.5], [1, -d, -0.7]] : [[0, d, 0], [0, -d, 0]];
    for (let k = 0; k < rings.length - 1; k++) {
      this.grid(n, 1, (u, v) => { const i = Math.round(u * n) % n, r = rings[k + (v ? 0 : 1)], p = r[0] ? inner[i] : pts[i]; return { p: [p[0], p[1], r[1]], n: v3.norm([nor[i][0], nor[i][1], r[2]]) }; }, o);
    }
    return this;
  }
  // round tube through points; radius number or one per point; smooth curve
  tube(o) {
    const src = o.path, cr = src.length > 2 && o.smooth !== false, k = cr ? (src.length - 1) * (o.steps || 5) : src.length - 1, seg = o.seg || 12, rad = i => Array.isArray(o.radius) ? o.radius[i] : o.radius || 0.1;
    const pt = t => { const f = t * (src.length - 1), i = Math.min(src.length - 2, Math.floor(f)), u = f - i; if (!cr) return v3.lerp(src[i], src[i + 1], u); const a = src[Math.max(0, i - 1)], b = src[i], c = src[i + 1], d = src[Math.min(src.length - 1, i + 2)]; return [0, 1, 2].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u ** 3)); };
    const R = t => { const f = t * (src.length - 1), i = Math.min(src.length - 2, Math.floor(f)); return lerp(rad(i), rad(i + 1), f - i); };
    const frames = []; let nrm = null;
    for (let i = 0; i <= k; i++) {
      const p = pt(i / k), dir = v3.norm(v3.sub(pt(Math.min(1, i / k + 0.01)), pt(Math.max(0, i / k - 0.01))));
      if (!nrm) nrm = v3.cross(dir, Math.abs(dir[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]);
      nrm = v3.norm(v3.sub(nrm, v3.scale(dir, v3.dot(nrm, dir))));
      frames.push({ p, dir, a: nrm, b: v3.cross(dir, nrm), r: R(i / k) });
    }
    this.grid(seg, k, (u, v) => { const f = frames[Math.round(v * k)], a = u * TAU, n = v3.add(v3.scale(f.a, Math.cos(a)), v3.scale(f.b, Math.sin(a))); return { p: v3.mad(f.p, n, f.r), n }; }, o);
    if (o.caps !== false) for (const f of [frames[0], frames[k]]) if (f.r > 0.002) this.sphere(Object.assign({}, o, { r: f.r, rx: 0, ry: 0, rz: 0, seg, rings: 6, at: o.at ? v3.add(o.at, f.p) : f.p, rot: undefined, scale: undefined }));
    return this;
  }
  // Follows a Kit.gl.spline. profile: [[lateral, height], ...] left to right when seen along the track
  sweep(sp, o) {
    const pr = o.profile, from = o.from || 0, to = o.to === undefined ? sp.length : o.to, k = Math.max(1, Math.ceil((to - from) / (o.step || 2))), n = pr.length - 1;
    for (let j = 0; j < n; j++) {
      const P = [], N = [], U = [], I = [], cols = [];
      for (let i = 0; i <= k; i++) {
        const s = lerp(from, to, i / k), f = sp.at(s), w = o.relative ? f.width / 2 : 1;
        const a = pr[j], b = pr[j + 1], A = v3.mad(v3.mad(f.pos, f.right, a[0] * w), f.up, a[1]), B = v3.mad(v3.mad(f.pos, f.right, b[0] * w), f.up, b[1]);
        const nn = v3.norm(v3.cross(v3.sub(B, A), f.dir));
        P.push(...A, ...B); N.push(...nn, ...nn); U.push(j / n, s / (o.uvLength || 4), (j + 1) / n, s / (o.uvLength || 4)); cols.push(s);
      }
      for (let i = 0; i < k; i++) { const a = i * 2; I.push(a, a + 1, a + 3, a, a + 3, a + 2); }
      if (o.stripes) { // alternating colours need hard edges
        for (let i = 0; i < k; i++) { const c = o.stripes[Math.floor(lerp(from, to, (i + 0.5) / k) / (o.stripeLength || 2)) % o.stripes.length], q = [i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]; this.add(q.flatMap(z => P.slice(z * 3, z * 3 + 3)), q.flatMap(z => N.slice(z * 3, z * 3 + 3)), q.flatMap(z => U.slice(z * 2, z * 2 + 2)), [0, 1, 2, 0, 2, 3], Object.assign({}, o, { color: c })); }
      } else this.add(P, N, U, I, o);
    }
    return this;
  }
  // flat road surface. o.width overrides the spline width; o.y lifts it
  ribbon(sp, o = {}) { const y = o.y || 0, w = o.width ? o.width / 2 : 1, c = o.offset || 0; return this.sweep(sp, Object.assign({ relative: !o.width }, o, { profile: [[c - w, y], [c, y], [c + w, y]] })); }
  // merge a built geometry
  geometry(g, o = {}) {
    const f = new Float32Array(g.vertices), b = new Int8Array(g.vertices), c = new Uint8Array(g.vertices), P = [], N = [], base = this.vertexCount;
    for (let i = 0; i < g.vertexCount; i++) { const a = i * 7; P.push(f[a], f[a + 1], f[a + 2]); N.push(b[a * 4 + 12] / 127, b[a * 4 + 13] / 127, b[a * 4 + 14] / 127); }
    this.add(P, N, null, Array.from(g.indices), Object.assign({}, o, { flat: false }));
    for (let i = 0; i < g.vertexCount; i++) {
      const a = i * STRIDE, k = base + i; this.N[k * 4 + 3] = b[a + 15];
      const t = o.tint || [1, 1, 1]; if (!o.color) for (let j = 0; j < 3; j++) this.C[k * 4 + j] = c[a + 16 + j] * t[j];
      this.C[k * 4 + 3] = c[a + 19]; this.U[k * 2] = f[i * 7 + 5]; this.U[k * 2 + 1] = f[i * 7 + 6];
    }
    return this;
  }
  build() {
    const n = this.vertexCount, buf = new ArrayBuffer(n * STRIDE), f = new Float32Array(buf), b = new Int8Array(buf), c = new Uint8Array(buf);
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < 3; j++) { const v = this.P[i * 3 + j]; f[i * 7 + j] = v; if (v < lo[j]) lo[j] = v; if (v > hi[j]) hi[j] = v; }
      for (let j = 0; j < 4; j++) { b[i * STRIDE + 12 + j] = Math.round(this.N[i * 4 + j]); c[i * STRIDE + 16 + j] = clamp(Math.round(this.C[i * 4 + j]), 0, 255); }
      f[i * 7 + 5] = this.U[i * 2]; f[i * 7 + 6] = this.U[i * 2 + 1];
    }
    if (!n) { lo.fill(0); hi.fill(0); }
    const center = v3.lerp(lo, hi, 0.5); let r = 0;
    for (let i = 0; i < n; i++) r = Math.max(r, Math.hypot(this.P[i * 3] - center[0], this.P[i * 3 + 1] - center[1], this.P[i * 3 + 2] - center[2]));
    return { id: ++geomId, vertices: buf, indices: n > 65535 ? new Uint32Array(this.I) : new Uint16Array(this.I), vertexCount: n, triangles: this.I.length / 3, min: lo, max: hi, center, radius: r };
  }
}

// ---------------------------------------------------------------- spline
// points: [{x, y=0, z, width, bank (radians, + leans the right side down)}] or [x,y,z]
function makeSpline(points, o = {}) {
  const pts = points.map(p => Array.isArray(p) ? { x: p[0], y: p[1], z: p[2] } : p).map(p => [p.x, p.y || 0, p.z, p.width || o.width || 10, p.bank || 0]);
  const closed = o.closed !== false, n = pts.length, segs = closed ? n : n - 1, SUB = o.sub || 24;
  const get = i => closed ? pts[((i % n) + n) % n] : pts[clamp(i, 0, n - 1)];
  const ev = (i, u) => { const a = get(i - 1), b = get(i), c = get(i + 1), d = get(i + 2); return b.map((_, j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u ** 3)); };
  const S = [], L = [0];
  for (let i = 0; i < segs; i++) for (let k = 0; k < SUB; k++) S.push(ev(i, k / SUB));
  S.push(ev(segs - 1, 1));
  for (let i = 1; i < S.length; i++) L.push(L[i - 1] + v3.dist(S[i], S[i - 1]));
  const length = L[L.length - 1], K = S.length - 1;
  const dirs = S.map((_, i) => { const a = i === 0 ? (closed ? S[K - 1] : S[0]) : S[i - 1], b = i === K ? (closed ? S[1] : S[K]) : S[i + 1]; const A = i === 0 && closed ? v3.sub(S[0], v3.sub(S[K], S[K - 1])) : a; const B = i === K && closed ? v3.add(S[K], v3.sub(S[1], S[0])) : b; return v3.norm(v3.sub(B, A)); });
  const sp = {
    length, closed, points: S,
    wrap: s => closed ? ((s % length) + length) % length : clamp(s, 0, length),
    at(s) {
      if (!(closed && s === length)) s = sp.wrap(s);
      let lo = 0, hi = K;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (L[m] <= s) lo = m; else hi = m; }
      const u = clamp((s - L[lo]) / (L[hi] - L[lo] || 1)), a = S[lo], b = S[hi], dir = v3.norm(v3.lerp(dirs[lo], dirs[hi], u)), bank = lerp(a[4], b[4], u);
      const r0 = v3.norm(v3.cross(dir, [0, 1, 0])), u0 = v3.cross(r0, dir), c = Math.cos(bank), q = Math.sin(bank);
      return { s, pos: v3.lerp(a, b, u), dir, right: v3.mad(v3.scale(r0, c), u0, -q), up: v3.mad(v3.scale(u0, c), r0, q), width: lerp(a[3], b[3], u), bank, heading: Math.atan2(dir[0], dir[2]) };
    },
    // hint = previous s: searches only +-`range` metres, so crossings are safe and it is cheap
    nearest(x, y, z, hint, range = 30) {
      let best = 0, bd = Infinity;
      const test = i => { const a = S[i], b = S[i + 1], ex = b[0] - a[0], ey = b[1] - a[1], ez = b[2] - a[2], u = clamp(((x - a[0]) * ex + (y - a[1]) * ey + (z - a[2]) * ez) / (ex * ex + ey * ey + ez * ez || 1)), d = (a[0] + ex * u - x) ** 2 + (a[1] + ey * u - y) ** 2 + (a[2] + ez * u - z) ** 2; if (d < bd) { bd = d; best = L[i] + (L[i + 1] - L[i]) * u; } };
      if (hint === undefined || hint === null) for (let i = 0; i < K; i++) test(i);
      else { let i0 = 0; const h0 = sp.wrap(hint); let lo = 0, hi = K; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (L[m] <= h0) lo = m; else hi = m; } i0 = lo; for (const step of [1, -1]) { let i = i0, d = 0; while (d < range) { const j = closed ? ((i % K) + K) % K : i; if (j < 0 || j >= K) break; test(j); d += L[j + 1] - L[j]; i += step; if (Math.abs(i - i0) >= K) break; } } }
      const f = sp.at(best), v = [x - f.pos[0], y - f.pos[1], z - f.pos[2]];
      return Object.assign(f, { lateral: v3.dot(v, f.right), height: v3.dot(v, f.up), dist: Math.sqrt(bd) });
    },
    // signed shortest distance along the track from a to b
    delta: (a, b) => { let d = b - a; if (closed) { d = ((d % length) + length) % length; if (d > length / 2) d -= length; } return d; },
  };
  return sp;
}

// ---------------------------------------------------------------- nodes
class Node3D {
  constructor(geometry = null, o = {}) {
    this.geometry = geometry; this.name = o.name || ''; this.children = []; this.parent = null; this.visible = true;
    this.position = new XYZ(); this.rotation = new XYZ(); this.scale = new XYZ(1, 1, 1); this.quaternion = null; this.world = m4.create();
    this.castShadow = true; this.receiveShadow = true; this.outline = false; this.cull = true; this.order = 0;
    this.tint = [1, 1, 1]; this.opacity = 1; this.transparent = false; this.additive = false; this.doubleSided = false; this.unlit = false; this.fog = true;
    this.emissive = 0; this.flash = 0; this.flashColor = [1, 1, 1]; this.texture = null; this.uvOffset = [0, 0]; this.uvScale = [1, 1]; this.water = false; this.sway = 0; this.instances = null; this.particles = null;
    const { at, rot, scale, ...rest } = o;
    if (rest.tint) rest.tint = parseColor(rest.tint);
    Object.assign(this, rest);
    if (at) this.position.set(at); if (rot) this.rotation.set(rot); if (scale !== undefined) this.scale.set(scale);
  }
  add(...n) { for (const c of n) { if (c.parent) c.parent.remove(c); c.parent = this; this.children.push(c); } return n.length === 1 ? n[0] : this; }
  remove(...n) { for (const c of n) { const i = this.children.indexOf(c); if (i >= 0) { this.children.splice(i, 1); c.parent = null; } } return this; }
  removeSelf() { if (this.parent) this.parent.remove(this); return this; }
  find(name) { if (this.name === name) return this; for (const c of this.children) { const r = c.find(name); if (r) return r; } return null; }
  traverse(f) { f(this); this.children.forEach(c => c.traverse(f)); return this; }
  // set a property on this node and everything below, e.g. setAll('flash', 1)
  setAll(k, v) { return this.traverse(n => { n[k] = v; }); }
  updateWorld(parent) { m4.compose(this.position, this.rotation, this.scale, this.quaternion, this.world); if (parent) m4.mul(parent, this.world, this.world); for (const c of this.children) c.updateWorld(this.world); return this; }
  worldPosition() { this._chain(); return [this.world[12], this.world[13], this.world[14]]; }
  _chain() { if (this.parent) this.parent._chain(); m4.compose(this.position, this.rotation, this.scale, this.quaternion, this.world); if (this.parent) m4.mul(this.parent.world, this.world, this.world); }
}

function makeInstances(geometry, count, o = {}) {
  const n = new Node3D(geometry, o), data = new Float32Array(count * 16);
  const T = { count, max: count, data, version: 1, bob: o.bob || 0, bobSpeed: o.bobSpeed || 1.5, center: [0, 0, 0], radius: 0 };
  n.instances = T; n.bob = undefined;
  const p = new XYZ(), r = new XYZ(), s = new XYZ(), tmp = new Float32Array(16); let dirty = true;
  n.setMatrix = (i, m, tint) => { const k = i * 16; for (let c = 0; c < 4; c++) { data[k + c] = m[c * 4]; data[k + 4 + c] = m[c * 4 + 1]; data[k + 8 + c] = m[c * 4 + 2]; } const q = tint ? parseColor(tint) : [1, 1, 1]; data[k + 12] = q[0]; data[k + 13] = q[1]; data[k + 14] = q[2]; T.version++; dirty = true; return n; };
  // t: {x,y,z, rx,ry,rz, scale | sx,sy,sz, tint}
  n.setAt = (i, t) => { const k = t.scale === undefined ? 1 : t.scale; p.set(t.x || 0, t.y || 0, t.z || 0); r.set(t.rx || 0, t.ry || 0, t.rz || 0); s.set(t.sx || k, t.sy || k, t.sz || k); m4.compose(p, r, s, null, tmp); data[i * 16 + 15] = t.phase === undefined ? (i * 0.618) % 1 : t.phase; return n.setMatrix(i, tmp, t.tint); };
  n.setCount = c => { T.count = clamp(c, 0, count); dirty = true; return n; };
  T.bounds = () => {
    if (!dirty) return T; dirty = false;
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; let ms = 0;
    for (let i = 0; i < T.count; i++) { const k = i * 16; for (let j = 0; j < 3; j++) { const v = data[k + 3 + j * 4]; lo[j] = Math.min(lo[j], v); hi[j] = Math.max(hi[j], v); } for (let c = 0; c < 3; c++) ms = Math.max(ms, Math.hypot(data[k + c], data[k + 4 + c], data[k + 8 + c])); }
    if (!T.count) { lo.fill(0); hi.fill(0); }
    T.center = v3.lerp(lo, hi, 0.5); T.radius = v3.dist(lo, hi) / 2 + ms * (v3.len(geometry.center) + geometry.radius) + T.bob; return T;
  };
  for (let i = 0; i < count; i++) n.setAt(i, {});
  if (o.items) o.items.forEach((t, i) => n.setAt(i, t));
  return n;
}

const SHAPES = { soft: 0, disc: 1, star: 2, square: 3, ring: 4, puff: 5 };
function makeParticles(o = {}) {
  const max = o.max || 300, n = new Node3D(null, { castShadow: false, transparent: true, cull: false }), pool = Array.from({ length: max }, () => ({ life: 0 })), data = new Float32Array(max * 10);
  let next = 0;
  n.particles = { data, count: 0, additive: !!o.additive, shape: SHAPES[o.shape || 'soft'], max };
  // o: {pos, vel, life s, size m, sizeEnd, color, colorEnd, alpha, gravity m/s2 (down), drag, spin, rot}
  n.emit = e => {
    const p = pool[next]; next = (next + 1) % max;
    p.x = e.pos[0]; p.y = e.pos[1]; p.z = e.pos[2]; const v = e.vel || [0, 0, 0]; p.vx = v[0]; p.vy = v[1]; p.vz = v[2]; p.life = p.max = e.life || 0.8; p.size = e.size || 0.2; p.end = e.sizeEnd === undefined ? 0 : e.sizeEnd;
    p.c = parseColor(e.color || '#fff'); p.c2 = e.colorEnd ? parseColor(e.colorEnd) : p.c; p.alpha = e.alpha === undefined ? 1 : e.alpha; p.g = e.gravity || 0; p.drag = e.drag || 0; p.spin = e.spin || 0; p.rot = e.rot || 0;
    return p;
  };
  n.burst = (pos, e = {}) => {
    const c = Math.round((e.count || 14) * (Kit.reducedMotion ? 0.5 : 1));
    for (let i = 0; i < c; i++) { const a = Math.random() * TAU, up = Math.random() * 2 - 1, q = Math.sqrt(1 - up * up), sp = (e.speed || 3) * (0.4 + Math.random() * 0.6), b = e.vel || [0, 0, 0]; n.emit(Object.assign({}, e, { pos, vel: [Math.cos(a) * q * sp + b[0], up * sp + b[1], Math.sin(a) * q * sp + b[2]], life: (e.life || 0.8) * (0.6 + Math.random() * 0.4), rot: Math.random() * TAU, color: e.colors ? e.colors[Math.floor(Math.random() * e.colors.length)] : e.color })); }
  };
  n.update = dt => {
    let c = 0;
    for (const p of pool) {
      if (p.life <= 0) continue;
      p.life -= dt; if (p.life <= 0) continue;
      p.vy -= p.g * dt; const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy *= k; p.vz *= k; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.spin * dt;
      const t = p.life / p.max, j = c++ * 10;
      data[j] = p.x; data[j + 1] = p.y; data[j + 2] = p.z; data[j + 3] = lerp(p.end, p.size, t); data[j + 4] = lerp(p.c2[0], p.c[0], t); data[j + 5] = lerp(p.c2[1], p.c[1], t); data[j + 6] = lerp(p.c2[2], p.c[2], t); data[j + 7] = p.alpha * Math.min(1, t * 2.5); data[j + 8] = p.rot; data[j + 9] = t;
    }
    n.particles.count = c;
  };
  n.clear = () => { pool.forEach(p => { p.life = 0; }); n.particles.count = 0; };
  return n;
}

// ---------------------------------------------------------------- shaders
const GLSL = '#version 300 es\nprecision highp float;\nprecision highp int;\n';
const VS_COMMON = `
layout(location=0) in vec3 aPos; layout(location=1) in vec4 aNor; layout(location=2) in vec4 aCol; layout(location=3) in vec2 aUv;
#ifdef INST
layout(location=4) in vec4 aM0; layout(location=5) in vec4 aM1; layout(location=6) in vec4 aM2; layout(location=7) in vec4 aTint;
uniform float uBob;
#endif
uniform mat4 uModel, uVP; uniform float uTime, uSway;
vec3 nrm(mat3 m, vec3 n){ return m*(n/max(vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])),vec3(1e-9))); }
void place(out vec3 wp, out vec3 wn, out vec3 tint){
  vec3 p=aPos, n=aNor.xyz; tint=vec3(1.);
  #ifdef INST
    mat3 im=mat3(aM0.x,aM1.x,aM2.x, aM0.y,aM1.y,aM2.y, aM0.z,aM1.z,aM2.z);
    p=im*p+vec3(aM0.w,aM1.w,aM2.w); n=nrm(im,n); tint=aTint.rgb;
    p.y+=uBob*abs(sin(uTime+aTint.a*6.2831));
  #endif
  vec4 w=uModel*vec4(p,1.);
  if(uSway>0.) w.xz+=uSway*max(aPos.y,0.)*vec2(sin(uTime*.9+w.x*.35+w.z*.2),cos(uTime*.7+w.z*.3))*.12;
  wp=w.xyz; wn=normalize(nrm(mat3(uModel),n));
}`;
const FOG_SKY = `
uniform vec3 uSkyTop, uSkyHor, uSkyGnd, uSunDir, uSunCol, uFogCol; uniform vec2 uFog;
vec3 skyBase(vec3 d){ float h=d.y; vec3 c=h>0.?mix(uSkyHor,uSkyTop,pow(clamp(h*1.25,0.,1.),.55)):mix(uSkyHor,uSkyGnd,clamp(-h*5.,0.,1.));
  float s=max(dot(d,uSunDir),0.); return c+uSunCol*(pow(s,6.)*.10+pow(s,40.)*.22); }
vec3 outc(vec3 c){ c=mix(c,.8+.2*(1.-exp(-(c-.8)*5.)),step(.8,c)); return sqrt(max(c,0.)); }`;
const SH = {
  mainV: VS_COMMON + `
uniform mat4 uShadow; uniform float uNBias; uniform vec4 uUv; out vec3 vP; out vec3 vN; out vec4 vC; out vec2 vU; out vec3 vS; out float vG;
void main(){ vec3 t; place(vP,vN,t); vC=vec4(aCol.rgb*aCol.rgb*t*t,aCol.a); vG=max(aNor.w,0.); vU=aUv*uUv.xy+uUv.zw; vS=(uShadow*vec4(vP+vN*uNBias,1.)).xyz; gl_Position=uVP*vec4(vP,1.); }`,
  mainF: FOG_SKY + `precision highp sampler2DShadow;
in vec3 vP; in vec3 vN; in vec4 vC; in vec2 vU; in vec3 vS; in float vG; out vec4 o;
uniform sampler2D uTex; uniform sampler2DShadow uSh; uniform vec3 uEye, uAmbS, uAmbG, uRim; uniform vec4 uTint, uFlash; uniform vec4 uOpt; uniform float uToon, uShTexel, uShOn, uTime; uniform int uWater;
float shadow(){ if(uShOn<=0.) return 1.; vec3 s=vS*.5+.5; vec2 e=min(s.xy,1.-s.xy); float edge=smoothstep(0.,.06,min(e.x,e.y)); if(edge<=0.||s.z>=1.) return 1.;
  float r=0.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++) r+=texture(uSh,vec3(s.xy+vec2(x,y)*uShTexel*1.1,s.z)); return mix(1.,r/9.,edge*uShOn); }
void main(){
  vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N; vec3 V=uEye-vP; float dist=length(V); V/=dist;
  vec4 tx=texture(uTex,vU); vec3 alb=vC.rgb*uTint.rgb*tx.rgb*tx.rgb; float a=uTint.a*tx.a; float gl=vG;
  if(a<.01) discard;
  vec3 c;
  if(uWater==1){
    vec2 q=vP.xz; vec2 g=vec2(cos(q.x*.55+uTime*1.1+sin(q.y*.35))+.6*cos(q.x*1.3-q.y*.9+uTime*1.7), cos(q.y*.6-uTime*.9+sin(q.x*.3))+.6*cos(q.y*1.5+q.x*.7+uTime*1.4))*.07*exp(-dist*.012);
    N=normalize(vec3(-g.x,1.,-g.y)); float fr=.08+.92*pow(1.-max(dot(N,V),0.),4.); vec3 R=reflect(-V,N); R.y=abs(R.y);
    float s=mix(.6,1.,shadow()); c=mix(alb*(uAmbS+uSunCol*.35)*s, skyBase(R), fr*.85);
    float band=sin(q.x*.8+sin(q.y*.5+uTime*.6)*1.6+uTime*.5)*sin(q.y*.9+sin(q.x*.45-uTime*.5)*1.6); c+=smoothstep(.86,.97,band)*.16*exp(-dist*.03);
    c+=uSunCol*pow(max(dot(R,uSunDir),0.),220.)*2.2*s;
  } else if(uOpt.x>0.){ c=alb; }
  else {
    float nl=dot(N,uSunDir), cel=smoothstep(-.02,.16,nl)*.62+smoothstep(.45,.62,nl)*.38, d=mix(max(nl,0.),cel,uToon), s=shadow();
    vec3 amb=mix(uAmbG,uAmbS,N.y*.5+.5);
    float rim=pow(1.-max(dot(N,V),0.),3.2)*(.35+.65*max(N.y*.6+.4,0.))*(.5+.5*s);
    vec3 H=normalize(V+uSunDir); float sp=pow(max(dot(N,H),0.),mix(12.,90.,gl))*gl*step(0.,nl);
    c=alb*(amb+uSunCol*d*s)+uRim*rim*(.35+alb)+uSunCol*sp*s*.9; c+=skyBase(reflect(-V,N))*gl*.12;
    c=mix(c,alb*1.35,vC.a); c+=alb*uOpt.y;
  }
  c=mix(c,uFlash.rgb,uFlash.a);
  if(uOpt.z>0.){ float f=smoothstep(uFog.x,uFog.y,dist); c=mix(c,uFogCol+uSunCol*pow(max(dot(-V,uSunDir),0.),8.)*.16,f*f*(uOpt.w>0.?0.:1.)); if(uOpt.w>0.) a*=1.-f; }
  o=vec4(outc(c),a);
}`,
  depthV: VS_COMMON + 'void main(){ vec3 p,n,t; place(p,n,t); gl_Position=uVP*vec4(p,1.); }',
  depthF: 'void main(){}',
  outV: VS_COMMON + 'uniform vec2 uPx; void main(){ vec3 p,n,t; place(p,n,t); vec4 c=uVP*vec4(p,1.); vec2 d=(uVP*vec4(n,0.)).xy; c.xy+=normalize(d+1e-5)*uPx*c.w*min(1.,14./max(c.w,1.)); gl_Position=c; }',
  outF: 'uniform vec4 uLine; out vec4 o; void main(){ o=uLine; }',
  skyV: 'uniform mat4 uInv; out vec3 vD; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); vec4 a=uInv*vec4(p,1.,1.), b=uInv*vec4(p,-1.,1.); vD=a.xyz/a.w-b.xyz/b.w; gl_Position=vec4(p,1.,1.); }',
  skyF: FOG_SKY + `in vec3 vD; out vec4 o; uniform vec4 uSkyOpt; uniform float uTime; uniform vec3 uCloud;
float hs(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y); }
void main(){ vec3 d=normalize(vD); vec3 c=skyBase(d); float s=dot(d,uSunDir), r=uSkyOpt.x;
  if(uSkyOpt.z>0.&&d.y>0.){ vec2 g=vec2(atan(d.x,d.z)*40.,d.y*50.), i=floor(g); float k=hs(i); vec2 f=fract(g)-.5-(vec2(hs(i+7.),hs(i+3.))-.5)*.6; c+=step(.86,k)*smoothstep(.09,.0,length(f))*uSkyOpt.z*smoothstep(.05,.4,d.y)*(.6+.4*sin(uTime*2.+k*90.)); }
  c=mix(c,uSunCol*1.15+.12,smoothstep(cos(r),cos(r*.93),s)*uSkyOpt.w);
  if(uSkyOpt.y>0.&&d.y>.005){ vec2 p=d.xz/(d.y+.16)*vec2(1.15,1.7)+vec2(uTime*.008,3.); float n=ns(p)*.6+ns(p*2.3)*.28+ns(p*5.1)*.12; float band=smoothstep(.02,.1,d.y)*(1.-smoothstep(.3,.62,d.y)); float m=smoothstep(.54,.60,n)*band*uSkyOpt.y; float lit=smoothstep(.58,.74,n); c=mix(c,mix(uCloud,uCloud*.72+uSkyHor*.28,lit)+uSunCol*pow(max(s,0.),5.)*.22,m*.85); }
  o=vec4(outc(c),1.); }`,
  partV: `layout(location=0) in vec4 aP; layout(location=1) in vec4 aC; layout(location=2) in vec2 aR; uniform mat4 uVP; uniform vec3 uR, uU; out vec2 vQ; out vec4 vC;
void main(){ vec2 q=vec2(gl_VertexID==1||gl_VertexID>=4?1.:-1., gl_VertexID==2||gl_VertexID>=3&&gl_VertexID!=4?1.:-1.); if(gl_VertexID==3) q=vec2(-1.,1.); vQ=q; float c=cos(aR.x), s=sin(aR.x); vec2 k=vec2(q.x*c-q.y*s,q.x*s+q.y*c); vC=aC; gl_Position=uVP*vec4(aP.xyz+(uR*k.x+uU*k.y)*aP.w,1.); }`,
  partF: `in vec2 vQ; in vec4 vC; out vec4 o; uniform int uShape;
void main(){ float r=length(vQ), a; if(uShape==0) a=pow(max(1.-r,0.),1.6); else if(uShape==1) a=smoothstep(1.,.9,r); else if(uShape==2){ float t=atan(vQ.x,vQ.y), k=.5+.5*cos(t*5.); a=smoothstep(.02,-.04,r-mix(.42,.98,pow(k,1.6))); } else if(uShape==3) a=step(abs(vQ.y),.6); else if(uShape==4) a=smoothstep(.16,.06,abs(r-.82)); else { float t=atan(vQ.x,vQ.y); a=smoothstep(1.,.78,r+.07*sin(t*5.)); }
  o=vec4(vC.rgb,vC.a*a); if(o.a<.004) discard; }`,
};

// ---------------------------------------------------------------- environments
const ENVS = {
  dusk: { skyTop: '#23506e', skyHorizon: '#ff9d6b', skyGround: '#7a4a4a', sunDir: [-0.45, 0.42, -0.79], sunColor: '#ffc987', sunIntensity: 1.55, ambientSky: '#8fa9c4', ambientGround: '#a8705c', ambient: 0.85, fogColor: '#f0956c', fogStart: 60, fogEnd: 260, clouds: 0.8, cloudColor: '#ffc3a0', stars: 0.25, sunSize: 0.075, rim: '#ffb98a', rimStrength: 0.6 },
  day: { skyTop: '#2f8fd0', skyHorizon: '#c9efff', skyGround: '#8fc7c0', sunDir: [0.4, 0.75, 0.45], sunColor: '#fff0cf', sunIntensity: 1.6, ambientSky: '#bfdcf2', ambientGround: '#a99b7c', ambient: 0.8, fogColor: '#c3e9f5', fogStart: 80, fogEnd: 320, clouds: 0.9, cloudColor: '#ffffff', stars: 0, sunSize: 0.05, rim: '#e8fbff', rimStrength: 0.4 },
  night: { skyTop: '#0b1b33', skyHorizon: '#2d5d78', skyGround: '#122536', sunDir: [0.35, 0.6, -0.5], sunColor: '#b9d8ff', sunIntensity: 0.95, ambientSky: '#5c86b0', ambientGround: '#3d4a5c', ambient: 0.8, fogColor: '#28506b', fogStart: 50, fogEnd: 220, clouds: 0.35, cloudColor: '#4a7892', stars: 1, sunSize: 0.045, rim: '#9fd8ff', rimStrength: 0.7 },
  lava: { skyTop: '#2a1420', skyHorizon: '#ff6a3a', skyGround: '#3a1414', sunDir: [0.3, 0.5, 0.6], sunColor: '#ffb27a', sunIntensity: 1.4, ambientSky: '#a06a6a', ambientGround: '#b0503a', ambient: 0.8, fogColor: '#b8482e', fogStart: 45, fogEnd: 200, clouds: 0.7, cloudColor: '#5a2a2e', stars: 0, sunSize: 0.06, rim: '#ff9a5a', rimStrength: 0.8 },
};
const ENV_BASE = { toon: 0.75, shadow: 0.72, shadowRadius: 22, outlineColor: '#2a1a22', outlineWidth: 2.2 };
const makeEnv = (name = 'dusk', over) => Object.assign({}, ENV_BASE, ENVS[name], over);

const lin = c => { const p = parseColor(c); return [p[0] * p[0], p[1] * p[1], p[2] * p[2]]; };

function makeTexture(src, o = {}) {
  let c = src;
  if (typeof src === 'number') { c = doc.createElement('canvas'); c.width = src; c.height = o.height || src; o.draw(c.getContext('2d'), c.width, c.height); }
  return { source: c, repeat: o.repeat !== false, smooth: o.smooth !== false, version: 1, redraw(f) { f(c.getContext('2d'), c.width, c.height); this.version++; return this; } };
}

// ---------------------------------------------------------------- renderer
const glSupported = () => { try { const c = doc.createElement('canvas'), g = c.getContext('webgl2'); if (!g) return false; const l = g.getExtension('WEBGL_lose_context'); if (l) l.loseContext(); return true; } catch (e) { return false; } };

function createRenderer(o = {}) {
  const el = o.el || doc.createElement('canvas'), full = !o.width;
  const gl = el.getContext('webgl2', { antialias: o.antialias !== false, alpha: !!o.alpha, premultipliedAlpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!o.preserve });
  if (!gl) {
    if (o.silent) return null;
    ui.screen({ title: 'kit.noGl', body: [live(h('p', 'kit-text center'), 'kit.noGlBody')], buttons: [{ label: 'kit.quit', icon: 'home', kind: 'primary', onClick: () => Kit.goto(Kit.menuHref) }] }).show();
    return null;
  }
  if (full && !el.isConnected) { el.className = 'kit-canvas'; (o.parent || doc.body).insertBefore(el, (o.parent || doc.body).firstChild); }

  let progs = {}, geo = new Map(), inst = new Map(), tex = new Map(), white, shadowTex, shadowFbo, partVao, partBuf, emptyVao, lost = false, epoch = 0;
  const mobile = Kit.isTouch, SHADOW = o.shadowSize || (mobile ? 1024 : 2048);
  const R = {
    el, gl, w: 1, h: 1, scale: 1, minScale: o.minScale || 0.5, maxScale: 1, adaptive: o.adaptive !== false && full, shadows: o.shadows !== false, lost: false, hud: null, time: 0,
    stats: { draws: 0, tris: 0, culled: 0, frameMs: 16.7, cpuMs: 0 },
  };

  function program(vs, fs, defs = '') {
    const mk = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, GLSL + defs + src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error('shader: ' + gl.getShaderInfoLog(s)); return s; };
    const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('link: ' + gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a] = gl.getUniformLocation(p, a); }
    return { p, u };
  }
  function init() {
    epoch++; geo = new Map(); inst = new Map(); tex = new Map();
    const I = '#define INST\n';
    progs = { main: program(SH.mainV, SH.mainF), mainI: program(SH.mainV, SH.mainF, I), depth: program(SH.depthV, SH.depthF), depthI: program(SH.depthV, SH.depthF, I), out: program(SH.outV, SH.outF), outI: program(SH.outV, SH.outF, I), sky: program(SH.skyV, SH.skyF), part: program(SH.partV, SH.partF) };
    white = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, white); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
    shadowTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, shadowTex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHADOW, SHADOW);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    shadowFbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadowTex, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    emptyVao = gl.createVertexArray(); partVao = gl.createVertexArray(); partBuf = gl.createBuffer();
    gl.bindVertexArray(partVao); gl.bindBuffer(gl.ARRAY_BUFFER, partBuf);
    for (const [l, n, off] of [[0, 4, 0], [1, 4, 16], [2, 2, 32]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 40, off); gl.vertexAttribDivisor(l, 1); }
    gl.bindVertexArray(null); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.depthFunc(gl.LEQUAL);
  }
  const attribs = g => {
    gl.bindBuffer(gl.ARRAY_BUFFER, g.vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.ib);
    for (const [l, n, t, norm, off] of [[0, 3, gl.FLOAT, false, 0], [1, 4, gl.BYTE, true, 12], [2, 4, gl.UNSIGNED_BYTE, true, 16], [3, 2, gl.FLOAT, false, 20]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, t, norm, STRIDE, off); }
  };
  function getGeo(G) {
    let g = geo.get(G); if (g) return g;
    g = { vb: gl.createBuffer(), ib: gl.createBuffer(), vao: gl.createVertexArray(), type: G.indices instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, n: G.indices.length };
    gl.bindVertexArray(g.vao); gl.bindBuffer(gl.ARRAY_BUFFER, g.vb); gl.bufferData(gl.ARRAY_BUFFER, G.vertices, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, G.indices, gl.STATIC_DRAW); attribs(g);
    geo.set(G, g); return g;
  }
  function getInst(node, g) {
    let i = inst.get(node);
    if (!i) {
      i = { vao: gl.createVertexArray(), buf: gl.createBuffer(), v: 0 }; gl.bindVertexArray(i.vao); attribs(g); gl.bindBuffer(gl.ARRAY_BUFFER, i.buf); gl.bufferData(gl.ARRAY_BUFFER, node.instances.data.byteLength, gl.DYNAMIC_DRAW);
      for (let k = 0; k < 4; k++) { gl.enableVertexAttribArray(4 + k); gl.vertexAttribPointer(4 + k, 4, gl.FLOAT, false, 64, k * 16); gl.vertexAttribDivisor(4 + k, 1); }
      inst.set(node, i);
    }
    if (i.v !== node.instances.version) { gl.bindBuffer(gl.ARRAY_BUFFER, i.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, node.instances.data); i.v = node.instances.version; }
    return i;
  }
  function getTex(T) {
    if (!T) return white;
    let t = tex.get(T);
    if (!t) { t = { t: gl.createTexture(), v: 0 }; tex.set(T, t); }
    if (t.v !== T.version) {
      gl.bindTexture(gl.TEXTURE_2D, t.t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, T.source); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D);
      const w = T.repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, T.smooth ? gl.LINEAR : gl.NEAREST);
      t.v = T.version;
    }
    return t.t;
  }
  R.dispose = x => { // geometry, texture or instanced node
    const g = geo.get(x); if (g) { gl.deleteBuffer(g.vb); gl.deleteBuffer(g.ib); gl.deleteVertexArray(g.vao); geo.delete(x); }
    const i = inst.get(x); if (i) { gl.deleteBuffer(i.buf); gl.deleteVertexArray(i.vao); inst.delete(x); }
    const t = tex.get(x); if (t) { gl.deleteTexture(t.t); tex.delete(x); }
  };

  R.fit = R._fit = () => {
    R.w = o.width || Kit.view.w; R.h = o.height || Kit.view.h;
    const d = (o.dpr || Math.min(o.maxDpr || 2, global.devicePixelRatio || 1)) * R.scale, w = Math.max(2, Math.round(R.w * d)), q = Math.max(2, Math.round(R.h * d));
    if (el.width !== w || el.height !== q) { el.width = w; el.height = q; }
    if (full) { el.style.width = R.w + 'px'; el.style.height = R.h + 'px'; }
    R.px = d;
  };
  R.setScale = s => { R.scale = clamp(s, R.minScale, R.maxScale); R._fit(); };

  // lowers resolution when frames are slow; backs off if that does not help (30 fps low-power mode, CPU-bound)
  const ad = { last: 0, sum: 0, n: 0, before: 0, drops: 0, good: 0, hold: 0, target: 16.7 };
  function adapt() {
    const now = performance.now(), dt = now - ad.last; ad.last = now;
    if (dt > 120 || dt <= 0 || Kit.paused) return;
    R.stats.frameMs += (dt - R.stats.frameMs) * 0.06;
    ad.sum += dt; if (++ad.n < 45) return;
    const avg = ad.sum / ad.n; ad.sum = ad.n = 0;
    if (!R.adaptive) return;
    if (ad.hold > 0) { ad.hold--; return; }
    if (avg > ad.target * 1.22 && R.scale > R.minScale) {
      if (ad.drops >= 2 && avg > ad.before * 0.94) { ad.target = avg; ad.drops = 0; ad.hold = 12; R.setScale(R.maxScale); return; }
      if (!ad.drops) ad.before = avg;
      ad.drops++; ad.good = 0; R.setScale(R.scale - 0.125);
    } else {
      if (avg < ad.target * 1.08) { ad.drops = 0; if (++ad.good > 12 && R.scale < R.maxScale) { ad.good = 0; R.setScale(R.scale + 0.125); ad.hold = 1; } }
    }
  }

  const planes = new Float32Array(24);
  const setPlanes = m => { for (let i = 0; i < 6; i++) { const s = i % 2 ? -1 : 1, r = i >> 1, k = i * 4; const a = m[3] + s * m[r], b = m[7] + s * m[4 + r], c = m[11] + s * m[8 + r], d = m[15] + s * m[12 + r], l = Math.hypot(a, b, c) || 1; planes[k] = a / l; planes[k + 1] = b / l; planes[k + 2] = c / l; planes[k + 3] = d / l; } };
  const inside = it => { for (let k = 0; k < 24; k += 4) if (planes[k] * it.x + planes[k + 1] * it.y + planes[k + 2] * it.z + planes[k + 3] < -it.r) return false; return true; };

  let list = [], parts = [];
  function collect(n) {
    if (!n.visible) return;
    if (n.particles) { if (n.particles.count) parts.push(n); }
    else if (n.geometry && n.opacity > 0.003 && (!n.instances || n.instances.count)) {
      const w = n.world, b = n.instances ? n.instances.bounds() : n.geometry, c = b.center;
      const s = Math.sqrt(Math.max(w[0] * w[0] + w[1] * w[1] + w[2] * w[2], w[4] * w[4] + w[5] * w[5] + w[6] * w[6], w[8] * w[8] + w[9] * w[9] + w[10] * w[10]));
      list.push({ n, x: w[0] * c[0] + w[4] * c[1] + w[8] * c[2] + w[12], y: w[1] * c[0] + w[5] * c[1] + w[9] * c[2] + w[13], z: w[2] * c[0] + w[6] * c[1] + w[10] * c[2] + w[14], r: b.radius * s + n.sway, t: n.transparent || n.additive || n.opacity < 1, d: 0 });
    }
    for (const c of n.children) collect(c);
  }
  function drawNode(n, P) {
    const g = getGeo(n.geometry), u = P.u; gl.uniformMatrix4fv(u.uModel, false, n.world); gl.uniform1f(u.uSway, n.sway);
    if (n.instances) { gl.uniform1f(u.uBob, n.instances.bob * (Kit.reducedMotion ? 0.3 : 1)); gl.bindVertexArray(getInst(n, g).vao); gl.drawElementsInstanced(gl.TRIANGLES, g.n, g.type, 0, n.instances.count); R.stats.tris += g.n / 3 * n.instances.count; }
    else { gl.bindVertexArray(g.vao); gl.drawElements(gl.TRIANGLES, g.n, g.type, 0); R.stats.tris += g.n / 3; }
    R.stats.draws++;
  }
  const timeOf = n => n.instances && n.instances.bob ? R.time * n.instances.bobSpeed * Math.PI : R.time;

  // Camera: vertical fov in degrees. minHFov keeps enough width visible on portrait screens
  R.matrices = (cam, aspect) => {
    let f = (cam.fov || 50) * Math.PI / 180;
    if (cam.minHFov) f = Math.max(f, 2 * Math.atan(Math.tan(cam.minHFov * Math.PI / 360) / aspect));
    const proj = m4.perspective(Math.min(f, 2.4), aspect, cam.near || 0.1, cam.far || 600), dir = v3.norm(v3.sub(cam.target, cam.pos));
    let up = cam.up || [0, 1, 0]; if (cam.roll) up = quat.rotate(quat.axis(dir, cam.roll), up);
    const view = m4.lookAt(cam.pos, cam.target, up);
    return { proj, view, vp: m4.mul(proj, view), right: [view[0], view[4], view[8]], up: [view[1], view[5], view[9]], dir };
  };
  // Rectangles in fractions, origin top-left: portrait stacks, landscape sits side by side
  R.split = (n, dir = 'auto') => n < 2 ? [[0, 0, 1, 1]] : (dir === 'h' || dir === 'auto' && R.h > R.w) ? [[0, 0, 1, 0.5], [0, 0.5, 1, 0.5]] : [[0, 0, 0.5, 1], [0.5, 0, 0.5, 1]];

  R.render = (scene, cams, opt = {}) => {
    adapt();
    if (R.lost || gl.isContextLost()) return false;
    const t0 = performance.now(); R.time = opt.time !== undefined ? opt.time : t0 / 1000 % 3600;
    R.stats.draws = R.stats.tris = R.stats.culled = 0;
    cams = Array.isArray(cams) ? cams : [cams];
    const rects = opt.viewports || R.split(cams.length, opt.split);
    scene.updateWorld(null); list = []; parts = []; collect(scene);
    const env = scene.env || makeEnv(), sun = v3.norm(env.sunDir);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.SCISSOR_TEST); gl.depthMask(true); gl.colorMask(true, true, true, true); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    cams.forEach((cam, i) => view(scene, env, sun, cam, rects[i]));
    gl.bindVertexArray(null); gl.disable(gl.SCISSOR_TEST);
    R.stats.cpuMs += (performance.now() - t0 - R.stats.cpuMs) * 0.1;
    return true;
  };

  function view(scene, env, sun, cam, rc) {
    const W = el.width, H = el.height, vx = Math.round(rc[0] * W), vw = Math.max(1, Math.round((rc[0] + rc[2]) * W) - vx), y0 = Math.round(rc[1] * H), vh = Math.max(1, Math.round((rc[1] + rc[3]) * H) - y0), vy = H - y0 - vh;
    const M = R.matrices(cam, vw / vh), rad = cam.shadowRadius || env.shadowRadius, doShadow = R.shadows && env.shadow > 0 && !scene.noShadows;
    let sm = null;
    if (doShadow) {
      const f = cam.shadowFocus || cam.target, up = Math.abs(sun[1]) > 0.95 ? [0, 0, 1] : [0, 1, 0], lv = m4.lookAt(sun, [0, 0, 0], up), q = m4.point(lv, f), tx = 2 * rad / SHADOW;
      q[0] = Math.round(q[0] / tx) * tx; q[1] = Math.round(q[1] / tx) * tx; // snap to texels: no shimmering
      sm = m4.mul(m4.ortho(q[0] - rad, q[0] + rad, q[1] - rad, q[1] + rad, -q[2] - rad * 3, -q[2] + rad * 2), lv);
      gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFbo); gl.disable(gl.SCISSOR_TEST); gl.viewport(0, 0, SHADOW, SHADOW); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3);
      setPlanes(sm);
      for (const inst of [false, true]) {
        const P = inst ? progs.depthI : progs.depth; let on = false;
        for (const it of list) { const n = it.n; if (!!n.instances !== inst || !n.castShadow || it.t && n.opacity < 0.5 || n.additive || n.water || !inside(it)) continue; if (!on) { gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.uVP, false, sm); on = true; } gl.uniform1f(P.u.uTime, timeOf(n)); n.doubleSided ? gl.disable(gl.CULL_FACE) : gl.enable(gl.CULL_FACE); drawNode(n, P); }
      }
      gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    gl.viewport(vx, vy, vw, vh); gl.enable(gl.SCISSOR_TEST); gl.scissor(vx, vy, vw, vh); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.disable(gl.BLEND);
    setPlanes(M.vp);
    const sunC = v3.scale(lin(env.sunColor), env.sunIntensity), sky = P => { gl.uniform3fv(P.u.uSkyTop, lin(env.skyTop)); gl.uniform3fv(P.u.uSkyHor, lin(env.skyHorizon)); gl.uniform3fv(P.u.uSkyGnd, lin(env.skyGround)); gl.uniform3fv(P.u.uSunDir, sun); gl.uniform3fv(P.u.uSunCol, sunC); };
    const setup = P => {
      const u = P.u; gl.useProgram(P.p); sky(P); gl.uniformMatrix4fv(u.uVP, false, M.vp); gl.uniform3fv(u.uFogCol, lin(env.fogColor)); gl.uniform2f(u.uFog, env.fogStart, env.fogEnd); gl.uniform3fv(u.uEye, cam.pos);
      gl.uniform3fv(u.uAmbS, v3.scale(lin(env.ambientSky), env.ambient)); gl.uniform3fv(u.uAmbG, v3.scale(lin(env.ambientGround), env.ambient)); gl.uniform3fv(u.uRim, v3.scale(lin(env.rim), env.rimStrength)); gl.uniform1f(u.uToon, env.toon);
      gl.uniform1i(u.uTex, 0); gl.uniform1i(u.uSh, 1); gl.uniform1f(u.uShTexel, 1 / SHADOW); if (sm) gl.uniformMatrix4fv(u.uShadow, false, sm); gl.uniform1f(u.uNBias, rad * 0.0016);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, shadowTex); gl.activeTexture(gl.TEXTURE0);
    };
    let cur = null;
    const draw = it => {
      const n = it.n, P = n.instances ? progs.mainI : progs.main, u = P.u; if (cur !== P) { setup(P); cur = P; }
      gl.uniform1f(u.uTime, timeOf(n)); gl.uniform4f(u.uTint, n.tint[0] ** 2, n.tint[1] ** 2, n.tint[2] ** 2, n.opacity); const fl = n.flashColor; gl.uniform4f(u.uFlash, fl[0], fl[1], fl[2], n.flash);
      gl.uniform4f(u.uOpt, n.unlit ? 1 : 0, n.emissive, n.fog ? 1 : 0, n.additive ? 1 : 0); gl.uniform4f(u.uUv, n.uvScale[0], n.uvScale[1], n.uvOffset[0], n.uvOffset[1]); gl.uniform1f(u.uShOn, sm && n.receiveShadow ? env.shadow : 0); gl.uniform1i(u.uWater, n.water ? 1 : 0);
      gl.bindTexture(gl.TEXTURE_2D, getTex(n.texture)); n.doubleSided ? gl.disable(gl.CULL_FACE) : gl.enable(gl.CULL_FACE); drawNode(n, P);
    };
    const vis = []; for (const it of list) { if (it.n.cull && !inside(it)) { R.stats.culled++; continue; } it.d = (it.x - cam.pos[0]) * M.dir[0] + (it.y - cam.pos[1]) * M.dir[1] + (it.z - cam.pos[2]) * M.dir[2]; vis.push(it); }
    vis.filter(i => !i.t).sort((a, b) => (a.n.instances ? 1 : 0) - (b.n.instances ? 1 : 0) || a.d - b.d).forEach(draw);
    const lined = vis.filter(i => i.n.outline && !i.t);
    if (lined.length) {
      cur = null; gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); let last = null; const c = parseColor(env.outlineColor);
      for (const it of lined.sort((a, b) => (a.n.instances ? 1 : 0) - (b.n.instances ? 1 : 0))) { const P = it.n.instances ? progs.outI : progs.out; if (last !== P) { gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.uVP, false, M.vp); const k = env.outlineWidth * R.px; gl.uniform2f(P.u.uPx, k / vw, k / vh); gl.uniform4f(P.u.uLine, c[0], c[1], c[2], 1); last = P; } gl.uniform1f(P.u.uTime, timeOf(it.n)); drawNode(it.n, P); }
      gl.cullFace(gl.BACK);
    }
    gl.disable(gl.CULL_FACE);
    if (!scene.noSky) { const P = progs.sky; cur = null; gl.useProgram(P.p); sky(P); gl.uniformMatrix4fv(P.u.uInv, false, m4.invert(M.vp)); gl.uniform1f(P.u.uTime, R.time); gl.uniform4f(P.u.uSkyOpt, env.sunSize, env.clouds, env.stars, env.sunSize > 0 ? 1 : 0); gl.uniform3fv(P.u.uCloud, lin(env.cloudColor)); gl.depthMask(false); gl.bindVertexArray(emptyVao); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.enable(gl.BLEND); gl.depthMask(false);
    vis.filter(i => i.t).sort((a, b) => a.n.order - b.n.order || b.d - a.d).forEach(it => { gl.blendFuncSeparate(gl.SRC_ALPHA, it.n.additive ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); draw(it); });
    if (parts.length) {
      const P = progs.part; gl.useProgram(P.p); gl.disable(gl.CULL_FACE); gl.uniformMatrix4fv(P.u.uVP, false, M.vp); gl.uniform3fv(P.u.uR, M.right); gl.uniform3fv(P.u.uU, M.up); gl.bindVertexArray(partVao); gl.bindBuffer(gl.ARRAY_BUFFER, partBuf);
      for (const n of parts) { const q = n.particles; gl.uniform1i(P.u.uShape, q.shape); gl.blendFuncSeparate(gl.SRC_ALPHA, q.additive ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bufferData(gl.ARRAY_BUFFER, q.data.subarray(0, q.count * 10), gl.DYNAMIC_DRAW); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, q.count); R.stats.draws++; R.stats.tris += q.count * 2; }
    }
    gl.depthMask(true); gl.disable(gl.BLEND);
  }

  // world point -> CSS px. rect: the viewport fractions used for that camera
  R.project = (p, cam, rect = [0, 0, 1, 1]) => {
    const w = rect[2] * R.w, q = rect[3] * R.h, m = R.matrices(cam, w / q).vp, c = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15], n = m4.point(m, p);
    return { x: rect[0] * R.w + (n[0] / c * 0.5 + 0.5) * w, y: rect[1] * R.h + (0.5 - n[1] / c * 0.5) * q, depth: c, visible: c > 0 && Math.abs(n[0]) < c && Math.abs(n[1]) < c };
  };
  // CSS px -> world ray
  R.ray = (x, y, cam, rect = [0, 0, 1, 1]) => {
    const w = rect[2] * R.w, q = rect[3] * R.h, i = m4.invert(R.matrices(cam, w / q).vp), nx = (x - rect[0] * R.w) / w * 2 - 1, ny = 1 - (y - rect[1] * R.h) / q * 2;
    const at = z => { const p = m4.point(i, [nx, ny, z]), k = i[3] * nx + i[7] * ny + i[11] * z + i[15]; return v3.scale(p, 1 / k); };
    return { origin: cam.pos.slice(), dir: v3.norm(v3.sub(at(0.9), cam.pos)) };
  };
  R.readPixel = (x, y) => { const b = new Uint8Array(4); gl.readPixels(Math.round(x * R.px), el.height - 1 - Math.round(y * R.px), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); return Array.from(b); };
  R.destroy = () => { canvases.delete(R); if (R.hud) R.hud.destroy(); const l = gl.getExtension('WEBGL_lose_context'); R.lost = true; if (l) l.loseContext(); if (full) el.remove(); };

  el.addEventListener('webglcontextlost', e => { e.preventDefault(); R.lost = true; Kit.emit('gllost', R); });
  el.addEventListener('webglcontextrestored', () => { guard('gl restore', () => { init(); R.lost = false; R._fit(); Kit.emit('glrestored', R); }); });
  measure(); R._fit(); init();
  if (full) canvases.add(R);
  if (o.hud) { R.hud = Kit.canvas2d({ className: 'kit-canvas kit-hud' }); }
  return R;
}

Kit.gl = {
  vec3: v3, quat, mat4: m4, Node: Node3D, supported: glSupported, create: createRenderer, texture: makeTexture, spline: makeSpline, particles: makeParticles, instances: makeInstances, env: makeEnv, envs: Object.keys(ENVS),
  builder: () => new Builder(),
  mesh: (f, o) => { const b = new Builder(); f(b); return new Node3D(b.build(), o); },
  geometry: f => { const b = new Builder(); f(b); return b.build(); },
  node: (g, o) => g && g.vertices ? new Node3D(g, o) : new Node3D(null, g || o),
  scene: (env, over) => { const s = new Node3D(null, { name: 'scene' }); s.env = typeof env === 'object' ? makeEnv('dusk', env) : makeEnv(env, over); return s; },
  camera: (o = {}) => Object.assign({ pos: [0, 4, 10], target: [0, 1, 0], up: [0, 1, 0], fov: 50, near: 0.1, far: 600, roll: 0, minHFov: 0 }, o),
  rayPlane: (ray, y = 0) => { const t = (y - ray.origin[1]) / ray.dir[1]; return t > 0 && isFinite(t) ? v3.mad(ray.origin, ray.dir, t) : null; },
  // flatten a node tree in its current pose into one geometry (crowds, static props)
  bake: node => { const b = new Builder(), inv = new Float32Array(16); node._chain(); node.updateWorld(node.parent ? node.parent.world : null); inv.set(m4.invert(node.world)); node.traverse(n => { if (!n.geometry || n.instances || !n.visible) return; b.stack = [m4.mul(inv, n.world)]; b.geometry(n.geometry, { tint: n.tint }); }); return b.build(); },
};

// ---------------------------------------------------------------- characters
// An original cast of island animals and spirits. Every model faces +Z, feet at y = 0, left side = +X.
const chars = Kit.chars3d = (() => {
  const INK = '#241a20', WHITE = '#fffaf0';
  const eye = (r, iris, o = {}) => b => {
    b.sphere({ rx: r, ry: r * (o.tall || 1.12), rz: r * 0.72, color: o.white || WHITE, gloss: 0.7, seg: 16 });
    const g = o.look || 0, z = r * 0.5;
    b.sphere({ rx: r * 0.66, ry: r * 0.74, rz: r * 0.34, at: [g * r, 0, z], color: iris, gloss: 0.8, seg: 14 });
    b.sphere({ rx: r * 0.4, ry: r * 0.5, rz: r * 0.24, at: [g * r, 0, z + r * 0.18], color: INK, gloss: 0.9, seg: 12 });
    b.sphere({ r: r * 0.16, at: [g * r + r * 0.2, r * 0.26, z + r * 0.36], color: '#fff', emissive: 1, seg: 8 });
  };
  const smile = (w, d, t = 0.012, c = INK) => b => b.tube({ path: [[-w, d * 0.9, -w * 0.35], [-w * 0.5, 0.1 * d, 0], [0, -d * 0.2, w * 0.08], [w * 0.5, 0.1 * d, 0], [w, d * 0.9, -w * 0.35]], radius: t, color: c, seg: 6, steps: 3 });
  const openMouth = (w, q, tongue = '#e8657a') => b => { b.sphere({ rx: w, ry: q, rz: w * 0.3, color: '#5a1d2a', seg: 14 }); b.sphere({ rx: w * 0.62, ry: q * 0.45, rz: w * 0.2, at: [0, -q * 0.42, w * 0.16], color: tongue, seg: 10 }); };
  const flower = (b, at, rot, s, petal, core = '#ffd25e') => { b.push(at, rot, s); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; b.sphere({ rx: 0.42, ry: 0.13, rz: 0.55, at: [Math.sin(a) * 0.5, 0.06, Math.cos(a) * 0.5], rot: [-0.25, a, 0], color: petal, color2: '#fff0e6', seg: 10 }); } b.sphere({ r: 0.2, at: [0, 0.16, 0], color: core, seg: 10 }); b.pop(); };
  const limb = (len, r1, r2, color, o = {}) => b => b.tube({ path: [[0, 0, 0], [0, -len * 0.5, o.bow || 0], [0, -len, 0]], radius: [r1, (r1 + r2) / 2 * (o.mid || 1), r2], color, seg: 12, steps: 3 });

  // def: hip height, body/head builders, arm/leg {at, up, low, len}, eyes, mouth, extras
  const DEFS = {};
  const defs = {
    // ---- lead heroes
    bip: { name: { en: 'Bip', ro: 'Bip' }, desc: { en: 'A tiny visitor from far away. Presses every button, just to see.', ro: 'Un mic musafir de departe. Apasă pe toate butoanele, doar ca să vadă.' }, color: '#b8449f', accent: '#ff8a2b', height: 1.1, frame: [0.52, 1.06], face: [0.54, 1.75], stats: { speed: 5, power: 2, handling: 4 }, build() {
      const V = '#b8449f', V2 = '#d466b0', T = '#2fc9b6', G = '#93ffe2', O = '#ff8a2b', O2 = '#d85f14', M = '#d5dfe4', DK = '#5a1f63';
      const face = (x, y) => 0.238 * Math.sqrt(Math.max(0, 1 - (x / 0.262) ** 2 - ((y - 0.2) / 0.262) ** 2)); // front of the head
      const lip = f => { const p = []; for (let i = -4; i <= 4; i++) { const x = i * 0.0285, y = f(i / 4); p.push([x, y - 0.075, face(x, y) - 0.216]); } return p; };
      return {
        hip: 0.225, neck: [0, 0.2, 0],
        body(b) {
          b.lathe({ profile: [[0, -0.095], [0.1, -0.085], [0.175, -0.035], [0.208, 0.05], [0.212, 0.13], [0.195, 0.21], [0, 0.23]], color: V, seg: 26, colorAt: p => p[1] < -0.05 ? '#8f4fa6' : V });
          b.torus({ r: 0.2, tube: 0.034, at: [0, 0.185, 0], color: M, gloss: 0.9, seg: 26, sides: 8 }); b.torus({ r: 0.219, tube: 0.011, at: [0, 0.185, 0], color: '#93a5ae', gloss: 0.9, seg: 26, sides: 5 });
          b.sphere({ rx: 0.034, ry: 0.034, rz: 0.018, at: [0, 0.168, 0.234], color: O, emissive: 0.5, seg: 12 }); for (const s of [-1, 1]) b.sphere({ r: 0.014, at: [s * 0.095, 0.185, 0.209], color: '#93a5ae', gloss: 0.8, seg: 8 });
        },
        head(b) {
          b.sphere({ rx: 0.262, ry: 0.262, rz: 0.238, at: [0, 0.2, 0], color: V, color2: V2, seg: 26 });
          for (const s of [-1, 1]) for (const [x, y, r] of [[0.168, 0.105, 0.0125], [0.2, 0.128, 0.0095], [0.19, 0.082, 0.009]]) b.sphere({ rx: r, ry: r, rz: r * 0.5, at: [s * x, y, face(x, y)], rot: [0.3, s * 0.85, 0], color: G, emissive: 1, seg: 8 });
          for (const [x, y, z, r] of [[-0.12, 0.36, -0.13, 0.032], [0.02, 0.31, -0.208, 0.04], [0.14, 0.25, -0.185, 0.026], [-0.09, 0.2, -0.218, 0.022]]) b.sphere({ r, at: [x, y, z], scale: 1, color: '#d062ad', seg: 10 });
          b.torus({ r: 0.03, tube: 0.014, at: [0.055, 0.452, -0.01], rot: [0, 0, -0.2], color: DK, seg: 14, sides: 8 });
        },
        eyes: { x: 0.106, y: 0.232, z: 0.15, r: 0.1, turn: 0.33, make: s => b => { // big eyes with a star glint
          const r = 0.1; b.sphere({ rx: r, ry: r * 1.12, rz: r * 0.7, color: WHITE, gloss: 0.7, seg: 20 }); const k = -s * 0.012;
          b.sphere({ rx: r * 0.74, ry: r * 0.84, rz: r * 0.36, at: [k, -0.004, r * 0.46], color: '#ffb52e', color2: '#e8641e', gloss: 0.8, seg: 18 }); b.sphere({ rx: r * 0.5, ry: r * 0.62, rz: r * 0.26, at: [k, -0.004, r * 0.64], color: INK, gloss: 0.9, seg: 16 });
          const pts = []; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, q = i % 2 ? 0.0085 : 0.03; pts.push([Math.sin(a) * q, Math.cos(a) * q]); } b.extrude({ points: pts, depth: 0.004, at: [k + 0.014, 0.03, r * 0.862], rot: [-0.32, 0.2, 0], color: '#fff', emissive: 1 }); b.sphere({ r: 0.009, at: [k - 0.02, -0.03, r * 0.85], color: '#fff', emissive: 1, seg: 8 });
        } },
        brow: { y: 0.13, z: 0.026, turn: 0.52, w: 0.044, color: DK, t: 0.017, tilt: 0.04 },
        mouth: { y: 0.075, z: 0.216, make: {
          smile(b) { b.tube({ path: lip(t => 0.057 + t * t * 0.05 + t * 0.006), radius: [0.008, 0.012, 0.014, 0.0145, 0.0145, 0.0145, 0.014, 0.012, 0.008], color: '#3f1246', seg: 8, steps: 2 }); b.roundedBox({ w: 0.03, h: 0.034, d: 0.016, r: 0.0075, seg: 1, at: [0.046, -0.0165, -0.004], rot: [0.15, 0.2, 0.1], color: '#fffdf2', gloss: 0.6 }); },
          frown(b) { b.tube({ path: lip(t => 0.085 - t * t * 0.03).slice(2, 7), radius: 0.013, color: '#3f1246', seg: 8, steps: 2 }); },
          open(b) { b.sphere({ rx: 0.094, ry: 0.082, rz: 0.036, top: 0.5, at: [0, 0.028, -0.014], color: '#4a1038', seg: 22 }); b.sphere({ rx: 0.052, ry: 0.03, rz: 0.022, at: [0, -0.032, 0.007], color: '#ff7a8c', seg: 14 }); b.tube({ path: [[-0.096, 0.03, -0.03], [0, 0.027, 0.02], [0.096, 0.03, -0.03]], radius: 0.0125, color: '#3f1246', seg: 8 }); b.roundedBox({ w: 0.03, h: 0.032, d: 0.016, r: 0.0075, seg: 1, at: [0.034, 0.008, 0.018], color: '#fffdf2', gloss: 0.6 }); },
        } },
        arm: { at: [0.185, 0.125, 0.01], len: 0.11, up: b => b.tube({ path: [[0, 0, 0], [0.012, -0.055, 0], [0, -0.11, 0]], radius: [0.05, 0.043, 0.04], color: V, seg: 12, steps: 3 }), low(b) { b.tube({ path: [[0, 0, 0], [0.004, -0.05, 0.004], [0, -0.1, 0.008]], radius: [0.04, 0.038, 0.042], color: T, color2: V, seg: 12, steps: 4 }); b.sphere({ rx: 0.05, ry: 0.046, rz: 0.048, at: [0, -0.122, 0.01], color: T, seg: 14 }); for (const a of [-0.75, 0, 0.75]) b.sphere({ rx: 0.021, ry: 0.032, rz: 0.021, at: [0.004, -0.158 + Math.abs(a) * 0.012, 0.012 + Math.sin(a) * 0.044], rot: [-a * 0.7, 0, 0], color: T, color2: '#54dccb', seg: 10 }); } },
        leg: { at: [0.095, -0.03, 0], len: 0.07, up: b => b.tube({ path: [[0, 0.02, 0], [0, -0.03, 0], [0, -0.07, 0]], radius: [0.07, 0.058, 0.05], color: T, color2: V, seg: 12 }), low(b) { // boots two sizes too big
          b.cylinder({ r: 0.062, r2: 0.07, h: 0.075, at: [0, -0.03, 0], color: O, seg: 18 }); b.torus({ r: 0.068, tube: 0.016, at: [0, 0.006, 0], color: '#fff0d8', seg: 20, sides: 8 }); b.sphere({ rx: 0.084, ry: 0.064, rz: 0.125, at: [0.008, -0.072, 0.048], color: O, color2: '#ffa24d', gloss: 0.35, seg: 20 }); b.sphere({ rx: 0.09, ry: 0.024, rz: 0.134, at: [0.008, -0.104, 0.048], color: O2, seg: 20 }); b.box({ w: 0.052, h: 0.014, d: 0.012, at: [0, -0.036, 0.066], rot: [-0.2, 0, 0], color: '#fff0d8' });
        } },
        tail: { at: [0, -0.01, -0.185], build(b) { b.tube({ path: [[0, 0, 0.03], [0, 0.0, -0.05], [0, 0.045, -0.115], [0, 0.125, -0.145], [0, 0.215, -0.12]], radius: [0.034, 0.05, 0.062, 0.042, 0.005], color: V, seg: 12, steps: 4, colorAt: p => Kit.draw.mix(V, T, clamp(p[1] * 8 + 0.1)) }); for (const s of [-1, 1]) b.tube({ path: [[s * 0.03, 0.04, -0.11], [s * 0.062, 0.095, -0.13], [s * 0.066, 0.15, -0.115]], radius: [0.022, 0.018, 0.004], color: G, emissive: 0.5, seg: 8 }); } },
        extras: {
          antenna: { on: 'head', at: [0.055, 0.45, -0.01], build(b) { b.tube({ path: [[0, 0, 0], [0.008, 0.055, 0], [0.004, 0.11, 0]], radius: [0.019, 0.015, 0.0135], color: V2, seg: 10 }); } },
          antennaTop: { on: 'antenna', at: [0.004, 0.11, 0], build(b) { b.tube({ path: [[0, 0, 0], [0.01, 0.04, 0], [0.034, 0.078, 0]], radius: [0.0135, 0.012, 0.012], color: V2, color2: T, seg: 10 }); } },
          bulb: { on: 'antennaTop', at: [0.042, 0.1, 0], plain: true, build(b) { b.sphere({ r: 0.037, color: G, emissive: 0.75, gloss: 0.6, seg: 14 }); } },
        },
        moves: {
          idle(P, t) { const b = Math.abs(S(t * 2.6)), look = S(t * 0.55); both(P, 'arm', 0.02, 0.42 + b * 0.1); both(P, 'fore', -0.45, 0.1); P.body = [0, 0, S(t * 1.3) * 0.045]; P.head = [S(t * 2.6) * 0.03, look * 0.26, S(t * 0.8) * 0.13]; P.squash = b * 0.045 - 0.02; if (S(t * 0.7) > 0.55) P.legR = [-0.26 * Math.max(0, S(t * 13)), 0, 0]; }, // rocks, peers about, taps a boot
          cheer(P, t) { const w = t * 6.5, h = Math.abs(S(w)); both(P, 'arm', -0.3, 1.5 + h * 0.95); both(P, 'fore', -0.1, 0.35 * h); both(P, 'leg', 0, 0.1 + h * 0.5); both(P, 'shin', 0.15, 0); P.y = h * 0.24; P.body = [0, S(w * 0.5) * 0.4, 0]; P.head = [-0.12, 0, S(w) * 0.12]; P.squash = h * 0.12 - 0.07; }, // star jumps
        },
        live(p, q) { // the antenna shows the mood
          const { t, f, anim, k } = q, glad = f === 'open' || f === 'wow', sad = f === 'sad', run = anim === 'run' || anim === 'walk' || anim === 'dive';
          const to = (n, x, z) => { n.rotation.x += (x - n.rotation.x) * k; n.rotation.z += (z - n.rotation.z) * k; };
          to(p.antenna, sad ? 0.75 : run ? -0.4 + S(t * 13) * 0.12 : S(t * 2.1) * 0.08 + (f === 'focus' ? 0.3 : 0), (glad ? S(t * 15) * 0.2 : S(t * 1.5) * 0.13) - 0.12); to(p.antennaTop, sad ? 1.35 : run ? -0.75 : S(t * 2.1 - 0.8) * 0.16, (glad ? S(t * 15 - 0.9) * 0.45 : S(t * 1.5 - 0.8) * 0.24) + (f === 'happy' ? 0.1 : 0));
          p.bulb.emissive = sad ? -0.45 : glad ? 0.35 + (Kit.reducedMotion ? 0 : 0.45 * S(t * 11)) : 0.12 + 0.12 * S(t * 2.4); const g = sad ? 0.85 : glad ? 1.12 + 0.12 * S(t * 11) : 1; p.bulb.scale.set(g, g, g);
        },
      };
    } },
    maia: { name: { en: 'Maia', ro: 'Maia' }, desc: { en: 'Eight years old, two scraped knees, a hundred questions.', ro: 'Opt ani, doi genunchi juliți și o sută de întrebări.' }, color: '#ffc52e', accent: '#1a9aa0', height: 1.18, frame: [0.53, 1.1], face: [0.79, 1.5], stats: { speed: 4, power: 3, handling: 5 }, build() {
      const K = '#a96a42', K2 = '#8d5231', H = '#3b2119', H2 = '#573226', Y = '#ffc52e', Y2 = '#e39a12', T = '#1a9aa0', C = '#fff1d6', N = '#2d5672', R = '#e0372f', R2 = '#ad2226', BR = '#d9a441';
      const face = (x, y) => 0.163 * Math.sqrt(Math.max(0, 1 - (x / 0.172) ** 2 - ((y - 0.175) / 0.178) ** 2));
      const curl = (b, list, r, seg = 7) => list.forEach(([x, y, z], i) => b.sphere({ r: r * (0.88 + (i * 0.37 % 0.3)), at: [x, y, z], color: H, color2: H2, seg, rings: seg - 2 }));
      const puff = b => { b.sphere({ r: 0.078, at: [0.07, 0.03, -0.01], color: H, seg: 9 }); const l = []; for (let i = 0; i < 15; i++) { const y = 1 - (i + 0.5) / 7.5, q = Math.sqrt(1 - y * y), a = i * 2.4; l.push([0.07 + Math.cos(a) * q * 0.07, 0.03 + y * 0.072, -0.01 + Math.sin(a) * q * 0.068]); } curl(b, l, 0.037); b.torus({ r: 0.034, tube: 0.0135, at: [0.0, 0.0, 0], rot: [0, 0, -1.15], color: Y, seg: 16, sides: 6 }); };
      const shin = knee => b => {
        b.tube({ path: [[0, 0.015, 0], [0, -0.05, -0.003], [0, -0.11, 0]], radius: [0.047, 0.042, 0.038], color: K, seg: 12, steps: 2, caps: false });
        b.lathe({ profile: [[0.052, -0.215], [0.053, -0.12], [0.059, -0.082], [0.046, -0.078]], color: R, gloss: 0.5, seg: 14 }); b.torus({ r: 0.055, tube: 0.011, at: [0, -0.083, 0], color: '#ff6a55', gloss: 0.4, seg: 14, sides: 5 }); b.sphere({ rx: 0.058, ry: 0.048, rz: 0.096, at: [0.004, -0.205, 0.032], color: R, gloss: 0.6, seg: 14 }); b.sphere({ rx: 0.063, ry: 0.018, rz: 0.102, at: [0.004, -0.232, 0.032], color: R2, seg: 14, rings: 6 });
        if (knee) { b.push([0.004, -0.012, 0.0455], [0.1, 0.06, 0.55]); b.roundedBox({ w: 0.062, h: 0.024, d: 0.01, r: 0.005, seg: 1, color: '#ffd9b0' }); b.box({ w: 0.02, h: 0.018, d: 0.012, color: '#fff3e2' }); b.pop(); } else b.sphere({ rx: 0.016, ry: 0.012, rz: 0.004, at: [0.008, -0.012, 0.0455], color: '#c9745a', seg: 8 });
      };
      return {
        hip: 0.42, neck: [0, 0.325, 0.005],
        body(b) {
          b.lathe({ profile: [[0, -0.075], [0.1, -0.07], [0.132, -0.02], [0.128, 0.05]], color: N, seg: 22 }); b.torus({ r: 0.127, tube: 0.014, at: [0, 0.045, 0], color: '#7a4a2a', seg: 20, sides: 5 }); b.roundedBox({ w: 0.036, h: 0.03, d: 0.014, r: 0.006, seg: 1, at: [0, 0.045, 0.139], color: BR, gloss: 0.7 });
          const pr = [[0.126, 0.03], [0.128, 0.1], [0.125, 0.18], [0.112, 0.25], [0.072, 0.3], [0, 0.31]], fine = []; for (let i = 0; i < pr.length - 1; i++) for (let k = 0; k < 3; k++) fine.push([lerp(pr[i][0], pr[i + 1][0], k / 3), lerp(pr[i][1], pr[i + 1][1], k / 3)]); fine.push(pr[5]);
          b.lathe({ profile: fine, color: T, seg: 22, colorAt: p => Math.floor((p[1] + 0.008) / 0.035) % 2 ? C : T }); b.cylinder({ r: 0.046, h: 0.1, at: [0, 0.32, 0], color: K2, seg: 14, open: true });
          // open jacket with a turned-up collar
          const J = [[0.0, 0.148], [0.09, 0.15], [0.18, 0.146], [0.25, 0.13], [0.295, 0.092]]; b.grid(22, 7, (u, v) => { const a = 0.5 + u * (TAU - 1.0), y = v * 0.295; let k = 0; while (k < 3 && y > J[k + 1][0]) k++; const q = lerp(J[k][1], J[k + 1][1], (y - J[k][0]) / (J[k + 1][0] - J[k][0])); return { p: [Math.sin(a) * q, y, Math.cos(a) * q * 0.98], n: [Math.sin(a), 0.15, Math.cos(a)] }; }, { color: Y, colorAt: p => p[1] < 0.02 ? Y2 : Y });
          for (const s of [-1, 1]) { b.tube({ path: [[s * 0.071, 0.0, 0.13], [s * 0.073, 0.12, 0.134], [s * 0.066, 0.23, 0.118], [s * 0.05, 0.288, 0.086]], radius: [0.012, 0.012, 0.013, 0.016], color: Y2, seg: 6, steps: 3, caps: false }); b.roundedBox({ w: 0.056, h: 0.05, d: 0.014, r: 0.006, seg: 1, at: [s * 0.104, 0.07, 0.108], rot: [0, s * 0.76, 0], color: Y2 }); b.sphere({ r: 0.0075, at: [s * 0.108, 0.086, 0.116], color: C, seg: 8 }); b.tube({ path: [[s * 0.092, 0.27, 0.072], [s * 0.108, 0.18, 0.112], [s * 0.112, 0.1, 0.1]], radius: 0.0125, color: '#2f7d59', seg: 6, caps: false }); }
          b.torus({ r: 0.076, tube: 0.021, at: [0, 0.292, -0.004], rot: [0.16, 0, 0], color: Y, seg: 18, sides: 6 });
          // little rucksack with a brass spyglass
          b.roundedBox({ w: 0.19, h: 0.2, d: 0.1, r: 0.042, seg: 2, at: [0, 0.155, -0.192], color: '#3c9468' }); b.roundedBox({ w: 0.198, h: 0.085, d: 0.112, r: 0.036, seg: 2, at: [0, 0.226, -0.19], color: '#2f7d59' }); b.roundedBox({ w: 0.115, h: 0.075, d: 0.04, r: 0.017, seg: 2, at: [0, 0.105, -0.245], color: '#2f7d59' }); b.sphere({ r: 0.012, at: [0, 0.192, -0.247], color: Y, seg: 8 });
          b.push([0.012, 0.29, -0.19], [0, 0, 1.32]); b.cylinder({ r: 0.029, h: 0.13, at: [0, -0.045, 0], color: '#7a4a2a', seg: 14 }); b.cylinder({ r: 0.023, h: 0.1, at: [0, 0.065, 0], color: BR, gloss: 0.9, seg: 14 }); for (const [y, q] of [[-0.11, 0.031], [0.018, 0.031], [0.115, 0.026]]) b.torus({ r: q - 0.003, tube: 0.0065, at: [0, y, 0], color: BR, gloss: 0.9, seg: 12, sides: 5 }); b.sphere({ rx: 0.026, ry: 0.006, rz: 0.026, at: [0, -0.112, 0], color: '#bfeef0', gloss: 1, seg: 10, rings: 5 }); b.pop();
        },
        head(b) {
          b.sphere({ rx: 0.172, ry: 0.178, rz: 0.163, at: [0, 0.175, 0], color: K, seg: 22 }); b.sphere({ rx: 0.02, ry: 0.017, rz: 0.018, at: [0, 0.142, 0.164], color: '#b87650', seg: 12 });
          for (const s of [-1, 1]) { b.sphere({ rx: 0.018, ry: 0.034, rz: 0.026, at: [s * 0.17, 0.158, -0.005], color: K, seg: 12 }); b.sphere({ rx: 0.034, ry: 0.021, rz: 0.007, at: [s * 0.107, 0.107, face(0.107, 0.107) + 0.0005], rot: [0.2, s * 0.68, 0], color: '#bd7049', seg: 12 }); for (const [x, y] of [[0.05, 0.133], [0.075, 0.122], [0.066, 0.146]]) b.sphere({ rx: 0.0058, ry: 0.0052, rz: 0.003, at: [s * x, y, face(x, y) + 0.001], rot: [0, s * 0.45, 0], color: '#6f3c22', seg: 6 }); }
          // hair: a full cap, a centre parting and loose curls along the hairline
          b.sphere({ rx: 0.186, ry: 0.186, rz: 0.178, at: [0, 0.196, -0.026], color: H, color2: H2, seg: 16, bottom: 0.12 }); const l = []; for (let i = 0; i <= 10; i++) { const a = -1.28 + i * 0.256; if (Math.abs(a) < 0.1) continue; l.push([Math.sin(a) * 0.158, 0.288 - Math.abs(a) ** 2 * 0.045 + (i % 2) * 0.008, Math.cos(a) * 0.148 - 0.012]); } curl(b, l, 0.031); curl(b, [[0.03, 0.318, 0.108], [-0.03, 0.318, 0.108], [0.058, 0.283, 0.137]], 0.024); curl(b, [[-0.09, 0.05, -0.15], [-0.03, 0.035, -0.162], [0.03, 0.035, -0.162], [0.09, 0.05, -0.15]], 0.032); const back = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 6 - (j === 3 ? 2 : 0); i++) { const a = Math.PI + (i - (j === 3 ? 1.5 : 2.5)) * 0.42 + (j % 2) * 0.12, e = -0.35 + j * 0.42; back.push([Math.sin(a) * Math.cos(e) * 0.166, 0.196 + Math.sin(e) * 0.166, -0.026 + Math.cos(a) * Math.cos(e) * 0.158]); } curl(b, back, 0.034, 6);
        },
        eyes: { x: 0.067, y: 0.178, z: 0.12, r: 0.054, turn: 0.32, make: s => b => { eye(0.054, '#8a4d22', { look: -s * 0.08, tall: 1.2 })(b); b.tube({ path: [[-s * 0.043, 0.043, 0.016], [0, 0.0655, 0.022], [s * 0.046, 0.042, 0.013], [s * 0.066, 0.056, -0.004]], radius: [0.003, 0.0065, 0.0075, 0.0025], color: H, seg: 5, steps: 3, caps: false }); } },
        brow: { y: 0.093, z: 0.022, turn: 0.42, w: 0.031, color: H, t: 0.0098, tilt: -0.16 },
        mouth: { y: 0.088, z: 0.142, make: {
          smile(b) { b.tube({ path: [[-0.058, 0.025, -0.018], [-0.03, -0.001, 0.0], [0, -0.0085, 0.004], [0.032, 0.0, 0.0], [0.063, 0.031, -0.0205]], radius: [0.005, 0.0078, 0.0085, 0.0078, 0.005], color: '#5c2418', seg: 7, steps: 3 }); b.sphere({ r: 0.0055, at: [0.07, 0.034, -0.024], color: '#8a4a2e', seg: 6 }); },
          frown(b) { b.tube({ path: [[-0.032, -0.012, -0.007], [0, 0.0, 0.002], [0.032, -0.012, -0.007]], radius: 0.007, color: '#5c2418', seg: 7 }); },
          open(b) { b.sphere({ rx: 0.052, ry: 0.052, rz: 0.022, top: 0.5, at: [0, 0.018, -0.006], color: '#5a1a24', seg: 18 }); b.sphere({ rx: 0.03, ry: 0.018, rz: 0.012, at: [0, -0.02, 0.007], color: '#f0788a', seg: 12 }); b.roundedBox({ w: 0.066, h: 0.015, d: 0.012, r: 0.005, seg: 1, at: [0, 0.0125, 0.012], color: '#fffdf2' }); },
        } },
        arm: { at: [0.135, 0.245, 0], len: 0.115, up: b => { b.tube({ path: [[0, 0.004, 0], [0.004, -0.055, 0], [0, -0.108, 0]], radius: [0.052, 0.048, 0.047], color: Y, seg: 12, steps: 3, caps: false }); b.sphere({ r: 0.052, at: [0, 0.004, 0], color: Y, seg: 12 }); b.torus({ r: 0.043, tube: 0.0165, at: [0, -0.107, 0], color: Y2, seg: 16, sides: 6 }); }, low(b) { b.tube({ path: [[0, 0, 0], [0, -0.055, 0], [0, -0.108, 0.003]], radius: [0.035, 0.031, 0.027], color: K, seg: 10, steps: 2, caps: false }); b.sphere({ rx: 0.032, ry: 0.038, rz: 0.036, at: [0, -0.136, 0.006], color: K, seg: 12 }); b.sphere({ rx: 0.013, ry: 0.022, rz: 0.013, at: [-0.012, -0.128, 0.039], rot: [-0.5, 0, 0], color: K, seg: 8 }); for (const z of [-0.018, 0.004, 0.025]) b.sphere({ rx: 0.0135, ry: 0.022, rz: 0.0125, at: [-0.002, -0.166, z], color: K, seg: 8 }); } },
        leg: { at: [0.069, -0.035, 0], len: 0.135, up: b => { b.tube({ path: [[0, 0.02, 0], [0.004, -0.05, 0], [0.004, -0.118, 0]], radius: [0.071, 0.067, 0.064], color: N, seg: 14, steps: 2, caps: false }); b.torus({ r: 0.056, tube: 0.0135, at: [0.004, -0.114, 0], color: '#3f7393', seg: 16, sides: 6 }); b.sphere({ r: 0.05, at: [0, -0.128, 0], color: K, seg: 12 }); }, low: shin(false), lowL: shin(true) },
        extras: { puffL: { on: 'head', at: [0.138, 0.312, -0.04], build: puff }, puffR: { on: 'head', at: [-0.138, 0.312, -0.04], build: b => { b.push([0, 0, 0], [0, 0, 0], [-1, 1, 1]); puff(b); b.pop(); } } },
        moves: {
          idle(P, t) { const w = S(t * 0.9), up = Math.max(0, S(t * 0.6) - 0.8) * 5; P.armL = [0.32, 0, 0.86]; P.foreL = [-0.35, 0, -1.62]; P.armR = [0.04 - up * 0.25, 0, -0.24 - S(t * 1.8) * 0.03]; P.foreR = [-0.32 - up * 0.3, 0, 0]; P.body = [S(t * 1.8) * 0.014, w * 0.06, w * 0.03]; P.head = [S(t * 1.8 + 1) * 0.03 - up * 0.12, w * 0.22, -w * 0.06]; P.legR = [0, 0, -0.07 - w * 0.02]; P.legL = [0, 0, 0.05]; P.squash = S(t * 1.8) * 0.01; }, // one hand on her hip, looking for the next adventure
          cheer(P, t) { const w = t * 6.2, h = Math.abs(S(w)), side = S(w) > 0; P.armL = side ? [-2.95, 0, 0.18] : [-0.9, 0, 0.5]; P.foreL = [side ? -0.1 : -1.7, 0, 0]; P.armR = side ? [-0.9, 0, -0.5] : [-2.95, 0, -0.18]; P.foreR = [side ? -1.7 : -0.1, 0, 0]; P.legL = [side ? 0 : -0.95 * h, 0, 0.06]; P.shinL = [side ? 0.1 : 1.25 * h, 0, 0]; P.legR = [side ? -0.95 * h : 0, 0, -0.06]; P.shinR = [side ? 1.25 * h : 0.1, 0, 0]; P.y = h * 0.13; P.head = [-0.18, 0, S(w) * 0.12]; P.body = [-0.05, S(w) * 0.22, 0]; P.squash = h * 0.04 - 0.015; }, // punches the air, one fist after the other
        },
        live(p, q) { // hair keeps moving after her
          const { t, f, anim, k } = q, m = anim === 'run' ? 1 : anim === 'cheer' || anim === 'dance' || anim === 'jump' ? 0.85 : anim === 'walk' ? 0.5 : 0.16, b = S(t * (anim === 'run' ? 26 : 12) * (m > 0.2 ? 1 : 0.18)) * 0.15 * m, z = f === 'sad' ? -0.36 : anim === 'jump' || anim === 'dive' ? 0.22 : 0;
          for (const [n, s] of [[p.puffL, 1], [p.puffR, -1]]) { n.rotation.z += (s * (z + b) - n.rotation.z) * k; n.rotation.x += ((anim === 'run' ? -0.25 : 0) + b * 0.5 - n.rotation.x) * k; }
        },
      };
    } },
    kimo: { name: { en: 'Kimo', ro: 'Kimo' }, desc: { en: 'Quick little gecko who sticks to every corner.', ro: 'Un gecko mic și iute, lipit de fiecare curbă.' }, color: '#8ed04b', accent: '#ff7a45', height: 1.0, stats: { speed: 4, power: 2, handling: 5 }, build(c) {
      const G = '#8ed04b', D = '#4c9a3f', L = '#f7efb4', S = '#ff7a45';
      return {
        hip: 0.3, neck: [0, 0.36, 0.02],
        body(b) { b.lathe({ profile: [[0, -0.1], [0.13, -0.08], [0.2, 0.02], [0.2, 0.14], [0.15, 0.28], [0.1, 0.38], [0, 0.4]], color: G, seg: 22, colorAt: (p, n) => n[2] > 0.5 && p[1] < 0.3 ? L : G }); for (const [x, y] of [[0, 0.24], [0.07, 0.12], [-0.07, 0.1], [0, 0]]) b.sphere({ rx: 0.035, ry: 0.035, rz: 0.015, at: [x, y, -0.165 - (0.14 - Math.abs(y - 0.08)) * 0.12], color: D, seg: 10 }); b.torus({ r: 0.125, tube: 0.045, at: [0, 0.335, 0], color: S, seg: 22 }); b.extrude({ points: [[-0.1, 0.02], [0, -0.17], [0.1, 0.02]], depth: 0.03, bevel: 0.01, at: [0, 0.3, 0.155], rot: [-0.3, 0, 0], color: S }); },
        head(b) {
          b.sphere({ rx: 0.2, ry: 0.16, rz: 0.23, at: [0, 0.15, -0.02], color: G, seg: 26 });
          b.lathe({ profile: [[0.175, -0.04], [0.165, 0.08], [0.145, 0.19], [0.115, 0.27], [0.06, 0.325], [0, 0.335]], at: [0, 0.115, 0.03], rot: [1.62, 0, 0], scale: [1.12, 1, 0.66], color: G, seg: 26, colorAt: (p, n) => n[2] > 0.15 ? L : G });
          for (const s of [-1, 1]) { b.sphere({ r: 0.1, at: [s * 0.145, 0.235, 0.02], color: G, seg: 16 }); b.sphere({ r: 0.011, at: [s * 0.035, 0.165, 0.325], color: D, seg: 6 }); b.sphere({ rx: 0.04, ry: 0.026, rz: 0.015, at: [s * 0.172, 0.105, 0.17], rot: [0, s * 1.05, 0], color: '#ffab7a', seg: 10 }); b.sphere({ rx: 0.045, ry: 0.016, rz: 0.06, at: [s * 0.06, 0.292, -0.09], rot: [-0.5, 0, 0], color: D, seg: 10 }); }
          b.tube({ path: [[0, 0.225, 0.2], [0, 0.29, 0.06], [0, 0.3, -0.1], [0, 0.2, -0.235]], radius: [0.008, 0.022, 0.03, 0.012], color: S, seg: 8 });
        },
        eyes: { x: 0.163, y: 0.245, z: 0.078, r: 0.078, iris: '#ff9a2e', turn: 0.5 }, mouth: { y: 0.07, z: 0.322, w: 0.1, d: 0.04 }, brow: { y: 0.074, w: 0.05, color: D },
        arm: { at: [0.15, 0.27, 0.02], len: 0.17, up: limb(0.17, 0.05, 0.042, G), low(b) { limb(0.13, 0.042, 0.036, G)(b); for (const a of [-0.7, 0, 0.7]) b.sphere({ r: 0.034, at: [Math.sin(a) * 0.055, -0.16, Math.cos(a) * 0.04], color: '#b9e67c', seg: 10 }); } },
        leg: { at: [0.1, 0, 0], len: 0.13, up: limb(0.13, 0.075, 0.055, G), low(b) { limb(0.12, 0.055, 0.045, G)(b); for (const a of [-0.6, 0, 0.6]) b.sphere({ rx: 0.042, ry: 0.03, rz: 0.055, at: [Math.sin(a) * 0.09, -0.142, 0.03 + Math.cos(a) * 0.07], color: '#b9e67c', seg: 10 }); } },
        tail: { at: [0, 0, -0.14], build(b) { b.tube({ path: [[0, 0, 0.04], [0.03, -0.06, -0.14], [0.14, -0.04, -0.28], [0.3, 0.08, -0.3], [0.38, 0.27, -0.24], [0.31, 0.41, -0.2], [0.21, 0.36, -0.2], [0.25, 0.28, -0.2]], radius: [0.11, 0.09, 0.075, 0.06, 0.047, 0.036, 0.026, 0.016], color: G, seg: 12, steps: 5, colorAt: q => Math.floor(q[1] * 13 + 40 + q[0] * 6) % 3 ? G : D }); } },
      };
    } },
    nalu: { name: { en: 'Nalu', ro: 'Nalu' }, desc: { en: 'Laid-back monk seal with perfect balance.', ro: 'O focă tihnită, cu echilibru perfect.' }, color: '#5f6f7a', accent: '#ffd23f', height: 1.07, stats: { speed: 3, power: 4, handling: 3 }, build() {
      const G = '#5f6f7a', L = '#f1e6d2', Y = '#ffd23f';
      return {
        hip: 0.2, neck: [0, 0.5, 0.03],
        body(b) { b.lathe({ profile: [[0, -0.12], [0.18, -0.1], [0.28, 0.02], [0.3, 0.16], [0.25, 0.34], [0.17, 0.5], [0.1, 0.58], [0, 0.6]], color: G, seg: 26, colorAt: (p, n) => n[2] > 0.42 ? L : G }); b.sphere({ rx: 0.05, ry: 0.06, rz: 0.02, at: [0.14, 0.32, -0.19], rot: [0, 0.6, 0], color: '#7d8d97', seg: 10 }); b.sphere({ rx: 0.035, ry: 0.04, rz: 0.02, at: [-0.1, 0.2, -0.275], color: '#7d8d97', seg: 10 }); },
        head(b) { b.sphere({ rx: 0.225, ry: 0.205, rz: 0.22, at: [0, 0.13, 0.02], color: G, seg: 26 }); for (const s of [-1, 1]) { b.sphere({ rx: 0.09, ry: 0.07, rz: 0.08, at: [s * 0.055, 0.075, 0.195], color: L, seg: 16 }); for (let i = 0; i < 3; i++) b.tube({ path: [[s * 0.1, 0.085 - i * 0.022, 0.24], [s * 0.21, 0.1 - i * 0.045, 0.25]], radius: [0.006, 0.003], color: '#fff6e0', seg: 5, caps: false }); b.torus({ r: 0.068, tube: 0.017, at: [s * 0.083, 0.292, 0.135], rot: [0.85, s * 0.25, 0], color: Y, gloss: 0.6, seg: 18, sides: 8 }); b.sphere({ rx: 0.062, ry: 0.018, rz: 0.062, at: [s * 0.083, 0.292, 0.135], rot: [0.85, s * 0.25, 0], color: '#37c2c9', gloss: 1, seg: 14 }); } b.torus({ r: 0.2, tube: 0.018, at: [0, 0.235, 0.0], rot: [0.28, 0, 0], color: '#e4552f', seg: 26, sides: 6 }); b.sphere({ rx: 0.042, ry: 0.03, rz: 0.028, at: [0, 0.128, 0.262], color: INK, gloss: 0.9, seg: 12 }); },
        eyes: { x: 0.112, y: 0.165, z: 0.165, r: 0.06, iris: '#6b4630', white: '#fffaf0', turn: 0.35 }, mouth: { y: 0.045, z: 0.262, w: 0.06, d: 0.03 }, brow: { y: 0.075, w: 0.036, color: '#3d4a54' },
        arm: { at: [0.23, 0.38, 0.02], len: 0.16, up: limb(0.16, 0.075, 0.07, G), low(b) { b.sphere({ rx: 0.045, ry: 0.15, rz: 0.085, at: [0, -0.1, 0], color: G, color2: '#73838e', seg: 16 }); } },
        leg: { at: [0.13, 0, 0.02], len: 0.08, up: limb(0.08, 0.1, 0.08, G), low(b) { b.sphere({ rx: 0.095, ry: 0.045, rz: 0.17, at: [0.02, -0.075, 0.09], color: G, seg: 16 }); } },
        tail: { at: [0, 0, -0.24], build(b) { b.sphere({ rx: 0.1, ry: 0.035, rz: 0.12, at: [0, -0.03, -0.06], color: G, seg: 12 }); } },
      };
    } },
    lehua: { name: { en: 'Lehua', ro: 'Lehua' }, desc: { en: 'Scarlet honeycreeper. Light, loud and very fast.', ro: 'Pasăre stacojie: ușoară, gălăgioasă și foarte rapidă.' }, color: '#e4342f', accent: '#ffb27d', height: 1.25, stats: { speed: 5, power: 1, handling: 4 }, build() {
      const R = '#e4342f', K = '#33262b', B = '#ffab78';
      return {
        hip: 0.36, neck: [0, 0.34, 0.03],
        body(b) { b.lathe({ profile: [[0, -0.12], [0.12, -0.09], [0.21, 0.04], [0.22, 0.16], [0.16, 0.32], [0.11, 0.4], [0, 0.42]], color: R, color2: '#f2523d', seg: 24 }); b.sphere({ rx: 0.16, ry: 0.17, rz: 0.08, at: [0, 0.1, 0.155], color: '#ff8a5c', seg: 18 }); },
        head(b) { b.sphere({ rx: 0.205, ry: 0.2, rz: 0.2, at: [0, 0.14, 0], color: R, color2: '#f2523d', seg: 26 }); b.tube({ path: [[0, 0.12, 0.17], [0, 0.125, 0.29], [0, 0.07, 0.4], [0, -0.03, 0.45]], radius: [0.055, 0.042, 0.026, 0.008], color: B, gloss: 0.4, seg: 12 }); for (const [x, l, a] of [[0, 0.24, 0], [0.05, 0.19, 0.35], [-0.05, 0.19, -0.35]]) b.tube({ path: [[x, 0.31, -0.02], [x + a * 0.12, 0.31 + l * 0.6, -0.06], [x + a * 0.36, 0.31 + l, -0.15]], radius: [0.03, 0.034, 0.007], color: R, color2: '#ffb14a', seg: 8 }); for (const s of [-1, 1]) b.sphere({ rx: 0.045, ry: 0.03, rz: 0.015, at: [s * 0.145, 0.075, 0.135], rot: [0, s * 0.85, 0], color: '#ff9a7a', seg: 10 }); },
        eyes: { x: 0.095, y: 0.185, z: 0.148, r: 0.066, iris: '#3b8f6a', turn: 0.45 }, brow: { y: 0.09, w: 0.045, color: K },
        arm: { at: [0.19, 0.28, 0], len: 0.17, up(b) { b.sphere({ rx: 0.04, ry: 0.13, rz: 0.09, at: [0.01, -0.09, 0], color: K, seg: 14 }); }, low(b) { for (let i = 0; i < 3; i++) b.sphere({ rx: 0.02, ry: 0.13 - i * 0.018, rz: 0.042, at: [0.005, -0.1 + i * 0.012, 0.045 - i * 0.045], rot: [0.12 * (1 - i), 0, 0], color: K, color2: i ? '#4a363c' : '#fff0dc', seg: 12 }); } },
        leg: { at: [0.085, -0.04, 0], len: 0.13, up(b) { b.sphere({ rx: 0.07, ry: 0.085, rz: 0.075, at: [0, -0.02, 0], color: R, seg: 14 }); limb(0.13, 0.026, 0.02, B)(b); }, low(b) { limb(0.15, 0.021, 0.02, B)(b); for (const a of [-0.55, 0, 0.55]) b.tube({ path: [[0, -0.165, 0], [Math.sin(a) * 0.13, -0.172, Math.cos(a) * 0.13]], radius: [0.022, 0.014], color: B, seg: 8 }); b.tube({ path: [[0, -0.165, 0], [0, -0.172, -0.07]], radius: [0.02, 0.012], color: B, seg: 8 }); } },
        tail: { at: [0, 0, -0.17], build(b) { for (const a of [-0.35, 0, 0.35]) b.sphere({ rx: 0.045, ry: 0.018, rz: 0.17, at: [Math.sin(a) * -0.12, -0.02, -0.13], rot: [0.25, a, 0], color: K, seg: 12 }); } },
      };
    } },
    momi: { name: { en: 'Momi', ro: 'Momi' }, desc: { en: 'Pearl-diving octopus who juggles everything.', ro: 'Caracatiță culegătoare de perle, jonglează cu orice.' }, color: '#f0566b', accent: '#1f9c98', height: 1.02, stats: { speed: 3, power: 3, handling: 4 }, build() {
      const P = '#f0566b', D = '#b52f55', L = '#ffd0c0', T = '#1f9c98';
      const tent = (pts, r) => b => { b.tube({ path: pts, radius: pts.map((_, i) => lerp(r, r * 0.4, i / (pts.length - 1))), color: P, seg: 12, steps: 4 }); };
      return {
        hip: 0.26, neck: [0, 0.2, 0],
        body(b) { b.lathe({ profile: [[0, -0.08], [0.16, -0.06], [0.2, 0.03], [0.15, 0.15], [0.12, 0.25], [0, 0.27]], color: P, seg: 22 }); for (const s of [-1, 1]) for (const z of [-1, 0.55]) b.tube({ path: [[s * 0.12, 0, z * 0.08], [s * 0.22, -0.13, z * 0.14], [s * 0.3, -0.22, z * 0.2], [s * 0.39, -0.2, z * 0.25], [s * 0.4, -0.13, z * 0.26]], radius: [0.07, 0.062, 0.05, 0.036, 0.022], color: P, seg: 10 }); for (let i = 0; i < 15; i++) { const a = i / 15 * TAU; b.sphere({ r: 0.027, at: [Math.sin(a) * 0.145, 0.16 - Math.cos(a) * 0.02, Math.cos(a) * 0.145], color: '#fff6ea', gloss: 1, seg: 8 }); } },
        head(b) { b.sphere({ rx: 0.29, ry: 0.29, rz: 0.28, at: [0, 0.27, -0.02], color: P, color2: '#ff7f7c', seg: 28 }); b.sphere({ rx: 0.23, ry: 0.13, rz: 0.2, at: [0, 0.12, 0.05], color: P, seg: 22 }); for (const [a, e, q] of [[0.5, 1.05, 0.045], [-0.7, 1.0, 0.035], [0.1, 1.3, 0.05], [2.2, 0.35, 0.05], [2.9, 0.1, 0.06], [-2.3, 0.2, 0.05], [-2.8, 0.5, 0.035], [3.1, 0.75, 0.05]]) b.sphere({ rx: q, ry: q, rz: 0.012, at: [Math.sin(a) * Math.cos(e) * 0.284, 0.27 + Math.sin(e) * 0.284, Math.cos(a) * Math.cos(e) * 0.275 - 0.02], rot: [-e, a, 0], color: D, seg: 12 }); b.torus({ r: 0.245, tube: 0.038, at: [0, 0.415, -0.035], rot: [-0.18, 0, 0.1], color: T, seg: 28, sides: 10 }); b.sphere({ r: 0.05, at: [-0.235, 0.4, -0.09], color: T, seg: 12 }); for (const a of [0.4, -0.5]) b.sphere({ rx: 0.035, ry: 0.09, rz: 0.02, at: [-0.27, 0.35 + a * 0.05, -0.12 + a * 0.06], rot: [a, 0, -0.35], color: T, seg: 10 }); for (const s of [-1, 1]) b.sphere({ rx: 0.045, ry: 0.028, rz: 0.015, at: [s * 0.185, 0.13, 0.2], rot: [0, s * 0.7, 0], color: '#ffa59a', seg: 10 }); },
        eyes: { x: 0.105, y: 0.235, z: 0.212, r: 0.078, iris: '#1f8f8c', turn: 0.3 }, mouth: { y: 0.105, z: 0.25, w: 0.055, d: 0.03 }, brow: { y: 0.105, w: 0.05, color: D },
        arm: { at: [0.14, 0.12, 0.05], len: 0.18, up: tent([[0, 0, 0], [0.02, -0.1, 0], [0, -0.18, 0]], 0.062), low(b) { tent([[0, 0, 0], [0.01, -0.1, 0.02], [0.02, -0.19, 0.06], [0.01, -0.21, 0.12]], 0.05)(b); for (let i = 0; i < 3; i++) b.sphere({ r: 0.017, at: [0.005, -0.06 - i * 0.05, 0.047 + i * 0.012], color: L, seg: 8 }); } },
        leg: { at: [0.08, -0.03, 0.05], len: 0.11, up: tent([[0, 0, 0], [0.01, -0.06, 0.01], [0, -0.11, 0]], 0.075), low: tent([[0, 0, 0], [0.01, -0.06, 0.01], [0.02, -0.085, 0.09], [0.02, -0.06, 0.16]], 0.055) },
      };
    } },
    pohaku: { name: { en: 'Pohaku', ro: 'Pohaku' }, desc: { en: 'Lava-rock giant with a warm heart. Nothing moves him.', ro: 'Uriaș din rocă vulcanică, cu inimă caldă. Nimic nu-l clintește.' }, color: '#5b5552', accent: '#ff7a1f', height: 2.02, stats: { speed: 2, power: 5, handling: 1 }, build() {
      const K = '#5b5552', D = '#46403f', H = '#ff7a1f', M = '#6ea348';
      const rock = (b, r, at, c = K, q = [1, 1, 1], rot = [0, 0, 0]) => b.sphere({ rx: r * q[0], ry: r * q[1], rz: r * q[2], at, rot, color: c, color2: '#77706a', seg: 9, rings: 6, flat: true });
      return {
        hip: 0.62, neck: [0, 0.78, 0.12],
        body(b) { rock(b, 0.46, [0, 0.5, 0], K, [1.15, 0.86, 0.8]); rock(b, 0.33, [0, 0.12, 0], D, [1.05, 0.8, 0.85]); rock(b, 0.2, [0.44, 0.72, 0], K, [1, 0.8, 1]); rock(b, 0.2, [-0.44, 0.72, 0], K, [1, 0.8, 1], [0, 1, 0]); b.tube({ path: [[-0.2, 0.62, 0.335], [-0.06, 0.52, 0.392], [0.03, 0.57, 0.392], [0.14, 0.4, 0.365], [0.1, 0.28, 0.325]], radius: [0.012, 0.026, 0.026, 0.024, 0.01], color: H, emissive: 1, smooth: false, seg: 6 }); b.tube({ path: [[-0.02, 0.55, 0.39], [-0.08, 0.36, 0.37]], radius: [0.02, 0.008], color: H, emissive: 1, seg: 6 }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.sphere({ rx: 0.13, ry: 0.05, rz: 0.12, at: [s * (0.36 + i * 0.05), 0.85 - i * 0.02, -0.08 + (i % 2) * 0.13], color: M, color2: '#93c45c', seg: 10 }); },
        head(b) { rock(b, 0.27, [0, 0.13, 0.02], K, [1.1, 0.88, 0.95], [0, 0.35, 0]); b.sphere({ rx: 0.24, ry: 0.1, rz: 0.17, at: [0, 0.0, 0.1], color: D, seg: 9, rings: 5, flat: true }); b.box({ w: 0.42, h: 0.075, d: 0.12, at: [0, 0.225, 0.2], color: D }); for (const [a, l] of [[-0.9, 0.22], [-0.3, 0.3], [0.35, 0.28], [0.95, 0.2]]) b.tube({ path: [[0, 0.33, -0.02], [Math.sin(a) * l * 0.55, 0.33 + l * 0.8, -0.03], [Math.sin(a) * l * 1.35, 0.33 + l * 0.75, 0.02]], radius: [0.026, 0.036, 0.008], color: M, color2: '#a5d469', seg: 8 }); },
        eyes: { x: 0.105, y: 0.135, z: 0.245, r: 0.046, turn: 0.1, custom: b => { b.sphere({ rx: 0.056, ry: 0.044, rz: 0.03, color: '#ffc04a', emissive: 1, seg: 12 }); b.sphere({ rx: 0.022, ry: 0.03, rz: 0.012, at: [0, 0, 0.027], color: '#fff6d0', emissive: 1, seg: 8 }); } }, mouth: { y: 0.0, z: 0.275, w: 0.1, d: 0.03, t: 0.014, color: H, glow: 1 },
        arm: { at: [0.54, 0.64, 0], len: 0.36, up(b) { rock(b, 0.16, [0.02, -0.17, 0], K, [0.9, 1.25, 0.9]); b.sphere({ r: 0.09, at: [0, -0.35, 0], color: H, emissive: 0.8, seg: 10 }); }, low(b) { rock(b, 0.2, [0.02, -0.2, 0], K, [0.9, 1.15, 0.95]); rock(b, 0.17, [0.0, -0.42, 0.03], D, [1.1, 0.85, 1.1]); } },
        leg: { at: [0.2, -0.05, 0], len: 0.24, up(b) { rock(b, 0.16, [0, -0.1, 0], D, [1, 1.05, 1]); }, low(b) { rock(b, 0.18, [0, -0.11, 0], K, [1, 0.9, 1]); rock(b, 0.2, [0, -0.25, 0.07], D, [0.95, 0.42, 1.25]); } },
      };
    } },
    koa: { name: { en: 'Koa', ro: 'Koa' }, desc: { en: 'Proud wild boar. Charges first, thinks later.', ro: 'Mistreț mândru. Întâi atacă, apoi gândește.' }, color: '#9c5f3c', accent: '#19a7a0', height: 1.53, stats: { speed: 3, power: 5, handling: 2 }, build() {
      const B = '#9c5f3c', D = '#4e2f26', P = '#e8a58c', T = '#19a7a0';
      return {
        hip: 0.52, neck: [0, 0.56, 0.1],
        body(b) { b.lathe({ profile: [[0, -0.14], [0.2, -0.1], [0.29, 0.06], [0.35, 0.3], [0.34, 0.46], [0.2, 0.62], [0, 0.66]], color: B, seg: 26, colorAt: (p, n) => n[2] > 0.62 && p[1] < 0.42 ? '#c58a5f' : B }); b.torus({ r: 0.265, tube: 0.055, at: [0, 0.0, 0], color: T, seg: 26 }); b.extrude({ points: [[-0.14, 0], [-0.1, -0.24], [0, -0.28], [0.1, -0.24], [0.14, 0]], depth: 0.04, bevel: 0.012, at: [0, 0, 0.285], color: T }); b.sphere({ rx: 0.05, ry: 0.05, rz: 0.02, at: [0, -0.11, 0.305], color: '#ffd25e', seg: 12 }); for (let i = 0; i < 5; i++) b.cone({ r: 0.07, h: 0.17, seg: 8, at: [0, 0.58 - i * 0.11, -0.24 - Math.sin(i * 0.75) * 0.1], rot: [-1.1 - i * 0.12, 0, 0], color: D }); },
        head(b) { b.sphere({ rx: 0.25, ry: 0.235, rz: 0.25, at: [0, 0.13, 0.02], color: B, seg: 26 }); b.lathe({ profile: [[0.17, 0], [0.145, 0.13], [0.125, 0.2]], at: [0, 0.055, 0.18], rot: [1.5, 0, 0], color: B, color2: '#b87a55', seg: 20 }); b.cylinder({ r: 0.13, r2: 0.12, h: 0.05, at: [0, 0.07, 0.39], rot: [1.5, 0, 0], color: P, seg: 20 }); for (const s of [-1, 1]) { b.sphere({ rx: 0.022, ry: 0.035, rz: 0.012, at: [s * 0.045, 0.073, 0.415], color: '#7a3b34', seg: 8 }); b.tube({ path: [[s * 0.11, -0.02, 0.3], [s * 0.17, 0.0, 0.36], [s * 0.185, 0.09, 0.37]], radius: [0.034, 0.028, 0.006], color: '#fff3d8', gloss: 0.5, seg: 10 }); b.push([s * 0.19, 0.3, -0.02], [0, s * 0.35, -s * 0.5]); b.cone({ r: 0.085, h: 0.2, seg: 14, scale: [1, 1, 0.45], color: B }); b.cone({ r: 0.05, h: 0.13, seg: 12, scale: [1, 1, 0.4], at: [0, -0.02, 0.022], color: P }); b.pop(); } b.torus({ r: 0.232, tube: 0.032, at: [0, 0.255, 0.0], rot: [0.12, 0, 0], scale: [1, 1, 1.02], color: T, seg: 28, sides: 8 }); for (let i = 0; i < 4; i++) b.cone({ r: 0.06, h: 0.2, seg: 8, at: [0, 0.37 - i * 0.05, 0.04 - i * 0.09], rot: [-0.4 - i * 0.35, 0, 0], color: D }); },
        eyes: { x: 0.105, y: 0.18, z: 0.225, r: 0.052, iris: '#7a4a1e', turn: 0.3 }, mouth: { y: -0.045, z: 0.33, w: 0.08, d: 0.03 }, brow: { y: 0.062, w: 0.055, color: D, tilt: 0.3, t: 0.017 },
        arm: { at: [0.34, 0.46, 0.02], len: 0.28, up: limb(0.28, 0.115, 0.09, B), low(b) { limb(0.22, 0.095, 0.075, B)(b); b.torus({ r: 0.075, tube: 0.026, at: [0, -0.2, 0], color: T, seg: 16, sides: 8 }); b.sphere({ rx: 0.095, ry: 0.09, rz: 0.1, at: [0, -0.28, 0.01], color: D, seg: 14 }); b.sphere({ r: 0.036, at: [-0.05, -0.25, 0.085], color: D, seg: 8 }); } },
        leg: { at: [0.15, -0.04, 0], len: 0.21, up: limb(0.21, 0.13, 0.09, B), low(b) { limb(0.17, 0.09, 0.07, B)(b); b.lathe({ profile: [[0, -0.27], [0.105, -0.27], [0.1, -0.2], [0.075, -0.15], [0, -0.15]], at: [0, 0, 0.02], color: D, seg: 16 }); } },
        tail: { at: [0, 0.04, -0.27], build(b) { b.tube({ path: [[0, 0, 0], [0.05, 0.05, -0.08], [-0.03, 0.1, -0.11], [0.02, 0.15, -0.12]], radius: [0.022, 0.019, 0.017, 0.03], color: D, seg: 8 }); } },
      };
    } },
    pinch: { name: { en: 'Captain Pinch', ro: 'Căpitanul Clește' }, desc: { en: 'Scheming crab captain. Small crab, enormous plans.', ro: 'Crab uneltitor. Mic la stat, mare la planuri.' }, color: '#e8562a', accent: '#22405e', height: 1.0, wide: 1.3, stats: { speed: 4, power: 3, handling: 3 }, build() {
      const R = '#e8562a', L = '#ffd9a8', N = '#22405e', G = '#ffcb45';
      return {
        hip: 0.26, neck: [0, 0.27, 0.0],
        body(b) { b.sphere({ rx: 0.34, ry: 0.2, rz: 0.24, at: [0, 0.13, 0], color: R, color2: '#ff7f45', seg: 28 }); b.sphere({ rx: 0.27, ry: 0.13, rz: 0.2, at: [0, 0.075, 0.06], color: L, seg: 22 }); for (const s of [-1, 1]) { for (let i = 0; i < 2; i++) b.tube({ path: [[s * 0.22, 0.04, -0.06 - i * 0.07], [s * (0.4 + i * 0.02), 0.09, -0.1 - i * 0.1], [s * (0.47 + i * 0.02), -0.23, -0.13 - i * 0.11]], radius: [0.042, 0.036, 0.014], color: R, seg: 10 }); for (const [x, y] of [[0.17, 0.3], [0.25, 0.23]]) b.sphere({ r: 0.028, at: [s * x, y, 0.0], color: L, seg: 8 }); } },
        head(b) { for (const s of [-1, 1]) b.tube({ path: [[s * 0.09, -0.02, 0.09], [s * 0.115, 0.08, 0.11], [s * 0.11, 0.17, 0.1]], radius: [0.036, 0.028, 0.034], color: R, seg: 10 }); b.push([0, 0.3, 0.02], [-0.14, 0, 0.1]); b.cylinder({ r: 0.15, r2: 0.165, h: 0.09, at: [0, 0.03, 0], color: N, seg: 24 }); b.sphere({ rx: 0.23, ry: 0.065, rz: 0.22, at: [0, 0.095, 0], color: '#f7f1e2', seg: 24 }); b.torus({ r: 0.158, tube: 0.016, at: [0, 0.055, 0], color: G, gloss: 0.8, seg: 24, sides: 8 }); b.sphere({ rx: 0.16, ry: 0.02, rz: 0.1, at: [0, -0.005, 0.12], rot: [0.25, 0, 0], color: '#17263a', gloss: 0.7, seg: 18 }); b.sphere({ rx: 0.04, ry: 0.045, rz: 0.02, at: [0, 0.06, 0.165], color: G, gloss: 0.8, seg: 10 }); b.pop(); },
        eyes: { x: 0.112, y: 0.2, z: 0.125, r: 0.073, iris: '#2a8f62', turn: 0.08 }, mouth: { parent: 'body', y: 0.125, z: 0.248, w: 0.085, d: 0.035 }, brow: { y: 0.078, w: 0.055, color: '#7a2413', tilt: 0.35 },
        rest: [-1.0, 0.75, -1.25], arm: { at: [0.29, 0.14, 0.08], len: 0.16, up: limb(0.16, 0.05, 0.05, R), low(b) { limb(0.08, 0.05, 0.05, R)(b); b.push([0, -0.16, 0.02]); b.sphere({ rx: 0.1, ry: 0.13, rz: 0.075, color: R, color2: '#ff7f45', seg: 18 }); b.tube({ path: [[0.05, -0.08, 0], [0.09, -0.18, 0], [0.03, -0.27, 0.01]], radius: [0.058, 0.045, 0.01], color: R, seg: 10 }); b.tube({ path: [[-0.05, -0.08, 0], [-0.08, -0.16, 0], [-0.035, -0.23, 0.01]], radius: [0.045, 0.034, 0.008], color: L, seg: 10 }); b.pop(); } },
        leg: { at: [0.13, 0.02, 0.05], len: 0.13, up: limb(0.13, 0.05, 0.04, R), low(b) { b.tube({ path: [[0, 0, 0], [0.01, -0.1, 0.02], [0, -0.15, 0.06]], radius: [0.042, 0.036, 0.018], color: R, color2: '#ff7f45', seg: 10 }); } },
      };
    } },
    mango: { name: { en: 'Mango', ro: 'Mango' }, desc: { en: 'Mongoose mechanic. Builds it, races it, blames you.', ro: 'Mangustă mecanic. Construiește, gonește, dă vina pe tine.' }, color: '#d98a3d', accent: '#2c8f8a', height: 1.19, stats: { speed: 4, power: 3, handling: 4 }, build() {
      const O = '#d98a3d', C = '#fff0d2', D = '#6b3f28', V = '#2c8f8a';
      return {
        hip: 0.4, neck: [0, 0.46, 0.03],
        body(b) { b.lathe({ profile: [[0, -0.1], [0.13, -0.08], [0.18, 0.03], [0.165, 0.2], [0.16, 0.34], [0.1, 0.48], [0, 0.5]], color: O, seg: 24, colorAt: (p, n) => n[2] > 0.55 ? C : O }); b.lathe({ profile: [[0.182, 0.06], [0.186, 0.12], [0.186, 0.32], [0.15, 0.42]], color: V, seg: 24 }); b.sphere({ rx: 0.075, ry: 0.19, rz: 0.05, at: [0, 0.24, 0.155], color: C, seg: 14 }); for (const s of [-1, 1]) b.sphere({ r: 0.018, at: [s * 0.095, 0.2, 0.17], color: '#ffcb45', gloss: 0.8, seg: 8 }); b.torus({ r: 0.155, tube: 0.03, at: [0, 0.4, 0], color: '#247570', seg: 22, sides: 8 }); },
        head(b) { b.sphere({ rx: 0.19, ry: 0.175, rz: 0.195, at: [0, 0.13, 0], color: O, seg: 26 }); b.lathe({ profile: [[0.12, 0], [0.09, 0.09], [0.05, 0.16], [0, 0.185]], at: [0, 0.075, 0.12], rot: [1.45, 0, 0], color: C, seg: 18 }); b.sphere({ rx: 0.036, ry: 0.028, rz: 0.028, at: [0, 0.112, 0.295], color: INK, gloss: 0.9, seg: 12 }); for (const s of [-1, 1]) { b.sphere({ rx: 0.075, ry: 0.08, rz: 0.035, at: [s * 0.155, 0.255, -0.04], rot: [0, s * 0.3, 0], color: O, seg: 16 }); b.sphere({ rx: 0.048, ry: 0.052, rz: 0.02, at: [s * 0.158, 0.255, -0.013], rot: [0, s * 0.3, 0], color: '#f3b48a', seg: 12 }); b.sphere({ rx: 0.075, ry: 0.055, rz: 0.03, at: [s * 0.095, 0.155, 0.155], rot: [0, s * 0.5, -s * 0.2], color: D, seg: 14 }); b.torus({ r: 0.062, tube: 0.016, at: [s * 0.075, 0.278, 0.105], rot: [0.75, s * 0.2, 0], color: '#5a4238', seg: 16, sides: 8 }); b.sphere({ rx: 0.055, ry: 0.016, rz: 0.055, at: [s * 0.075, 0.278, 0.105], rot: [0.75, s * 0.2, 0], color: '#ffe27a', gloss: 1, seg: 12 }); } b.torus({ r: 0.176, tube: 0.017, at: [0, 0.225, -0.01], rot: [0.25, 0, 0], color: '#5a4238', seg: 24, sides: 6 }); },
        eyes: { x: 0.088, y: 0.16, z: 0.16, r: 0.052, iris: '#d8641e', turn: 0.35 }, mouth: { y: 0.03, z: 0.215, w: 0.055, d: 0.03 }, brow: { y: 0.068, w: 0.042, color: D },
        arm: { at: [0.165, 0.37, 0.01], len: 0.19, up(b) { limb(0.19, 0.056, 0.045, O)(b); b.sphere({ r: 0.072, at: [0, 0, 0], color: V, seg: 14 }); }, low(b) { limb(0.16, 0.045, 0.04, O)(b); b.sphere({ rx: 0.056, ry: 0.06, rz: 0.06, at: [0, -0.19, 0.01], color: D, seg: 12 }); } },
        leg: { at: [0.095, -0.03, 0], len: 0.17, up: limb(0.17, 0.08, 0.055, O), low(b) { limb(0.15, 0.055, 0.045, O)(b); b.sphere({ rx: 0.065, ry: 0.045, rz: 0.11, at: [0, -0.165, 0.045], color: D, seg: 14 }); } },
        tail: { at: [0, 0.0, -0.14], build(b) { const p = [[0, 0, 0.03], [0, -0.04, -0.16], [0, 0.06, -0.33], [0, 0.26, -0.42], [0, 0.46, -0.38], [0, 0.56, -0.28]], r = [0.05, 0.07, 0.085, 0.085, 0.07, 0.03]; b.tube({ path: p, radius: r, color: O, seg: 14, steps: 6, colorAt: q => Math.floor((q[1] - q[2]) * 9 + 20) % 2 ? D : O }); } },
      };
    } },
    tilly: { name: { en: 'Tilly', ro: 'Tili' }, desc: { en: 'Bookish turtle. Slow start, brilliant finish.', ro: 'Țestoasă studioasă. Start lent, final strălucit.' }, color: '#5fc3a0', accent: '#c67a2e', height: 1.04, stats: { speed: 2, power: 4, handling: 5 }, build() {
      const G = '#5fc3a0', S = '#a8632a', L = '#ffe7b0', D = '#3a9a80', F = '#ff5f7a';
      return {
        hip: 0.26, neck: [0, 0.42, 0.06],
        body(b) { b.sphere({ rx: 0.275, ry: 0.315, rz: 0.17, at: [0, 0.175, 0.025], color: L, seg: 28 }); for (const y of [0.04, 0.16, 0.28]) b.tube({ path: [[-0.15, y, 0.16], [0, y - 0.012, 0.193], [0.15, y, 0.16]], radius: 0.006, color: '#e2b36c', seg: 6 }); b.sphere({ rx: 0.31, ry: 0.35, rz: 0.24, at: [0, 0.19, -0.07], top: 1, color: S, seg: 28, gloss: 0.25, colorAt: q => q[2] > -0.02 ? '#e0a04a' : S }); b.torus({ r: 0.3, tube: 0.045, at: [0, 0.19, -0.03], rot: [1.5708, 0, 0], scale: [1, 1, 1.14], color: '#e0a04a', seg: 32, sides: 10 }); for (const [x, y] of [[0, 0.2], [0.15, 0.32], [-0.15, 0.32], [0.15, 0.08], [-0.15, 0.08], [0, 0.42], [0, -0.03]]) { const k = Math.sqrt(Math.max(0.05, 1 - (x / 0.31) ** 2 - ((y - 0.19) / 0.35) ** 2)), n = v3.norm([x / 0.096, (y - 0.19) / 0.1225, -k / 0.24]); b.cylinder({ r: 0.085, r2: 0.066, h: 0.03, seg: 6, at: [x, y, -0.07 - k * 0.24], rot: [-Math.acos(clamp(n[1], -1, 1)), Math.atan2(-n[0], -n[2]), 0], color: '#d18a3a', flat: true }); } },
        head(b) { b.sphere({ rx: 0.2, ry: 0.19, rz: 0.2, at: [0, 0.14, 0.02], color: G, seg: 26 }); b.sphere({ rx: 0.14, ry: 0.085, rz: 0.12, at: [0, 0.07, 0.13], color: '#8fdcbb', seg: 18 }); b.lathe({ profile: [[0.085, -0.12], [0.08, 0.05]], color: G, seg: 14 }); for (const s of [-1, 1]) { b.torus({ r: 0.088, tube: 0.014, at: [s * 0.095, 0.175, 0.215], rot: [1.5708, 0, -s * 0.2], color: '#ffcf3f', gloss: 0.7, seg: 24, sides: 8 }); b.tube({ path: [[s * 0.18, 0.18, 0.18], [s * 0.21, 0.185, 0.0]], radius: 0.01, color: '#ffcf3f', seg: 6 }); b.sphere({ r: 0.01, at: [s * 0.025, 0.098, 0.247], color: D, seg: 6 }); b.sphere({ rx: 0.035, ry: 0.022, rz: 0.012, at: [s * 0.125, 0.065, 0.185], rot: [0, s * 0.6, 0], color: '#ff9f8a', seg: 8 }); } b.tube({ path: [[-0.02, 0.18, 0.225], [0.02, 0.18, 0.225]], radius: 0.011, color: '#ffcf3f', seg: 6 }); flower(b, [0.155, 0.28, 0.03], [0.35, 0, -0.75], 0.1, F); },
        eyes: { x: 0.09, y: 0.175, z: 0.16, r: 0.062, iris: '#9a5a24', turn: 0.2 }, mouth: { y: 0.05, z: 0.242, w: 0.06, d: 0.028 }, brow: { y: 0.115, w: 0.045, color: D },
        arm: { at: [0.22, 0.31, 0.03], len: 0.14, up: limb(0.14, 0.055, 0.055, G), low(b) { b.sphere({ rx: 0.04, ry: 0.13, rz: 0.075, at: [0.0, -0.09, 0], color: G, color2: '#7dd3b4', seg: 14 }); for (const [y, z] of [[-0.05, 0.02], [-0.11, -0.02], [-0.16, 0.02]]) b.sphere({ rx: 0.012, ry: 0.022, rz: 0.022, at: [0.035, y, z], color: D, seg: 8 }); } },
        leg: { at: [0.12, -0.05, 0.02], len: 0.1, up: limb(0.1, 0.085, 0.07, G), low(b) { b.sphere({ rx: 0.08, ry: 0.06, rz: 0.125, at: [0, -0.055, 0.045], color: G, seg: 14 }); for (const x of [-0.045, 0, 0.045]) b.sphere({ r: 0.018, at: [x, -0.075, 0.155], color: L, seg: 8 }); } },
        tail: { at: [0, -0.09, -0.2], build(b) { b.cone({ r: 0.05, h: 0.15, seg: 10, rot: [-1.9, 0, 0], at: [0, 0, -0.05], color: G }); } },
      };
    } },
    pueo: { name: { en: 'Professor Pueo', ro: 'Profesorul Pueo' }, desc: { en: 'Night-owl inventor. Has a theory about everything.', ro: 'Bufniță inventatoare. Are o teorie despre orice.' }, color: '#a9805a', accent: '#26486b', height: 1.4, stats: { speed: 3, power: 3, handling: 4 }, build() {
      const B = '#a9805a', D = '#6d4c38', C = '#f8e9cd', W = '#fbf6ea', N = '#26486b';
      return {
        hip: 0.3, neck: [0, 0.62, 0.02],
        body(b) { b.lathe({ profile: [[0, -0.12], [0.18, -0.09], [0.27, 0.06], [0.29, 0.24], [0.25, 0.44], [0.18, 0.6], [0, 0.68]], color: C, seg: 26 }); for (let r = 0; r < 3; r++) for (let i = -1; i <= 1; i++) b.sphere({ rx: 0.03, ry: 0.022, rz: 0.015, at: [i * 0.075 + (r % 2) * 0.035, 0.08 + r * 0.1, 0.272 - Math.abs(i) * 0.012 - (r === 0 ? 0.008 : 0)], color: B, seg: 8 }); b.grid(26, 8, (u, v) => { const a = 0.52 + u * (TAU - 1.04), y = lerp(-0.13, 0.58, v), q = [[-0.13, 0.27], [0.06, 0.31], [0.24, 0.315], [0.44, 0.27], [0.58, 0.2]]; let k = 0; while (k < 3 && y > q[k + 1][0]) k++; const t = (y - q[k][0]) / (q[k + 1][0] - q[k][0]), R = lerp(q[k][1], q[k + 1][1], t); return { p: [Math.sin(a) * R, y, Math.cos(a) * R], n: [Math.sin(a), 0.1, Math.cos(a)] }; }, { color: W }); for (const s of [-1, 1]) { b.tube({ path: [[s * 0.137, -0.13, 0.236], [s * 0.157, 0.24, 0.274], [s * 0.1, 0.57, 0.175]], radius: [0.02, 0.022, 0.028], color: W, seg: 8 }); b.cone({ r: 0.055, h: 0.11, seg: 12, at: [s * 0.055, 0.55, 0.235], rot: [0, 0, s * 1.5708], scale: [1, 1, 0.5], color: N }); } b.sphere({ r: 0.028, at: [0, 0.55, 0.25], color: '#ffcb45', seg: 10 }); },
        head(b) { b.sphere({ rx: 0.265, ry: 0.235, rz: 0.225, at: [0, 0.15, 0], color: B, seg: 28 }); for (const s of [-1, 1]) { b.sphere({ rx: 0.125, ry: 0.13, rz: 0.05, at: [s * 0.1, 0.155, 0.175], rot: [0, s * 0.3, 0], color: C, seg: 20 }); b.tube({ path: [[s * 0.15, 0.31, 0.03], [s * 0.21, 0.4, 0.02], [s * 0.255, 0.47, -0.02]], radius: [0.06, 0.042, 0.008], color: D, seg: 10 }); b.tube({ path: [[s * 0.03, 0.235, 0.225], [s * 0.12, 0.29, 0.2], [s * 0.215, 0.3, 0.12]], radius: [0.018, 0.034, 0.012], color: D, seg: 8 }); } b.tube({ path: [[0, 0.15, 0.225], [0, 0.11, 0.275], [0, 0.055, 0.265]], radius: [0.03, 0.036, 0.008], color: '#f0a23c', gloss: 0.5, seg: 10 }); for (const [x, y] of [[0, 0.36], [0.07, 0.345], [-0.07, 0.345]]) b.sphere({ rx: 0.03, ry: 0.02, rz: 0.03, at: [x, y, 0.07], color: D, seg: 8 }); },
        eyes: { x: 0.1, y: 0.165, z: 0.208, r: 0.076, iris: '#ffb521', turn: 0.22 },
        arm: { at: [0.26, 0.46, 0], len: 0.2, up(b) { b.sphere({ rx: 0.07, ry: 0.15, rz: 0.105, at: [0.0, -0.1, 0], color: W, seg: 16 }); }, low(b) { b.sphere({ rx: 0.062, ry: 0.11, rz: 0.09, at: [0, -0.06, 0], color: W, seg: 14 }); for (let i = 0; i < 3; i++) b.sphere({ rx: 0.022, ry: 0.1, rz: 0.036, at: [0, -0.19 + i * 0.01, 0.045 - i * 0.045], color: i % 2 ? B : D, seg: 10 }); } },
        leg: { at: [0.11, -0.06, 0.02], len: 0.09, up: limb(0.09, 0.075, 0.05, C), low(b) { limb(0.1, 0.045, 0.036, '#f0a23c')(b); for (const a of [-0.5, 0, 0.5]) b.tube({ path: [[0, -0.115, 0], [Math.sin(a) * 0.13, -0.125, Math.cos(a) * 0.14]], radius: [0.032, 0.02], color: '#f0a23c', seg: 8 }); } },
        tail: { at: [0, -0.02, -0.25], build(b) { for (const a of [-0.25, 0, 0.25]) b.sphere({ rx: 0.06, ry: 0.02, rz: 0.14, at: [Math.sin(-a) * 0.15, -0.06, -0.07], rot: [0.5, a, 0], color: a ? B : D, seg: 10 }); } },
      };
    } },
  };
  Object.assign(DEFS, defs);
  const ids = Object.keys(DEFS), cache = {};

  function parts(id) { // geometry is shared by every copy of a character
    if (cache[id]) return cache[id];
    const d = DEFS[id].build(), g = f => Kit.gl.geometry(f), e = d.eyes, m = d.mouth, w = d.brow;
    const mirrored = f => b => { b.push([0, 0, 0], [0, 0, 0], [-1, 1, 1]); f(b); b.pop(); };
    const out = { d, body: g(d.body), head: g(d.head), armL: g(d.arm.up), armR: g(mirrored(d.arm.up)), foreL: g(d.arm.low), foreR: g(mirrored(d.arm.low)), legL: g(d.leg.up), legR: g(mirrored(d.leg.up)), shinL: g(d.leg.lowL || d.leg.low), shinR: g(mirrored(d.leg.low)) };
    if (e.make) { out.eyeL = g(e.make(1)); out.eyeR = g(e.make(-1)); } else { out.eyeL = g(e.custom || eye(e.r, e.iris, { white: e.white, look: -0.12 })); out.eyeR = g(e.custom || eye(e.r, e.iris, { white: e.white, look: 0.12 })); }
    if (d.extras) { out.extras = {}; for (const k in d.extras) out.extras[k] = g(d.extras[k].build); }
    if (d.tail) out.tail = g(d.tail.build);
    if (m && m.make) for (const k in m.make) out[k] = g(m.make[k]);
    else if (m) { out.smile = g(b => { b.emissive(m.glow || 0); smile(m.w, m.d, m.t, m.color)(b); }); out.frown = g(b => { b.emissive(m.glow || 0); b.push([0, m.d * 0.6, 0], [0, 0, 0], [1, -1, 1]); smile(m.w * 0.8, m.d, m.t, m.color)(b); b.pop(); }); out.open = g(openMouth(m.w * 0.8, m.w * 0.62)); }
    if (w) out.brow = g(b => b.tube({ path: [[-w.w, 0, 0], [0, w.w * 0.22, w.w * 0.14], [w.w, 0, 0]], radius: [(w.t || 0.013) * 0.7, w.t || 0.013, (w.t || 0.013) * 0.7], color: w.color, seg: 6, steps: 3 }));
    return (cache[id] = out);
  }

  // target pose: part -> [rx, ry, rz], plus y / lean / squash of the whole body
  const S = Math.sin, both = (P, part, x, z, y = 0) => { P[part + 'L'] = [x, y, z]; P[part + 'R'] = [x, -y, -z]; };
  const POSES = {
    idle(P, t) { both(P, 'arm', 0.05, 0.28 + S(t * 2) * 0.03); both(P, 'fore', -0.35, 0); P.body = [S(t * 2) * 0.015, 0, 0]; P.head = [S(t * 2 + 1) * 0.03, S(t * 0.7) * 0.14, 0]; P.squash = S(t * 2) * 0.012; },
    walk(P, t, s) { const w = t * 9 * s; P.armL = [S(w) * 0.55, 0, 0.18]; P.armR = [-S(w) * 0.55, 0, -0.18]; both(P, 'fore', -0.5, 0); P.legL = [-S(w) * 0.6, 0, 0]; P.legR = [S(w) * 0.6, 0, 0]; P.shinL = [Math.max(0, S(w + 1.2)) * 0.7, 0, 0]; P.shinR = [Math.max(0, -S(w + 1.2)) * 0.7, 0, 0]; P.body = [0.07, S(w) * 0.07, 0]; P.y = Math.abs(S(w)) * 0.03; },
    run(P, t, s) { const w = t * 13 * s; P.armL = [S(w) * 1.05, 0, 0.22]; P.armR = [-S(w) * 1.05, 0, -0.22]; both(P, 'fore', -1.35, 0); P.legL = [-S(w) * 1.0 - 0.1, 0, 0]; P.legR = [S(w) * 1.0 - 0.1, 0, 0]; P.shinL = [0.25 + Math.max(0, S(w + 1.3)) * 1.25, 0, 0]; P.shinR = [0.25 + Math.max(0, -S(w + 1.3)) * 1.25, 0, 0]; P.body = [0.24, S(w) * 0.12, 0]; P.head = [-0.16, -S(w) * 0.08, 0]; P.y = Math.abs(S(w)) * 0.07; P.squash = S(w * 2) * 0.03; },
    sit(P, t) { both(P, 'leg', -1.45, 0.16); both(P, 'shin', 0.35, 0); both(P, 'arm', -0.35, 0.22); both(P, 'fore', -0.6, 0); P.head = [S(t * 2) * 0.02, S(t * 0.8) * 0.1, 0]; P.squash = S(t * 2) * 0.01; },
    drive(P, t, s, a) { const k = clamp(a.steer || 0, -1, 1); both(P, 'leg', -1.45, 0.16); both(P, 'shin', 0.35, 0); P.armL = [-1.12 - k * 0.32, 0, -0.1]; P.armR = [-1.12 + k * 0.32, 0, 0.1]; both(P, 'fore', -0.45, 0); P.body = [0.05, 0, k * 0.13]; P.head = [S(t * 9) * 0.012, -k * 0.38, k * 0.09]; },
    jump(P) { both(P, 'arm', -2.5, 0.45); both(P, 'fore', -0.3, 0); P.legL = [-0.75, 0, 0]; P.legR = [0.35, 0, 0]; P.shinL = [1.1, 0, 0]; P.shinR = [0.6, 0, 0]; P.head = [-0.22, 0, 0]; P.squash = 0.06; },
    ready(P, t) { both(P, 'arm', -0.55, 0.75); both(P, 'fore', -0.7, 0); both(P, 'leg', -0.45, 0.22); both(P, 'shin', 0.75, 0); P.body = [0.22, 0, S(t * 5) * 0.06]; P.head = [-0.2, 0, 0]; P.y = -0.045 + Math.abs(S(t * 5)) * 0.02; },
    dive(P) { both(P, 'arm', -2.95, 0.2); both(P, 'fore', -0.08, 0); P.legL = [0.3, 0, 0.1]; P.legR = [0.05, 0, -0.1]; P.shinL = [0.5, 0, 0]; P.shinR = [0.25, 0, 0]; P.head = [-0.35, 0, 0]; },
    kick(P, t, s, a) { const k = clamp((a.time || 0) / 0.42), w = k < 0.4 ? k / 0.4 : 1, f = k < 0.4 ? 0 : Kit.ease.outCubic((k - 0.4) / 0.6); P.legR = [w * 1.0 - f * 2.3, 0, 0]; P.shinR = [w * 1.3 - f * 1.25, 0, 0]; P.legL = [0.12, 0, 0]; P.shinL = [0.2, 0, 0]; P.armL = [-0.9 * w + f * 0.5, 0, 0.8]; P.armR = [0.8 * w - f * 0.4, 0, -0.7]; P.body = [-0.12 - f * 0.14 + w * 0.1, -0.35 * w + f * 0.7, 0]; P.fast = true; },
    cheer(P, t) { const h = Math.abs(S(t * 7)); both(P, 'arm', -2.75, 0.4 + S(t * 14) * 0.14); both(P, 'fore', -0.25, 0); both(P, 'leg', -0.2 * h, 0.12); both(P, 'shin', 0.4 * h, 0); P.y = h * 0.16; P.head = [-0.16, 0, S(t * 7) * 0.1]; P.squash = h * 0.05 - 0.02; },
    wave(P, t) { POSES.idle(P, t); P.armR = [-2.7, 0, -0.45 + S(t * 9) * 0.28]; P.foreR = [-0.25, 0, -S(t * 9) * 0.35]; P.head = [0, 0, 0.12]; },
    sad(P, t) { both(P, 'arm', -0.12, 0.08); both(P, 'fore', -0.1, 0); P.body = [0.26, 0, 0]; P.head = [0.42 + S(t * 1.5) * 0.03, S(t * 1.2) * 0.12, 0]; P.squash = -0.03; },
    hit(P, t) { both(P, 'arm', -1.3, 1.1); both(P, 'fore', -0.5, 0); P.legL = [-0.7, 0, 0.2]; P.legR = [-0.4, 0, -0.2]; P.body = [-0.35, 0, S(t * 22) * 0.12]; P.head = [-0.2, 0, S(t * 22 + 1) * 0.22]; P.fast = true; },
    dance(P, t) { const w = t * 6; P.armL = [-1.4 + S(w) * 0.25, 0, 0.9 + S(w) * 0.3]; P.armR = [-1.4 - S(w) * 0.25, 0, -0.9 + S(w) * 0.3]; both(P, 'fore', -0.4, 0); P.body = [0, S(w) * 0.25, S(w) * 0.16]; P.head = [0, -S(w) * 0.2, -S(w) * 0.16]; P.legL = [-Math.max(0, S(w)) * 0.35, 0, 0.1]; P.legR = [-Math.max(0, -S(w)) * 0.35, 0, -0.1]; P.y = Math.abs(S(w)) * 0.04; },
  };
  const FACE = { drive: 'happy', cheer: 'open', dance: 'open', jump: 'open', wave: 'open', sad: 'sad', hit: 'wow', kick: 'focus', ready: 'focus', dive: 'open' };
  const RESTED = new Set(['idle', 'walk', 'run', 'sad', 'ready', 'sit']); // characters whose arms are too long to hang
  const JOINTS = ['body', 'head', 'armL', 'armR', 'foreL', 'foreR', 'legL', 'legR', 'shinL', 'shinR'];

  function create(id, o = {}) {
    if (!DEFS[id]) { Kit.reportError('chars3d', new Error('unknown character: ' + id)); id = 'kimo'; }
    const G = parts(id), d = G.d, D = DEFS[id], N = (g, name, at) => new Node3D(g, { name, at });
    const root = new Node3D(null, { name: id }), rig = N(null, 'rig', [0, d.hip, 0]); root.add(rig);
    const p = { rig, body: N(G.body, 'body', [0, 0, 0]), head: N(G.head, 'head', d.neck) };
    rig.add(p.body); p.body.add(p.head);
    for (const [s, k] of [['L', 1], ['R', -1]]) {
      p['arm' + s] = p.body.add(N(G['arm' + s], 'arm' + s, [d.arm.at[0] * k, d.arm.at[1], d.arm.at[2]])); p['fore' + s] = p['arm' + s].add(N(G['fore' + s], 'fore' + s, [0, -d.arm.len, 0]));
      p['leg' + s] = rig.add(N(G['leg' + s], 'leg' + s, [d.leg.at[0] * k, d.leg.at[1], d.leg.at[2]])); p['shin' + s] = p['leg' + s].add(N(G['shin' + s], 'shin' + s, [0, -d.leg.len, 0]));
      const e = p['eye' + s] = p.head.add(N(G['eye' + s], 'eye' + s, [d.eyes.x * k, d.eyes.y, d.eyes.z])); e.rotation.y = (d.eyes.turn || 0) * k;
      if (G.brow) { const w = p['brow' + s] = p.head.add(N(G.brow, 'brow' + s, [d.eyes.x * k, d.eyes.y + d.brow.y, d.eyes.z + (d.brow.z === undefined ? d.eyes.r * 0.45 : d.brow.z)])); w.rotation.y = (d.brow.turn === undefined ? d.eyes.turn || 0 : d.brow.turn) * k; }
    }
    if (G.tail) p.tail = p.body.add(N(G.tail, 'tail', d.tail.at));
    if (d.mouth) { const host = d.mouth.parent === 'body' ? p.body : p.head; for (const m of ['smile', 'frown', 'open']) p[m] = host.add(N(G[m], m, [0, d.mouth.y, d.mouth.z])); }
    if (d.extras) for (const k in d.extras) { const q = d.extras[k]; p[k] = p[q.on].add(N(G.extras[k], k, q.at)); if (o.outline !== false && !q.plain) p[k].outline = true; if (q.plain) p[k].castShadow = false; }
    // small parts are too thin to matter in the shadow map
    for (const k of ['eyeL', 'eyeR', 'browL', 'browR', 'smile', 'frown', 'open']) if (p[k]) p[k].castShadow = false;
    if (o.outline !== false) for (const k of [...JOINTS, 'tail']) if (p[k]) p[k].outline = true;

    let t = Math.random() * 10, blink = 1 + Math.random() * 3, animTime = 0, first = true;
    const C = {
      id, root, parts: p, height: D.height, color: D.color, accent: D.accent, name: D.name, anim: 'idle', speed: 1, steer: 0, face: 'auto', look: null,
      // anims: see KIT.md. Restarts one-shot moves such as kick
      play(name, opt = {}) { if (!POSES[name]) return C; if (C.anim !== name || opt.restart) animTime = 0; C.anim = name; if (opt.speed !== undefined) C.speed = opt.speed; return C; },
      setFace(f) { C.face = f; return C; },
      snap() { first = true; C.update(0); return C; },
      update(dt) {
        t += dt; animTime += dt;
        const P = {}; (d.moves && d.moves[C.anim] || POSES[C.anim])(P, t, C.speed, { steer: C.steer, time: animTime });
        if (d.rest && RESTED.has(C.anim)) for (const [s, g] of [['L', 1], ['R', -1]]) if (!(C.anim === 'wave' && s === 'R')) { P['arm' + s][0] += d.rest[0]; P['arm' + s][2] += d.rest[1] * g; P['fore' + s][0] += d.rest[2]; }
        const k = first ? 1 : 1 - Math.exp(-(P.fast ? 34 : 15) * dt); first = false;
        for (const j of JOINTS) { const r = p[j].rotation, q = P[j] || [0, 0, 0]; r.x += (q[0] - r.x) * k; r.y += (q[1] - r.y) * k; r.z += (q[2] - r.z) * k; }
        if (C.look) { p.head.rotation.y += C.look[0] * k; p.head.rotation.x += C.look[1] * k; }
        const sitting = C.anim === 'sit' || C.anim === 'drive', hy = (sitting ? 0.1 : d.hip) + (P.y || 0) * D.height;
        rig.position.y += (hy - rig.position.y) * (k >= 1 ? 1 : Math.min(1, k * 1.6));
        const q = P.squash || 0; p.body.scale.set(1 - q * 0.5, 1 + q, 1 - q * 0.5);
        if (p.tail) { p.tail.rotation.y = S(t * (C.anim === 'run' ? 11 : 3)) * 0.22; p.tail.rotation.x = S(t * 2.3) * 0.06; }
        blink -= dt; if (blink < -0.13) blink = 1.6 + Math.random() * 3.4;
        const f = C.face === 'auto' ? FACE[C.anim] || 'happy' : C.face, eyes = blink < 0 ? 0.1 : f === 'wow' ? 1.18 : f === 'focus' ? 0.82 : f === 'sad' ? 0.78 : 1;
        for (const s of ['L', 'R']) { const e = p['eye' + s]; e.scale.y += (eyes - e.scale.y) * (blink < 0 ? 0.7 : 0.4); if (p['brow' + s]) { const sg = s === 'L' ? 1 : -1, tilt = f === 'focus' || f === 'angry' ? 0.42 : f === 'sad' ? -0.45 : d.brow.tilt || -0.06; p['brow' + s].rotation.z += (tilt * sg - p['brow' + s].rotation.z) * 0.3; p['brow' + s].position.y = d.eyes.y + d.brow.y * (f === 'wow' || f === 'open' ? 1.18 : f === 'focus' ? 0.9 : 1); } }
        if (p.smile) { p.smile.visible = f === 'happy'; p.frown.visible = f === 'sad' || f === 'focus' || f === 'angry'; p.open.visible = f === 'open' || f === 'wow'; }
        if (d.live) d.live(p, { t, f, k, anim: C.anim });
        return C;
      },
      flash(amount, color) { root.setAll('flash', amount); if (color) root.setAll('flashColor', parseColor(color)); return C; },
    };
    if (o.scale) root.scale.set(o.scale); if (o.at) root.position.set(o.at);
    if (o.anim) C.play(o.anim);
    return C.snap();
  }

  // ---- 2D portraits rendered once with a shared offscreen renderer
  const shots = {}; let rend = null, idle = 0;
  function portrait(id, o = {}) {
    const size = Math.round((o.size || 160) * (o.dpr || Kit.view.dpr)), pose = o.pose || 'idle', angle = o.angle === undefined ? 0.42 : o.angle, crop = o.crop || 'full', key = [id, size, pose, angle, crop, o.bg || ''].join('|');
    let img = shots[key];
    if (!img) {
      img = shots[key] = doc.createElement('canvas'); img.width = img.height = size;
      const x = img.getContext('2d'), D = DEFS[id] || DEFS.kimo;
      if (o.bg) { x.fillStyle = o.bg; x.fillRect(0, 0, size, size); }
      try {
        if (rend && (rend.lost || rend.gl.isContextLost())) rend = null;
        rend = rend || createRenderer({ width: 512, height: 512, dpr: 1, alpha: true, silent: true, adaptive: false, shadowSize: 1024, preserve: true });
        if (!rend) throw new Error('no webgl');
        const s = Kit.gl.scene('day', { shadowRadius: 2.2, outlineWidth: 3, sunDir: [0.5, 0.8, 0.75], ambient: 0.62, sunIntensity: 1.15 }); s.noSky = true;
        const c = create(id, { anim: pose }); c.root.rotation.y = angle; c.parts.eyeL.scale.y = c.parts.eyeR.scale.y = 1; s.add(c.root); c.root.setAll('fog', false);
        const H = D.height, y = crop === 'head' ? H * (D.face ? D.face[0] : 0.74) : H * (pose === 'sit' || pose === 'drive' ? 0.34 : D.wide ? 0.44 : D.frame ? D.frame[0] : 0.5), dist = crop === 'head' ? H * (D.face ? D.face[1] : 1.75) * (D.wide ? 1.2 : 1) : H * 2.62 * (D.wide || D.frame && D.frame[1] || 1);
        rend.render(s, Kit.gl.camera({ pos: [0, y + H * 0.22, dist], target: [0, y, 0], fov: 24, near: 0.05, far: 40 }), { time: 1 });
        x.imageSmoothingQuality = 'high'; x.drawImage(rend.el, 0, 0, size, size);
      } catch (e) {
        x.fillStyle = D.color; x.beginPath(); x.arc(size / 2, size / 2, size * 0.42, 0, TAU); x.fill(); Kit.draw.text(x, D.name.en[0], size / 2, size / 2, { size: size * 0.5, align: 'center', baseline: 'middle', color: '#fff' });
      }
      clearTimeout(idle); idle = setTimeout(() => { if (rend) { rend.destroy(); rend = null; } }, 4000);
    }
    const c = doc.createElement('canvas'); c.width = c.height = size; c.style.width = c.style.height = (o.size || 160) + 'px'; c.getContext('2d').drawImage(img, 0, 0); c.setAttribute('aria-hidden', 'true');
    return c;
  }
  return { ids, create, portrait, anims: Object.keys(POSES), faces: ['auto', 'happy', 'open', 'sad', 'focus', 'angry', 'wow'], info: id => { const D = DEFS[id]; return D && { id, name: D.name, desc: D.desc, color: D.color, accent: D.accent, height: D.height, stats: D.stats }; } };
})();
})(window);
