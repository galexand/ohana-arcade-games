import { LEVEL_COUNT } from './engine/levels.js';

export const UNLOCKED_KEY = 'superBatterUnlocked';
export const STARS_PREFIX = 'superBatterStars';
export const META_KEY = 'superBatterMeta';

export function getUnlocked() {
  try {
    const n = parseInt(localStorage.getItem(UNLOCKED_KEY) || '1', 10);
    if (Number.isFinite(n)) return Math.min(LEVEL_COUNT, Math.max(1, n));
  } catch {
    // ignore storage errors
  }
  return 1;
}

export function setUnlocked(n) {
  const safe = Math.min(LEVEL_COUNT, Math.max(1, Math.floor(n || 1)));
  try {
    const prev = getUnlocked();
    if (safe > prev) localStorage.setItem(UNLOCKED_KEY, String(safe));
  } catch {
    // ignore storage errors
  }
  return getUnlocked();
}

export function getStars(index0) {
  try {
    const s = parseInt(localStorage.getItem(`${STARS_PREFIX}${index0}`) || '0', 10);
    if (Number.isFinite(s)) return Math.min(3, Math.max(0, s));
  } catch {
    // ignore storage errors
  }
  return 0;
}

export function setStars(index0, stars) {
  const safe = Math.min(3, Math.max(0, Math.floor(stars || 0)));
  try {
    if (safe > getStars(index0)) {
      localStorage.setItem(`${STARS_PREFIX}${index0}`, String(safe));
    }
  } catch {
    // ignore storage errors
  }
  return getStars(index0);
}

export function getTotalStars() {
  let sum = 0;
  for (let i = 0; i < LEVEL_COUNT; i++) sum += getStars(i);
  return sum;
}

export function loadMeta() {
  try {
    const raw = localStorage.getItem(META_KEY);
    if (!raw) return { derbyBest: 0, bestDistance: 0, muted: false };
    const parsed = JSON.parse(raw);
    return {
      derbyBest: Number.isFinite(parsed?.derbyBest) ? Math.max(0, Math.floor(parsed.derbyBest)) : 0,
      bestDistance: Number.isFinite(parsed?.bestDistance) ? Math.max(0, Math.floor(parsed.bestDistance)) : 0,
      muted: Boolean(parsed?.muted),
    };
  } catch {
    return { derbyBest: 0, bestDistance: 0, muted: false };
  }
}

export function saveMeta(partial) {
  const cur = loadMeta();
  const next = {
    ...cur,
    ...partial,
  };
  next.derbyBest = Math.max(cur.derbyBest, next.derbyBest || 0);
  next.bestDistance = Math.max(cur.bestDistance, next.bestDistance || 0);
  try {
    localStorage.setItem(META_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}
