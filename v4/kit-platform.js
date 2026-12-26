/* Ohana Arcade V4 - platformer logic. Load after kit.js; adds Kit.platform. No rendering, no randomness.
   Units: tiles and seconds, y down. Every body: x = centre, y = bottom (feet), w, h. Contract: KIT.md section 15 */
(function () {
'use strict';
const E = 1e-4, SUB = 0.2; // skin, longest move per collision substep
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, sign = v => v > 0 ? 1 : v < 0 ? -1 : 0;
const toward = (v, t, d) => v < t ? Math.min(v + d, t) : Math.max(v - d, t);
const P = {};
Kit.platform = P;

// ---------------------------------------------------------------- tiles
// slope: surface height above the tile's bottom at its left and right edge
P.TILES = {
  empty: {}, solid: { solid: true }, oneWay: { oneWay: true },
  slopeUp: { slope: [0, 1] }, slopeDown: { slope: [1, 0] },
  slopeUpLow: { slope: [0, 0.5] }, slopeUpHigh: { slope: [0.5, 1] }, slopeDownHigh: { slope: [1, 0.5] }, slopeDownLow: { slope: [0.5, 0] },
  ladder: { ladder: true }, water: { water: true }, hazard: { hazard: true }, spikes: { solid: true, hazard: true },
  conveyorLeft: { solid: true, conveyor: -3 }, conveyorRight: { solid: true, conveyor: 3 }, ice: { solid: true, friction: 0.15 },
  spring: { solid: true, spring: 6 }, breakable: { solid: true, breakable: true }, bump: { solid: true, bump: true },
};
P.LEGEND = {
  '.': 'empty', ' ': 'empty', '#': 'solid', '=': 'oneWay', '/': 'slopeUp', '\\': 'slopeDown', '1': 'slopeUpLow', '2': 'slopeUpHigh', '3': 'slopeDownHigh', '4': 'slopeDownLow',
  'H': 'ladder', '~': 'water', '^': 'hazard', 'X': 'spikes', '<': 'conveyorLeft', '>': 'conveyorRight', 'I': 'ice', 'S': 'spring', 'B': 'breakable', '?': 'bump',
};

P.map = (rows, o = {}) => {
  if (typeof rows === 'string') rows = rows.replace(/^\n|\n\s*$/g, '').split('\n');
  const legend = Object.assign({}, P.LEGEND, o.legend), defs = [], byName = {}, byChar = {};
  const define = (name, d) => { const n = Object.assign({ solid: false, oneWay: false, slope: null, ladder: false, water: false, hazard: false, conveyor: 0, friction: 1, spring: 0, breakable: false, bump: false }, d, { id: defs.length, name }); n.block = n.solid || !!n.slope; defs.push(n); byName[name] = n; return n; };
  for (const k in P.TILES) define(k, P.TILES[k]);
  for (const ch in legend) {
    const v = legend[ch];
    if (typeof v === 'string') { if (!byName[v]) throw new Error('unknown tile ' + v); byChar[ch] = byName[v]; continue; }
    if (v.spawn) { byChar[ch] = v.tile ? byName[v.tile] : byName.empty; continue; }
    byChar[ch] = define(v.name || 'tile ' + ch, Object.assign({}, v.like && P.TILES[v.like], v));
  }
  const h = rows.length, w = rows.reduce((m, r) => Math.max(m, r.length), 0), t = new Uint8Array(w * h), out = Object.assign({ left: 'solid', right: 'solid', top: 'empty', bottom: 'empty' }, o.outside);
  const M = { w, h, legend, spawns: [], version: 0, changes: [] };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = rows[y][x];
    if (c === undefined) continue;
    const d = typeof c === 'number' ? defs[c] : byChar[c];
    if (!d) throw new Error(`unknown character "${c}" at column ${x}, row ${y}`);
    t[y * w + x] = d.id;
    const s = typeof c === 'string' && legend[c];
    if (s && s.spawn) M.spawns.push(Object.assign({}, s, { name: s.spawn, char: c, tx: x, ty: y, x: x + 0.5, y: y + 1 }));
  }
  const first = t.slice(), eL = byName[out.left], eR = byName[out.right], eT = byName[out.top], eB = byName[out.bottom];
  // tile definition at a cell; outside the level it follows `outside`
  M.at = (x, y) => x < 0 ? eL : x >= w ? eR : y < 0 ? eT : y >= h ? eB : defs[t[y * w + x]];
  M.atPoint = (x, y) => M.at(Math.floor(x), Math.floor(y));
  M.named = n => M.spawns.filter(s => s.name === n);
  M.set = (x, y, v) => {
    const d = byName[v] || byChar[v];
    if (!d) throw new Error('unknown tile ' + v);
    if (x < 0 || y < 0 || x >= w || y >= h || t[y * w + x] === d.id) return false;
    t[y * w + x] = d.id; M.version++; M.changes.push([x, y]);
    return true;
  };
  M.reset = () => { for (let i = 0; i < t.length; i++) if (t[i] !== first[i]) { t[i] = first[i]; M.changes.push([i % w, Math.floor(i / w)]); } M.version++; };
  M.takeChanges = () => M.changes.splice(0); // for cached tile drawings
  M.clone = () => { const c = P.map(rows, o); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) c.set(x, y, M.at(x, y).name); c.changes.length = 0; return c; };
  // calls f(def, x, y) for every tile touching a rectangle given by its edges
  M.each = (l, tp, r, b, f) => { for (let y = Math.floor(tp + E); y <= Math.floor(b - E); y++) for (let x = Math.floor(l + E); x <= Math.floor(r - E); x++) f(M.at(x, y), x, y); };
  M.ladderTop = (x, y) => M.at(x, y).ladder && !M.at(x, y - 1).ladder && !M.at(x, y - 1).solid;
  // first solid thing on a segment. o.oneWay also stops on platforms entered from above
  M.ray = (x0, y0, x1, y1, q = {}) => {
    const dx = x1 - x0, dy = y1 - y0, sx = sign(dx), sy = sign(dy);
    let tx = Math.floor(x0), ty = Math.floor(y0), t0 = 0, nx = 0, ny = 0;
    let mx = sx ? ((sx > 0 ? tx + 1 : tx) - x0) / dx : Infinity, my = sy ? ((sy > 0 ? ty + 1 : ty) - y0) / dy : Infinity;
    const ax = sx ? 1 / Math.abs(dx) : Infinity, ay = sy ? 1 / Math.abs(dy) : Infinity;
    const res = (k, a, b) => ({ hit: true, t: k, x: x0 + dx * k, y: y0 + dy * k, tx, ty, nx: a, ny: b, tile: M.at(tx, ty) });
    for (let guard = 0; guard < 4096 && t0 <= 1; guard++) {
      const d = M.at(tx, ty), t1 = Math.min(mx, my, 1);
      if (d.solid || d.oneWay && q.oneWay && ny < 0) return res(t0, nx, ny);
      if (d.slope) { // below the surface = inside
        const f = k => (y0 + dy * k) - (ty + 1 - (d.slope[0] + (d.slope[1] - d.slope[0]) * (x0 + dx * k - tx))), a = f(t0), b = f(t1);
        if (a > E) return res(t0, nx, ny);
        if (b > E) { const g = d.slope[1] - d.slope[0], l = Math.hypot(g, 1); return res(t0 + (t1 - t0) * (-a / (b - a)), -g / l, -1 / l); }
      }
      if (mx < my) { t0 = mx; mx += ax; tx += sx; nx = -sx; ny = 0; } else { t0 = my; my += ay; ty += sy; nx = 0; ny = -sy; }
    }
    return { hit: false, t: 1, x: x1, y: y1, tx: Math.floor(x1), ty: Math.floor(y1), nx: 0, ny: 0, tile: null };
  };
  return M;
};

// ---------------------------------------------------------------- collision
const slopeY = (d, x, tx, ty) => ty + 1 - (d.slope[0] + (d.slope[1] - d.slope[0]) * clamp(x - tx, 0, 1));
const blockers = (W, b) => b.ghost ? [] : W.solids;

function moveX(W, b, dx) {
  if (!dx) return null;
  const M = W.map, dir = dx > 0 ? 1 : -1, hw = b.w / 2, old = b.x, from = old + dir * hw, step = b.ground ? 0.12 : 0.02;
  let nx = old + dx, hit = null;
  const edge = nx + dir * hw, col = Math.floor(edge - dir * E), wall = dir > 0 ? col : col + 1;
  if ((from - wall) * dir <= E) {
    for (let r = Math.floor(b.y - b.h + E); r <= Math.floor(b.y - E); r++) {
      const d = M.at(col, r); if (!d.block) continue;
      const e = d.solid ? 1 : d.slope[dir > 0 ? 0 : 1]; if (e <= 0 || b.y <= r + 1 - e + step) continue;
      const n = M.at(col - dir, r); if (n.slope && n.slope[dir > 0 ? 1 : 0] >= e - 0.01) continue; // the slope leads up to it
      nx = wall - dir * hw; hit = { tx: col, ty: r, tile: d, dir };
      break;
    }
  }
  for (const p of blockers(W, b)) {
    if (p.oneWay || p === b.pusher || p.off || b.y <= p.y - p.h + step || b.y - b.h >= p.y - E) continue;
    const side = p.x - dir * p.w / 2;
    if ((from - side) * dir <= E && (nx + dir * hw - side) * dir > 0) { nx = side - dir * hw; hit = { platform: p, dir }; }
  }
  const y0 = b.y; b.x = nx;
  // walking up: lift the feet onto the slope (or the flat tile a slope ends at)
  const c0 = Math.floor(old), c1 = Math.floor(nx);
  for (let i = 0; i < 2; i++) {
    const r = Math.floor(b.y - E), d = M.at(c1, r);
    if (d.slope) { const s = slopeY(d, nx, c1, r); if (b.y > s && b.y - s < 0.45) b.y = s; }
    else if (d.solid && c1 !== c0 && b.y - r <= Math.abs(dx) + 0.05 && (M.at(c0, r).slope || i)) b.y = r;
  }
  if (b.y < y0 - E && headBlocked(W, b)) { b.y = y0; b.x = old; return hit || { tx: c1, ty: Math.floor(y0 - E), tile: M.at(c1, Math.floor(y0 - E)), dir }; }
  return hit;
}
function headBlocked(W, b) {
  const r = Math.floor(b.y - b.h + E);
  for (let c = Math.floor(b.x - b.w / 2 + E); c <= Math.floor(b.x + b.w / 2 - E); c++) if (W.map.at(c, r).solid) return true;
  return false;
}
function moveY(W, b, dy) {
  if (!dy) return null;
  const M = W.map, l = b.x - b.w / 2, rr = b.x + b.w / 2, c0 = Math.floor(l + E), c1 = Math.floor(rr - E);
  if (dy > 0) {
    const old = b.y, to = old + dy, cx = Math.floor(b.x); let best = Infinity, g = null;
    for (let r = Math.floor(old - 0.3); r <= Math.floor(to + E); r++) {
      const mid = M.at(cx, r);
      if (mid.slope) { const s = slopeY(mid, b.x, cx, r); if (old <= s + 0.06 && to >= s - E && s < best) { best = s; g = { tx: cx, ty: r, tile: mid, slope: mid.slope[1] - mid.slope[0], platform: null }; } }
      if (old > r + 0.002 || to < r) continue;
      for (let c = c0; c <= c1; c++) {
        const d = M.at(c, r), thin = d.oneWay || !d.solid && !b.climbing && b.ladders !== false && M.ladderTop(c, r);
        if (!d.solid && !thin || thin && b.dropT > 0 && Math.abs(b.dropY - r) < 0.01) continue;
        if (c !== cx && mid.slope && mid.slope[c < cx ? 0 : 1] > 0.99) continue; // the centre is on the slope next to it
        if (r < best || r === best && c === cx) { best = r; g = { tx: c, ty: r, tile: d, slope: 0, platform: null, thin }; }
      }
    }
    for (const p of blockers(W, b)) {
      const top = p.y - p.h; if (p.off || p === b.pusher || rr <= p.x - p.w / 2 + E || l >= p.x + p.w / 2 - E) continue;
      if (p.oneWay && b.dropT > 0 && b.dropP === p) continue;
      if (old <= top + 0.01 && to >= top - E && top < best) { best = top; g = { tx: cx, ty: Math.floor(top), tile: null, slope: 0, platform: p, thin: p.oneWay }; }
    }
    if (g) { b.y = best; return g; }
    b.y = to; return null;
  }
  const old = b.y - b.h, to = old + dy, r = Math.floor(to + E); let hit = null;
  if (old >= r + 1 - E) {
    let near = Infinity;
    for (let c = c0; c <= c1; c++) { const d = M.at(c, r), k = Math.abs(c + 0.5 - b.x); if (d.block && k < near) { near = k; hit = { tx: c, ty: r, tile: d, y: r + 1 }; } }
  }
  for (const p of blockers(W, b)) if (!p.oneWay && !p.off && p !== b.pusher && rr > p.x - p.w / 2 + E && l < p.x + p.w / 2 - E && old >= p.y - E && to < p.y && (!hit || p.y > hit.y)) hit = { platform: p, y: p.y };
  b.y = hit ? hit.y + b.h : b.y + dy;
  return hit;
}
// Moves in short substeps, so nothing can be skipped at any speed. Returns {wall, head, ground}
function travel(W, b, dx, dy, onHead) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / SUB)), was = b.ground, out = { wall: null, head: null, ground: null };
  for (let i = 0; i < n; i++) {
    if (!out.wall) out.wall = moveX(W, b, dx / n);
    if (dy < 0 && !out.head) { out.head = moveY(W, b, dy / n); if (out.head && onHead && onHead(out.head)) out.head = null; }
    else if (dy > 0 && !out.ground) out.ground = moveY(W, b, dy / n);
    else if (out.ground && dx) { const g = moveY(W, b, Math.abs(dx / n) + 0.02); if (g) out.ground = g; else { out.ground = null; } }
  }
  if (!out.ground && was && dy >= 0) { // stick to slopes and lifts when walking
    const y = b.y, g = moveY(W, b, Math.abs(dx) * 1.05 + 0.06); if (g) out.ground = g; else b.y = y;
  }
  return out;
}
P.fits = (W, x, y, w, h) => { let ok = true; W.map.each(x - w / 2, y - h, x + w / 2, y, d => { if (d.solid) ok = false; }); return ok; };
P.overlap = (a, b, pad = 0) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 - pad && a.y - a.h < b.y - pad && b.y - b.h < a.y - pad;

// ---------------------------------------------------------------- world
P.world = (map, o = {}) => {
  const on = {}, W = {
    map, gravity: o.gravity || 40, solids: [], bodies: [], players: [], time: 0, steps: 0, timers: [],
    on(type, f) { (on[type] = on[type] || []).push(f); return () => { on[type] = on[type].filter(g => g !== f); }; },
    emit(type, body, data) { const e = Object.assign({ type, body }, data); (on[type] || []).forEach(f => f(e)); (on['*'] || []).forEach(f => f(e)); return e; },
    after(s, f) { W.timers.push({ t: s, f }); },
    // inputs: one {x, y, jump, dash} per player
    step(dt, inputs = []) {
      W.time += dt; W.steps++;
      for (const l of [W.solids, W.players, W.bodies]) for (const b of l) { b.px = b.x; b.py = b.y; }
      for (const t of W.timers.slice()) if ((t.t -= dt) <= 0) { W.timers.splice(W.timers.indexOf(t), 1); t.f(); }
      for (const p of W.solids) p.step(dt);
      W.players.forEach((p, i) => p.step(dt, inputs[i] || NONE));
      for (const b of W.bodies.slice()) if (!b.dead) b.step(dt);
      if (W.bodies.some(b => b.dead)) W.bodies = W.bodies.filter(b => !b.dead);
    },
  };
  return W;
};
const NONE = { x: 0, y: 0, jump: false, dash: false };
// one player's Kit.input as controller input
P.read = (input, p = 0, keys = {}) => ({ x: input.axis('x', p), y: input.axis('y', p), jump: input.down(keys.jump || 'a', p), dash: input.down(keys.dash || 'b', p) });
P.lerp = (b, a) => ({ x: b.px + (b.x - b.px) * a, y: b.py + (b.y - b.py) * a });

// ---------------------------------------------------------------- moving platforms and solids
// o: {x, y (bottom), w, h=0.5, oneWay=true, path:[[x,y]..], speed=2, pause=0.5, mode:'pingpong'|'loop'|'once', start: 0..1, fall:{delay,respawn}, conveyor}
P.platform = (W, o) => {
  const p = Object.assign({ w: 3, h: 0.5, oneWay: true, speed: 2, pause: 0.5, mode: 'pingpong', conveyor: 0, friction: 1, fall: null, active: true }, o);
  const pts = p.path && p.path.length > 1 ? p.path.map(q => q.slice()) : [[p.x || 0, p.y || 0]]; if (p.mode === 'loop' && pts.length > 1) pts.push(pts[0].slice());
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const len = L[L.length - 1];
  p.length = len; p.pointAt = s => { let i = 1; while (i < L.length - 1 && s > L[i]) i++; if (L.length < 2) return pts[0]; const k = clamp((s - L[i - 1]) / (L[i] - L[i - 1] || 1), 0, 1); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k]; };
  p.reset = () => { p.s = (o.start || 0) * len; p.dir = 1; p.wait = 0; p.state = 'move'; p.timer = 0; p.fallV = 0; p.off = false; p.vx = p.vy = 0; p.blocked = false; [p.x, p.y] = p.pointAt(p.s); p.px = p.x; p.py = p.y; return p; };
  p.riders = () => [...W.players, ...W.bodies].filter(b => b.ground && b.ground.platform === p);
  p.top = () => p.y - p.h;
  const plan = dt => { // next place on the path, as data, so a blocked move can be undone
    let s = p.s, dir = p.dir, wait = p.wait;
    if (!len || !p.active) return { s, dir, wait };
    if (wait > 0) return { s, dir, wait: wait - dt };
    s += dir * p.speed * dt;
    if (s >= len) { if (p.mode === 'loop') s -= len; else { s = len; dir = p.mode === 'once' ? 0 : -1; wait = p.pause; } } else if (s <= 0 && dir < 0) { s = 0; dir = 1; wait = p.pause; }
    return { s, dir, wait };
  };
  function shift(dx, dy) { // true if every body could follow
    const ride = p.riders(), all = [...W.players, ...W.bodies].filter(b => !b.ghost && !b.dead), undo = all.map(b => [b, b.x, b.y, b.ground]), x0 = p.x, y0 = p.y;
    p.x += dx; p.y += dy; p.vx = 0; let ok = true;
    for (const b of ride) {
      b.pusher = p; // it must not collide with its own carrier while being carried
      if (dx) { const g = b.ground; b.ground = null; for (let k = 0, n = Math.ceil(Math.abs(dx) / SUB); k < n; k++) moveX(W, b, dx / n); b.ground = g; }
      const d = p.top() - b.y;
      if (d < 0) { const head = moveY(W, b, d); if (head) { if (p.oneWay) b.ground = null; else ok = false; } }
      else if (d > 0) { const g = moveY(W, b, d); if (g) b.ground = g; }
      b.pusher = null;
      if (b.ground && b.ground.platform === p && (b.x + b.w / 2 <= p.x - p.w / 2 || b.x - b.w / 2 >= p.x + p.w / 2)) b.ground = null;
    }
    if (dy < 0) for (const b of all) { // a rising floor meets a falling body between two steps: catch it
      const top = p.top(); if (ride.includes(b) || b.climbing || b.y > top - dy + 0.01 || b.y <= top || b.vy < dy || b.dropT > 0 && b.dropP === p || Math.abs(b.x - p.x) >= (b.w + p.w) / 2 - E) continue;
      b.pusher = p; if (!moveY(W, b, top - b.y)) b.y = top; b.pusher = null;
    }
    if (!p.oneWay) for (const b of all) {
      if (ride.includes(b) || !P.overlap(b, p, E)) continue;
      b.pusher = p;
      if (dx) { const want = dx > 0 ? p.x + p.w / 2 + b.w / 2 : p.x - p.w / 2 - b.w / 2; if (Math.abs(want - b.x) <= Math.abs(dx) + 0.02) moveX(W, b, want - b.x); }
      if (dy && P.overlap(b, p, E)) { const want = dy > 0 ? p.y + b.h : p.top(); if (Math.abs(want - b.y) <= Math.abs(dy) + 0.02) moveY(W, b, want - b.y); }
      b.pusher = null;
      if (P.overlap(b, p, 0.005)) ok = false;
    }
    if (!ok) { p.x = x0; p.y = y0; for (const [b, x, y, g] of undo) { b.x = x; b.y = y; b.ground = g; } }
    return ok;
  }
  p.step = dt => {
    const x0 = p.x, y0 = p.y; p.blocked = false;
    if (p.state === 'gone') { p.timer -= dt; if (p.timer <= 0) { p.reset(); W.emit('platformBack', p); } return; }
    if (p.state === 'falling') { p.fallV = Math.min(p.fallV + 30 * dt, 16); shift(0, p.fallV * dt); p.vy = p.fallV; p.vx = 0; if (p.y > W.map.h + 4 || (p.timer += dt) > 2.5) { p.state = 'gone'; p.off = true; p.timer = p.fall.respawn === undefined ? 3 : p.fall.respawn; if (p.fall.respawn === 0) p.timer = Infinity; } return; }
    if (p.fall && p.state === 'move' && p.riders().some(b => b.isPlayer)) { p.state = 'shaking'; p.timer = p.fall.delay === undefined ? 0.5 : p.fall.delay; W.emit('platformShake', p); }
    if (p.state === 'shaking' && (p.timer -= dt) <= 0) { p.state = 'falling'; p.timer = 0; W.emit('platformFall', p); return; }
    const n = plan(dt), [x, y] = p.pointAt(n.s);
    if (x === p.x && y === p.y || shift(x - p.x, y - p.y)) { p.s = n.s; p.dir = n.dir; p.wait = n.wait; } else { p.blocked = true; p.x = x0; p.y = y0; } // waits rather than squash anyone
    p.vx = (p.x - x0) / dt; p.vy = (p.y - y0) / dt;
  };
  p.reset(); W.solids.push(p);
  return p;
};

// ---------------------------------------------------------------- player controller
P.CONFIG = {
  // ground: tiles/s and tiles/s2
  run: 8.5, accel: 75, decel: 85, turn: 130,
  // air
  airAccel: 55, airDecel: 24, airTurn: 85,
  // jump: height in tiles when held, seconds to the top
  jumpHeight: 3.3, jumpTime: 0.38, fallGravity: 1.55, cutGravity: 2.8, apexSpeed: 1.8, apexGravity: 0.55, maxFall: 17,
  coyote: 0.1, buffer: 0.12, corner: 0.34, inherit: 1,
  // options, off by default
  airJumps: 0, airJumpHeight: 2.6,
  wall: false, wallSlide: 3.5, wallJumpHeight: 2.9, wallJumpX: 9, wallLock: 0.15, wallCoyote: 0.09,
  dash: false, dashSpeed: 21, dashTime: 0.15, dashCooldown: 0.3, airDashes: 1,
  crouch: false, crouchHeight: 0.6, crouchSpeed: 2.8, dropWith: 'jump', // or 'down': drop through one-way floors without jumping
  climb: 5, ladderSnap: 12, swimGravity: 0.22, swimFall: 3.2, swimStroke: 6.5, swimRun: 0.7,
  hurtX: 7, hurtY: 9, hurtLock: 0.32, invuln: 1.4, hazardInset: 0.14,
};
P.config = o => Object.assign({}, P.CONFIG, o);

P.player = (W, o = {}) => {
  const C = P.config(o.config), g0 = 2 * C.jumpHeight / (C.jumpTime * C.jumpTime), vFor = h => Math.sqrt(2 * g0 * h);
  const b = { isPlayer: true, index: W.players.length, x: 0, y: 0, w: 0.7, h: 1.3, vx: 0, vy: 0, facing: 1, ground: null, state: 'air', climbing: false, crouching: false, swimming: false, config: C,
    coyoteT: 0, bufferT: 0, dropT: 0, dropY: 0, dropP: null, jumping: false, jumpsLeft: 0, wallDir: 0, wallT: 0, wallSide: 0, lockT: 0, dashT: 0, dashCd: 0, dashDir: 1, dashesLeft: 0, invulnT: 0, hurtT: 0, airTime: 0, peakY: 0, heldJump: false, heldDash: false, heldDown: false, dead: false, ghost: false, pusher: null };
  const def = ['x', 'y', 'w', 'h', 'facing']; def.forEach(k => { if (o[k] !== undefined) b[k] = o[k]; });
  b.px = b.x; b.py = b.y; b.fullH = b.h;
  const M = W.map, ev = (t, d) => W.emit(t, b, d);

  b.teleport = (x, y) => { b.x = b.px = x; b.y = b.py = y; b.vx = b.vy = 0; b.ground = null; b.climbing = b.jumping = false; b.dashT = b.lockT = b.hurtT = b.dropT = 0; b.peakY = y; return b; };
  // launch upwards by a height in tiles: enemies, springs, double jumps
  b.bounce = (height, held) => { b.vy = -vFor(height); b.jumping = !!held; b.ground = null; b.climbing = false; b.coyoteT = 0; b.dashT = 0; b.jumpsLeft = C.airJumps; b.dashesLeft = C.airDashes; };
  // knockback away from x; false while still invulnerable
  b.hurt = (q = {}) => {
    if (b.invulnT > 0 || b.dead) return false;
    const d = q.x === undefined ? -b.facing : b.x < q.x ? -1 : 1;
    b.vx = d * (q.vx === undefined ? C.hurtX : q.vx); b.vy = -(q.vy === undefined ? C.hurtY : q.vy); b.ground = null; b.climbing = false; b.jumping = false; b.dashT = 0;
    b.lockT = b.hurtT = q.lock === undefined ? C.hurtLock : q.lock; b.invulnT = q.invuln === undefined ? C.invuln : q.invuln;
    ev('hurt', { dir: d }); return true;
  };
  // true (and bounces) when b comes down on top of e; call it before treating the touch as damage
  b.stomp = (e, height = 1.7, tolerance = 0.3) => {
    const top = e.y - e.h, ptop = (e.py === undefined ? e.y : e.py) - e.h;
    if (!P.overlap(b, e) || b.py > ptop + tolerance || b.vy < (e.vy || 0) - 0.5 && b.vy <= 0) return false;
    b.y = Math.min(b.y, top); b.bounce(b.heldJump ? height * 1.6 : height, false); ev('stomp', { target: e }); return true;
  };
  b.snapshot = () => { const s = {}; for (const k in b) if (typeof b[k] !== 'function' && k !== 'config') s[k] = b[k]; return s; };
  b.restore = s => { Object.assign(b, s); return b; };
  const room = h => P.fits(W, b.x, b.y, b.w - 0.02, h);
  function jump(kind, height) {
    const p = b.ground && b.ground.platform;
    b.vy = -vFor(height);
    if (p) { b.vx += p.vx * C.inherit; if (p.vy < 0) b.vy += p.vy * C.inherit * 0.6; }
    b.ground = null; b.jumping = true; b.coyoteT = b.bufferT = 0; b.climbing = false; b.dashT = 0; b.peakY = b.y;
    ev('jump', { kind });
  }
  function touchWall(d) { // a wall worth sliding on: solid at chest and knee height
    const x = Math.floor(b.x + d * (b.w / 2 + 0.06)), a = M.at(x, Math.floor(b.y - b.h * 0.75)), c = M.at(x, Math.floor(b.y - b.h * 0.25));
    if (a.solid && !a.hazard && c.solid && !c.hazard) return true;
    return W.solids.some(p => !p.oneWay && !p.off && b.y - b.h * 0.5 > p.y - p.h && b.y - b.h * 0.5 < p.y && Math.abs(b.x + d * (b.w / 2 + 0.03) - (p.x - d * p.w / 2)) < 0.06);
  }
  const land = (g, v) => {
    b.ground = g; b.vy = 0; b.jumping = false; b.jumpsLeft = C.airJumps; b.dashesLeft = C.airDashes; b.climbing = false;
    ev('land', { speed: v, fall: Math.max(0, b.y - b.peakY), tile: g.tile, platform: g.platform });
  };
  function onHead(h) { // slide around a corner instead of losing the jump
    if (h.tile && C.corner > 0) for (const d of b.vx >= 0 ? [1, -1] : [-1, 1]) {
      const l = b.x - b.w / 2, r = b.x + b.w / 2, need = d > 0 ? Math.floor(l + E) + 1 - l : r - Math.floor(r - E);
      if (need > C.corner || need <= 0) continue;
      if (P.fits(W, b.x + d * (need + E), b.y - 0.1, b.w, b.h)) { b.x += d * (need + E); return true; }
    }
    return false;
  }

  b.step = (dt, i) => {
    if (b.dead) return;
    const jumpP = !!i.jump && !b.heldJump, dashP = !!i.dash && !b.heldDash, down = i.y > 0.5, downP = down && !b.heldDown, locked = b.lockT > 0;
    b.heldJump = !!i.jump; b.heldDash = !!i.dash; b.heldDown = down;
    for (const k of ['coyoteT', 'bufferT', 'dropT', 'wallT', 'lockT', 'dashCd', 'invulnT', 'hurtT']) if (b[k] > 0) b[k] = Math.max(0, b[k] - dt);
    if (jumpP) b.bufferT = C.buffer + dt;
    let ix = Math.abs(i.x) < 0.15 ? 0 : clamp(i.x, -1, 1); if (b.hurtT > 0) ix = 0;
    if (ix && !locked && b.dashT <= 0) b.facing = sign(ix);
    if (b.ground) { b.coyoteT = C.coyote; b.airTime = 0; } else b.airTime += dt;

    // water
    const wet = M.atPoint(b.x, b.y - b.h * 0.45).water;
    if (wet !== b.swimming) { b.swimming = wet; ev(wet ? 'splashIn' : 'splashOut', { speed: Math.abs(b.vy) }); if (wet) { b.vy *= 0.45; b.jumping = false; } }

    // ladders
    const cx = Math.floor(b.x), here = M.at(cx, Math.floor(b.y - 0.1)).ladder || M.at(cx, Math.floor(b.y - b.h * 0.5)).ladder, below = b.ground && M.at(cx, Math.floor(b.y + 0.1)).ladder;
    if (!b.climbing && !locked && b.dashT <= 0 && (here && i.y < -0.5 && b.vy > -3 || below && down && !here || here && down && !b.ground)) { b.climbing = true; b.ground = null; b.vx = 0; b.jumping = false; if (below && down) b.y += 0.05; ev('climb'); }
    if (b.climbing) {
      if (!here && !M.at(cx, Math.floor(b.y + 0.05)).ladder) b.climbing = false;
      else if (b.bufferT > 0) { b.climbing = false; b.dropT = 0; if (down) { b.bufferT = 0; b.vy = 1; } else jump('ladder', C.jumpHeight * 0.75); }
      else {
        b.vy = (Math.abs(i.y) > 0.2 ? clamp(i.y, -1, 1) : 0) * C.climb; b.vx = ix * C.run * 0.35 + (ix ? 0 : (cx + 0.5 - b.x) * C.ladderSnap);
        const y0 = b.y, r = travel(W, b, b.vx * dt, b.vy * dt); b.state = 'climb'; b.peakY = b.y;
        if (b.vy < 0 && !M.at(Math.floor(b.x), Math.floor(b.y - 0.02)).ladder && y0 > Math.ceil(b.y - 0.02 - E)) b.y = Math.ceil(b.y - 0.02 - E); // stop exactly on the top rung
        if (b.vy < 0 && !M.at(Math.floor(b.x), Math.floor(b.y - 0.02)).ladder && M.at(Math.floor(b.x), Math.floor(b.y + 0.02)).ladder) { b.climbing = false; b.vy = 0; const g = moveY(W, b, 0.03); if (g) land(g, 0); }
        if (r.ground) { b.climbing = false; land(r.ground, 0); }
        return finish(dt);
      }
    }

    // dash
    if (dashP && C.dash && b.dashCd <= 0 && !locked && (b.ground || b.dashesLeft > 0)) { if (!b.ground) b.dashesLeft--; b.dashT = C.dashTime; b.dashCd = C.dashTime + C.dashCooldown; b.dashDir = ix ? sign(ix) : b.facing; b.facing = b.dashDir; b.jumping = false; ev('dash', { dir: b.dashDir }); }

    // crouch, and dropping through thin floors
    if (b.ground && b.ground.thin && (C.dropWith === 'down' ? downP : down && b.bufferT > 0)) { b.dropT = 0.35; b.dropY = b.ground.ty; b.dropP = b.ground.platform; b.bufferT = 0; b.coyoteT = 0; b.ground = null; b.y += 0.02; b.vy = 1.5; ev('drop'); }
    if (C.crouch) {
      const want = !!b.ground && down; if (want && !b.crouching) { b.crouching = true; b.h = b.fullH * C.crouchHeight; ev('crouch'); } else if (!want && b.crouching && room(b.fullH)) { b.crouching = false; b.h = b.fullH; }
    }

    // sideways speed
    const gr = b.ground, grip = gr ? (gr.platform ? gr.platform.friction : gr.tile.friction) : 1, belt = gr ? (gr.platform ? gr.platform.conveyor : gr.tile.conveyor) : 0;
    if (b.dashT > 0) { b.dashT -= dt; b.vx = b.dashDir * C.dashSpeed; b.vy = 0; if (b.dashT <= 0) b.vx = b.dashDir * C.run; }
    else if (!locked) {
      const top = (b.crouching ? C.crouchSpeed : C.run) * (b.swimming ? C.swimRun : 1), t = ix * top, rev = ix && sign(b.vx) === -sign(ix);
      const a = gr ? (rev ? C.turn : ix && Math.abs(b.vx) <= top ? C.accel : C.decel) * grip : rev ? C.airTurn : ix && Math.abs(b.vx) <= top ? C.airAccel : C.airDecel;
      b.vx = toward(b.vx, t, a * dt);
    }

    // jumps
    if (!locked && b.bufferT > 0) {
      if (b.swimming) { const out = !M.atPoint(b.x, b.y - b.h * 0.45 - 0.6).water; if (out) jump('water', C.jumpHeight * 0.8); else { b.vy = -C.swimStroke; b.ground = null; b.coyoteT = 0; b.bufferT = 0; ev('jump', { kind: 'swim' }); } }
      else if ((b.ground || b.coyoteT > 0) && (!b.crouching || room(b.fullH))) { if (b.crouching) { b.crouching = false; b.h = b.fullH; } jump('ground', C.jumpHeight); }
      else if (C.wall && b.wallT > 0 && !b.ground) { const d = -b.wallSide; jump('wall', C.wallJumpHeight); b.vx = d * C.wallJumpX; b.facing = d; b.lockT = C.wallLock; b.wallT = 0; }
      else if (b.jumpsLeft > 0 && !b.ground && jumpP) { b.jumpsLeft--; jump('air', C.airJumpHeight); if (ix) b.vx = ix * Math.max(Math.abs(b.vx) * (sign(b.vx) === sign(ix) ? 1 : 0), C.run * 0.8); }
    }

    // gravity
    const v0 = b.vy; let wallNow = 0;
    if (b.dashT > 0) b.vy = 0;
    else if (b.ground) b.vy = 0;
    else {
      let g = g0; const rising = b.vy < 0;
      if (b.swimming) g *= C.swimGravity;
      else if (rising && b.jumping && !i.jump) g *= C.cutGravity;
      else if (Math.abs(b.vy) < C.apexSpeed && i.jump && b.jumping) g *= C.apexGravity;
      else if (!rising) g *= C.fallGravity;
      b.vy = Math.min(b.vy + g * dt, Math.max(b.swimming ? C.swimFall : C.maxFall, b.vy - g * dt));
      if (C.wall && !b.swimming) { wallNow = ix && touchWall(sign(ix)) ? sign(ix) : 0; if (wallNow && b.vy > C.wallSlide) b.vy = toward(b.vy, C.wallSlide, 90 * dt); const near = wallNow || (touchWall(1) ? 1 : touchWall(-1) ? -1 : 0); if (near) { b.wallT = C.wallCoyote; b.wallSide = near; } }
    }
    if (wallNow && !b.wallDir && b.vy > 0) ev('wallSlide', { dir: wallNow });
    b.wallDir = b.vy > 0 ? wallNow : 0;

    // move
    const had = b.ground, fallV = b.vy, r = travel(W, b, (b.vx + belt) * dt, (b.ground ? 0 : (v0 + b.vy) / 2) * dt, onHead);
    if (r.wall) { if (b.dashT > 0) { b.dashT = 0; } if (sign(b.vx) === r.wall.dir) { if (Math.abs(b.vx) > C.run * 1.05) ev('wall', { dir: r.wall.dir, tile: r.wall.tile || null, tx: r.wall.tx, ty: r.wall.ty }); b.vx = 0; } }
    if (r.head) {
      b.vy = Math.max(b.vy, 0); b.jumping = false; ev('head', r.head);
      const t = r.head.tile; if (t && (t.breakable || t.bump)) { if (t.breakable) M.set(r.head.tx, r.head.ty, 'empty'); ev(t.breakable ? 'break' : 'bump', { tx: r.head.tx, ty: r.head.ty, tile: t }); }
    }
    if (r.ground && b.vy >= 0) {
      if (had) { b.ground = r.ground; b.vy = 0; } else land(r.ground, fallV);
      const t = r.ground.tile; if (t && t.spring) { b.bounce(t.spring); ev('spring', { tx: r.ground.tx, ty: r.ground.ty, tile: t }); }
    } else b.ground = null;
    finish(dt);
  };
  function finish() {
    if (!b.ground && b.vy < 0 || b.y < b.peakY) b.peakY = Math.min(b.peakY, b.y); if (b.ground) b.peakY = b.y;
    if (!b.climbing) b.state = b.hurtT > 0 ? 'hurt' : b.dashT > 0 ? 'dash' : b.swimming ? 'swim' : b.ground ? (b.crouching ? 'crouch' : Math.abs(b.vx) > 0.4 ? 'run' : 'idle') : b.wallDir ? 'wall' : b.vy < 0 ? 'jump' : 'fall';
    if (b.invulnT <= 0) { // spikes that are also solid hurt on contact, open hazards when well inside
      const k = C.hazardInset; let hz = null;
      M.each(b.x - b.w / 2 + k, b.y - b.h + k, b.x + b.w / 2 - k, b.y, (d, x, y) => { if (d.hazard && !d.solid && b.y > y + k) hz = hz || { tx: x, ty: y, tile: d }; });
      if (!hz && b.ground && b.ground.tile && b.ground.tile.hazard) hz = { tx: b.ground.tx, ty: b.ground.ty, tile: b.ground.tile };
      if (hz) ev('hazard', hz);
    }
    if (b.y - b.h > M.h + 1 && !b.dead) ev('fell');
  }
  W.players.push(b);
  return b;
};

// ---------------------------------------------------------------- enemies, items, projectiles
// kind: 'walker' {speed, dir, edges} | 'item' | 'bouncer' {speed, dir, hop, edges} | 'flyer' {path, speed, mode} or {ax, ay, period, phase} | 'shot' {vx, vy, gravity, bounces, life, pierce}
P.body = (W, o) => {
  const b = Object.assign({ kind: 'item', x: 0, y: 0, w: 0.8, h: 0.8, vx: 0, vy: 0, dir: -1, speed: 0, gravity: 1, edges: true, ground: null, dead: false, age: 0, maxFall: 16, ladders: false, ghost: false, pusher: null, dropT: 0 }, o);
  b.px = b.x; b.py = b.y; const x0 = b.x, y0 = b.y; let route = null;
  if (b.kind === 'flyer') { b.ghost = true; if (b.path) { const fake = { solids: [], players: [], bodies: [], map: W.map, emit() {} }; route = P.platform(fake, { path: b.path, speed: b.speed || 2, pause: b.pause || 0, mode: b.mode || 'pingpong', start: b.start || 0 }); } }
  if (b.kind === 'shot' && o.gravity === undefined) b.gravity = 0;
  b.kill = () => { b.dead = true; };
  b.teleport = (x, y) => { b.x = b.px = x; b.y = b.py = y; b.ground = null; return b; };
  b.step = dt => {
    b.age += dt; const G = W.gravity * b.gravity;
    if (b.kind === 'flyer') {
      const x = b.x, y = b.y;
      if (route) { route.step(dt); b.x = route.x; b.y = route.y; } else { const a = (b.age / (b.period || 3) + (b.phase || 0)) * Math.PI * 2; b.x = x0 + (b.ax || 0) * Math.sin(a); b.y = y0 + (b.ay || 0) * Math.cos(a); }
      b.vx = (b.x - x) / dt; b.vy = (b.y - y) / dt; if (Math.abs(b.vx) > 0.05) b.dir = sign(b.vx); return;
    }
    if (b.life !== undefined && b.age > b.life) { b.dead = true; W.emit('expire', b); return; }
    if (b.kind === 'shot') {
      b.vy = Math.min(b.vy + G * dt, 60); const r = travel(W, b, b.vx * dt, b.vy * dt), hit = r.wall || r.head || r.ground;
      if (hit) {
        if (b.bounces > 0) { b.bounces--; if (r.wall) b.vx = -b.vx; if (r.head || r.ground) b.vy = -b.vy * (b.restitution === undefined ? 1 : b.restitution); W.emit('ricochet', b, hit); } else { b.dead = !b.pierce; W.emit('shotHit', b, hit); }
      }
      b.ground = null; if (b.x < -4 || b.x > W.map.w + 4 || b.y > W.map.h + 6 || b.y < -40) b.dead = true;
      return;
    }
    const was = b.ground, sp = b.kind === 'item' ? 0 : b.speed;
    if (sp) b.vx = b.dir * sp; else if (was) b.vx = toward(b.vx, 0, 30 * dt);
    if (was && b.edges && sp && b.kind !== 'bouncer') { // look for floor half a body ahead
      const ax = b.x + b.dir * (b.w * 0.5 + sp * dt), f = was.platform ? (b.dir > 0 ? ax < was.platform.x + was.platform.w / 2 : ax > was.platform.x - was.platform.w / 2) : floorAt(W, ax, b.y);
      if (!f) { b.dir = -b.dir; b.vx = 0; W.emit('turn', b, { edge: true }); }
    }
    if (was) { b.vy = 0; if (b.kind === 'bouncer') { b.vy = -Math.sqrt(2 * G * (b.hop || 1.5)); b.ground = null; W.emit('hop', b); } }
    const v0 = b.vy; if (!b.ground) b.vy = Math.min(b.vy + G * dt, b.maxFall);
    const belt = was ? (was.platform ? was.platform.conveyor : was.tile.conveyor) : 0, r = travel(W, b, (b.vx + belt) * dt, b.ground ? 0 : (v0 + b.vy) / 2 * dt);
    if (r.wall) { b.vx = 0; if (sp) { b.dir = -r.wall.dir; W.emit('turn', b, { edge: false }); } }
    if (r.head) b.vy = Math.max(0, b.vy);
    if (r.ground && b.vy >= 0) { if (!was) W.emit('bodyLand', b, { speed: b.vy }); b.ground = r.ground; b.vy = 0; } else b.ground = null;
    if (b.y - b.h > W.map.h + 3) { b.dead = true; W.emit('bodyFell', b); }
  };
  W.bodies.push(b);
  return b;
};
function floorAt(W, x, y) { // anything to stand on up to one tile (slope) below
  const c = Math.floor(x), M = W.map, r = Math.floor(y + 0.05), a = M.at(c, r), u = M.at(c, r - 1);
  return a.solid || a.oneWay || !!a.slope || !!u.slope || M.at(c, r - 1).solid || W.solids.some(p => !p.off && Math.abs(p.y - p.h - y) < 0.3 && Math.abs(x - p.x) < p.w / 2);
}

// ---------------------------------------------------------------- broad phase
P.grid = (cell = 2) => {
  const m = new Map(), key = (x, y) => (x + 32768) * 65536 + y + 32768; let mark = 0;
  const cells = (l, t, r, b, f) => { for (let y = Math.floor(t / cell); y <= Math.floor(b / cell); y++) for (let x = Math.floor(l / cell); x <= Math.floor(r / cell); x++) f(key(x, y)); };
  const G = {
    clear() { m.clear(); return G; },
    add(b) { cells(b.x - b.w / 2, b.y - b.h, b.x + b.w / 2, b.y, k => { const l = m.get(k); l ? l.push(b) : m.set(k, [b]); }); return G; },
    fill(list) { G.clear(); list.forEach(b => { if (!b.dead) G.add(b); }); return G; },
    // everything overlapping body b (never b itself), in insertion order
    hits(b, f) { const out = [], id = ++mark; cells(b.x - b.w / 2, b.y - b.h, b.x + b.w / 2, b.y, k => { for (const q of m.get(k) || []) if (q !== b && q._gridMark !== id) { q._gridMark = id; if (P.overlap(b, q) && (!f || f(q))) out.push(q); } }); return out; },
  };
  return G;
};

// ---------------------------------------------------------------- camera for one or two players
// o: {tiles: visible height in tiles, maxTiles, minWidth, deadX, deadY, lookX, lookTime, speed, margin, level:{w,h}}
P.camera = (o = {}) => {
  const C = Object.assign({ tiles: 11, maxTiles: 18, minWidth: 14, deadX: 0.8, deadY: 1.6, lookX: 2.4, speed: 6, zoomSpeed: 3, margin: 2.2, up: 0.8, level: null, splitDelay: 0.6 }, o);
  const c = { config: C, x: 0, y: 0, tilesHigh: C.tiles, px: 0, py: 0, pt: C.tiles, look: 0, w: 16, h: 9, vw: 1280, vh: 720, out: [], spread: 0, wantSplit: false, splitT: 0, fx: null, fy: 0 };
  const base = () => Math.max(C.tiles, C.minWidth * c.vh / c.vw); // portrait screens still see enough width
  const cap = () => Math.max(C.maxTiles, base());
  function goal(list) {
    const xs = list.map(t => t.x), ys = list.map(t => t.y - t.h / 2), l = Math.min(...xs), r = Math.max(...xs), t = Math.min(...ys), b = Math.max(...ys);
    const need = list.length > 1 ? Math.max(b - t + C.margin * 2, (r - l + C.margin * 2) * c.vh / c.vw) : 0;
    return { x: (l + r) / 2, y: (t + b) / 2, need, tiles: clamp(need, base(), cap()) };
  }
  const limit = () => { c.h = c.tilesHigh; c.w = c.h * c.vw / c.vh; const L = C.level; if (!L) return; c.x = L.w <= c.w ? L.w / 2 : clamp(c.x, c.w / 2, L.w - c.w / 2); c.y = L.h <= c.h ? L.h - c.h / 2 : clamp(c.y, c.h / 2, L.h - c.h / 2); };
  c.size = (w, h) => { c.vw = w; c.vh = h; return c; }; // viewport in px
  c.snap = list => { const g = goal(list); c.fx = g.x; c.fy = g.y - C.up; c.look = 0; c.x = c.fx; c.y = c.fy; c.tilesHigh = g.tiles; limit(); c.px = c.x; c.py = c.y; c.pt = c.tilesHigh; c.splitT = 0; c.wantSplit = false; return c; };
  c.step = (dt, list) => {
    if (!list.length) return c; if (c.fx === null) c.snap(list);
    c.px = c.x; c.py = c.y; c.pt = c.tilesHigh; const g = goal(list), k = s => 1 - Math.exp(-s * dt), one = list.length === 1;
    // the focus only moves when the target leaves the dead zone
    const dx = one ? C.deadX : 0.2; c.fx += g.x - clamp(g.x, c.fx - dx, c.fx + dx);
    const settled = list.every(t => t.ground || t.state === 'climb' || t.state === 'swim'), dy = settled ? 0.05 : C.deadY, ty = g.y - C.up; c.fy += (ty - clamp(ty, c.fy - dy, c.fy + dy)) * (settled ? k(5) : 1);
    const dir = one ? clamp(list[0].vx / 6, -1, 1) : 0; c.look += (dir * C.lookX - c.look) * k(2.2);
    c.x += (c.fx + c.look - c.x) * k(C.speed * 1.6); c.y += (c.fy - c.y) * k(C.speed * 1.3);
    c.tilesHigh += (g.tiles - c.tilesHigh) * k(g.tiles > c.tilesHigh ? C.zoomSpeed * 1.8 : C.zoomSpeed); limit();
    c.spread = g.need / cap(); c.splitT = clamp(c.splitT + (c.spread > 1 ? dt : c.spread < 0.8 ? -dt : 0), 0, C.splitDelay); if (c.splitT >= C.splitDelay) c.wantSplit = true; else if (c.splitT <= 0) c.wantSplit = false;
    c.out = []; list.forEach((t, i) => { const l = c.x - c.w / 2, tp = c.y - c.h / 2, ex = t.x + t.w / 2 < l ? -1 : t.x - t.w / 2 > l + c.w ? 1 : 0, ey = t.y < tp ? -1 : t.y - t.h > tp + c.h ? 1 : 0; if (ex || ey) c.out.push({ index: t.index === undefined ? i : t.index, body: t, dx: ex, dy: ey }); });
    return c;
  };
  // for drawing: {scale px per tile, left, top, x, y, w, h}. Screen x = (tileX - left) * scale
  c.view = (alpha = 1) => { const x = c.px + (c.x - c.px) * alpha, y = c.py + (c.y - c.py) * alpha, h = c.pt + (c.tilesHigh - c.pt) * alpha, w = h * c.vw / c.vh; return { x, y, w, h, scale: c.vh / h, left: x - w / 2, top: y - h / 2 }; };
  return c;
};

// ---------------------------------------------------------------- level validator
/* Plays the level with the real controller: from every place the player can rest it tries a set of simple
   moves and keeps the places they lead to. Whatever it reaches is really reachable; it may miss very hard routes.
   o: {start:{x,y}, targets:[{name,x,y,w,h}], config, player:{w,h}, platforms:[P.platform options], maxNodes, phases} */
P.validate = (map, o = {}) => {
  const t0 = performance.now(), DT = 1 / 60, m = map.clone(), W = P.world(m), cfg = P.config(o.config), start = o.start || map.named('player')[0] || map.named('start')[0];
  if (!start) throw new Error('validate: no start');
  const targets = (o.targets || map.spawns.filter(s => ['goal', 'coin', 'secret', 'key', 'gem'].includes(s.name))).map(t => Object.assign({ w: 0.8, h: 0.8, reached: false }, t));
  const pl = P.player(W, Object.assign({ x: start.x, y: start.y, config: cfg }, o.player)), phases = o.phases || 7, plats = (o.platforms || []).map(q => { const p = P.platform(W, Object.assign({}, q, { fall: null })); p.active = false; return p; });
  const place = k => plats.forEach(p => { p.s = p.length * k / Math.max(1, phases - 1); const [x, y] = p.pointAt(p.s); p.x = p.px = x; p.y = p.py = y; });
  let dead = false; W.on('hazard', () => { dead = true; }); W.on('fell', () => { dead = true; });
  W.on('break', e => { broken.push([e.tx, e.ty]); }); const broken = [];
  const nodes = [], index = new Map(), max = o.maxNodes || 6000; let sims = 0;
  const rest = () => pl.climbing ? 'L' : pl.swimming ? 'W' : pl.ground ? pl.ground.platform ? 'P' + plats.indexOf(pl.ground.platform) : 'G' : null;
  const keyOf = k => k[0] === 'P' ? k + ':' + Math.round((pl.x - pl.ground.platform.x) * 1) : k + Math.floor(pl.x) + ',' + Math.ceil(pl.y - 0.01) + (k === 'G' && pl.ground.slope ? 's' : '');
  const touch = node => { for (const t of targets) if (!t.reached && P.overlap(pl, t)) { t.reached = true; t.node = node; t.inputs = tape.slice(); } };
  let tape = [];
  const visit = parent => { const k = rest(); if (!k) return; const id = keyOf(k); if (index.has(id) || nodes.length >= max) return; const n = { id, kind: k, parent, inputs: tape.slice(), s: pl.snapshot(), phase }; index.set(id, n); nodes.push(n); };
  let phase = 0;
  function run(node, act, ph) {
    place(ph); phase = ph; pl.restore(node.s); dead = false; tape = []; sims++;
    if (node.kind[0] === 'P') { const p = plats[+node.kind.slice(1)], [ox, oy] = [node.s.x - p.pointAt(p.length * node.phase / Math.max(1, phases - 1))[0], 0]; pl.x = p.x + ox; pl.y = p.top() + oy; if (!P.fits(W, pl.x, pl.y, pl.w, pl.h)) return; }
    const mem = { left: false, air: 0 };
    for (let i = 0; i < 260; i++) {
      const inp = act(i * DT, mem); if (!inp) break;
      W.step(DT, [inp]); tape.push([inp.x, inp.y, inp.jump ? 1 : 0, inp.dash ? 1 : 0]);
      if (dead) break; touch(node); const r = rest(); if (!pl.ground) mem.left = true;
      if (r) { visit(node); if (mem.left && r !== 'W' && i > 3) break; }
    }
    if (broken.length) { broken.splice(0).forEach(([x, y]) => m.set(x, y, 'breakable')); }
  }
  const I = (x, y, jump, dash) => ({ x, y, jump: !!jump, dash: !!dash }), edge = d => !floorAt(W, pl.x + d * (pl.w / 2 + cfg.run * 0.05), pl.y); // jumps a little before the edge, like a person
  const acts = [];
  for (const d of [1, -1]) {
    acts.push(t => t < 0.9 ? I(d, 0) : null); // walk, or walk off
    for (const wait of [0, 0.22, 'edge']) for (const hold of [0.09, 0.6]) for (const steer of [1, 0.45, 0.2]) acts.push((t, s) => { if (s.t0 === undefined) { if (wait === 'edge' ? pl.ground && edge(d) : t >= wait) s.t0 = t; else return t > 1.4 ? null : I(d, 0); } const a = t - s.t0; return I(a < steer * 1.1 ? d : 0, 0, a < hold); });
    acts.push(t => I(t > 0.3 ? d : 0, 0, t < 0.6)); acts.push(t => I(t > 0.3 && t < 0.45 ? d : 0, 0, t < 0.6)); // up, then over a ledge
    acts.push(t => I(t < 0.25 ? -d : d, 0, t < 0.6)); // around an overhang
    if (cfg.airJumps) for (const w of [0, 'edge']) acts.push((t, s) => { if (s.t0 === undefined) { if (w === 'edge' ? edge(d) : true) s.t0 = t; else return t > 1.4 ? null : I(d, 0); } const a = t - s.t0; return I(d, 0, a < 0.36 || a > 0.4 && a < 0.9); });
    if (cfg.airJumps) acts.push(t => I(t > 0.65 ? d : 0, 0, t < 0.36 || t > 0.4 && t < 0.9));
    if (cfg.dash) acts.push((t, s) => { if (s.t0 === undefined) { if (edge(d) || t > 0.5) s.t0 = t; else return I(d, 0); } const a = t - s.t0; return I(d, 0, a < 0.5, a > 0.3 && a < 0.4); });
    if (cfg.wall) acts.push((t, s) => { if (pl.wallT > 0 && !pl.ground && t - (s.j || -1) > 0.24) s.j = t; const q = s.j === undefined ? t < 0.4 : t - s.j > 0.02 && t - s.j < 0.22; return I(pl.lockT > 0 ? pl.facing : s.j === undefined ? d : pl.wallSide || d, 0, q); }); // up a shaft or one wall
    if (cfg.crouch) acts.push(t => t < 1.2 ? I(d, 1) : null);
  }
  acts.push(t => I(0, 0, t < 0.6)); // straight up
  acts.push(t => I(0, 1, cfg.dropWith === 'jump' && t > 0.02 && t < 0.1)); // drop through
  const climb = [t => t < 0.5 ? I(0, -1) : null, t => t < 0.5 ? I(0, 1) : null, t => I(1, 0, t < 0.4), t => I(-1, 0, t < 0.4)];
  const swim = [t => t < 0.5 ? I(0, 0, t < 0.1) : null, t => t < 0.6 ? I(1, 0, t < 0.1) : null, t => t < 0.6 ? I(-1, 0, t < 0.1) : null, t => t < 0.5 ? I(0, 0) : null, t => t < 0.6 ? I(1, 0) : null, t => t < 0.6 ? I(-1, 0) : null, t => t < 1.6 ? I(1, 0, t % 0.3 < 0.1) : null, t => t < 1.6 ? I(-1, 0, t % 0.3 < 0.1) : null];
  place(0); for (let i = 0; i < 180 && !rest(); i++) { W.step(DT, [NONE]); tape.push([0, 0, 0, 0]); touch(null); }
  visit(null);
  for (let q = 0; q < nodes.length; q++) {
    if (o.stopWhenDone && targets.every(t => t.reached)) break;
    const n = nodes[q], near = plats.some(p => { for (let k = 0; k < phases; k++) { const [x, y] = p.pointAt(p.length * k / Math.max(1, phases - 1)); if (Math.abs(x - n.s.x) < 11 + p.w / 2 && Math.abs(y - n.s.y) < 9) return true; } return false; });
    const list = n.kind === 'L' ? climb.concat(acts.slice(0, 1)) : n.kind === 'W' ? swim : acts.concat(climb.slice(0, 2));
    for (const a of list) for (let k = 0; k < (near ? phases : 1); k++) run(n, a, near ? k : n.phase);
  }
  // inputs from the start to a target, one [x, y, jump, dash] per 1/60 s: replay them to prove it (exact without moving platforms)
  const route = name => { const t = targets.find(q => q.reached && (q.name === name || q === name)); if (!t) return null; let r = t.inputs, n = t.node; while (n) { r = n.inputs.concat(r); n = n.parent; } return r; };
  const missing = targets.filter(t => !t.reached);
  return { ok: missing.length === 0 && targets.length > 0, targets, missing, places: nodes.length, sims, full: nodes.length < max, exact: !plats.length, dt: DT, route, ms: Math.round(performance.now() - t0), cells: new Set(nodes.map(n => Math.floor(n.s.x) + ',' + (Math.ceil(n.s.y - 0.01) - 1))) };
};
P.replay = (map, r, name, o = {}) => { // true if the recorded route really touches the target in a fresh world
  const t = r.targets.find(q => q.name === name && q.reached), tape = r.route(name); if (!t) return false;
  const W = P.world(map.clone()), s = o.start || map.named('player')[0] || map.named('start')[0], p = P.player(W, Object.assign({ x: s.x, y: s.y, config: o.config }, o.player));
  for (const [x, y, j, d] of tape) { W.step(r.dt, [{ x, y, jump: !!j, dash: !!d }]); if (P.overlap(p, t)) return true; }
  return false;
};
})();
