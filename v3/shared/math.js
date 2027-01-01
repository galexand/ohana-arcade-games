/**
 * Ohana Arcade • Carbon v3 Shared Math, RNG & Frame-Rate Invariant Physics Primitives
 */

export const TAU = Math.PI * 2;

export function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

/**
 * Frame-rate invariant exponential smoothing:
 * Identical trajectory at 60Hz, 120Hz, or variable dt.
 */
export function expFactor(rate, dt) {
  return 1 - Math.exp(-rate * dt);
}

export function expLerp(current, target, rate, dt) {
  return current + (target - current) * (1 - Math.exp(-rate * dt));
}

/**
 * Exact analytical integration of dc/dt = rate * (target(t) - c(t))
 * when target(t) moves linearly from prevTarget to nextTarget over dt.
 * Guarantees 60Hz === 120Hz === 240Hz to floating-point precision even on moving cameras!
 */
export function expTrackLinear(current, prevTarget, nextTarget, rate, dt) {
  if (rate <= 0 || dt <= 0) return current;
  const kh = rate * dt;
  if (kh < 1e-5) {
    return current + ((prevTarget + nextTarget) * 0.5 - current) * kh;
  }
  const e = Math.exp(-kh);
  return current * e + nextTarget - prevTarget * e - ((nextTarget - prevTarget) / kh) * (1 - e);
}

/**
 * Converts a per-frame (60Hz) damping constant (e.g. 0.92) into a dt-invariant factor.
 */
export function frameDamp(factorAt60Hz, dt) {
  return Math.pow(factorAt60Hz, dt * 60);
}

export function angleDiff(from, to) {
  let d = (to - from) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

export function lerpAngle(from, to, rate, dt) {
  return from + angleDiff(from, to) * (1 - Math.exp(-rate * dt));
}

/**
 * Resize-invariant deterministic hash in [0, 1).
 * Eliminates `(i * prime) % viewW` collinear diagonal banding on arbitrary viewports.
 */
export function hash01(seed) {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

export function hash2d(ix, iy) {
  const s = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/**
 * Low-discrepancy Halton sequence in (0, 1) for natural starfields, foliage & confetti.
 */
export function halton(index, base = 2) {
  let result = 0;
  let f = 1 / base;
  let i = Math.max(1, Math.floor(index));
  while (i > 0) {
    result += f * (i % base);
    i = Math.floor(i / base);
    f /= base;
  }
  return result;
}

/**
 * Deterministic Mulberry32 PRNG returning floats in [0, 1).
 */
export function createRng(seed = 123456789) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.range = (min, max) => min + next() * (max - min);
  next.int = (min, maxInclusive) => Math.floor(min + next() * (maxInclusive - min + 1));
  next.pick = (arr) => arr[Math.floor(next() * arr.length)];
  return next;
}

/**
 * Resolves a 2D circle (cx, cy, r) against an axis-aligned rectangle { x, y, w, h }.
 * Returns { x, y, hit, nx, ny }.
 */
export function resolveCircleAABB(cx, cy, r, box) {
  const closestX = Math.max(box.x, Math.min(cx, box.x + box.w));
  const closestY = Math.max(box.y, Math.min(cy, box.y + box.h));
  const dx = cx - closestX;
  const dy = cy - closestY;
  const distSq = dx * dx + dy * dy;

  if (distSq >= r * r) {
    return { x: cx, y: cy, hit: false, nx: 0, ny: 0 };
  }

  if (distSq > 0.0001) {
    const dist = Math.sqrt(distSq);
    const nx = dx / dist;
    const ny = dy / dist;
    const push = r - dist;
    return { x: cx + nx * push, y: cy + ny * push, hit: true, nx, ny };
  }

  const left = cx - box.x;
  const right = box.x + box.w - cx;
  const top = cy - box.y;
  const bottom = box.y + box.h - cy;
  const minPen = Math.min(left, right, top, bottom);
  if (minPen === left) return { x: box.x - r, y: cy, hit: true, nx: -1, ny: 0 };
  if (minPen === right) return { x: box.x + box.w + r, y: cy, hit: true, nx: 1, ny: 0 };
  if (minPen === top) return { x: cx, y: box.y - r, hit: true, nx: 0, ny: -1 };
  return { x: cx, y: box.y + box.h + r, hit: true, nx: 0, ny: 1 };
}

/**
 * Squared distance from point (px, py) to 2D line segment (ax, ay) -> (bx, by).
 * Useful for continuous swept circle/segment hit detection without tunneling.
 */
export function distToSegmentSq(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const lenSq = vx * vx + vy * vy;
  let t = 0;
  if (lenSq > 1e-8) {
    t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / lenSq));
  }
  const dx = px - (ax + vx * t);
  const dy = py - (ay + vy * t);
  return dx * dx + dy * dy;
}
