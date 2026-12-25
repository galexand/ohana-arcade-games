export const UNLOCKED_KEY = 'superCookingUnlocked';
export const STARS_PREFIX = 'superCookingStars';
export const META_KEY = 'superCookingMeta';
export const MAX_RECIPES = 8;

function safeGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
function safeSet(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } }

export function getUnlocked() {
  const raw = parseInt(safeGet(UNLOCKED_KEY) || '1', 10);
  if (!Number.isFinite(raw)) return 1;
  return Math.max(1, Math.min(MAX_RECIPES, raw));
}

export function setUnlocked(n) {
  const val = Math.max(getUnlocked(), Math.min(MAX_RECIPES, Math.round(n)));
  safeSet(UNLOCKED_KEY, String(val));
  return val;
}

export function getStars(idx) {
  const raw = parseInt(safeGet(`${STARS_PREFIX}${idx}`) || '0', 10);
  if (!Number.isFinite(raw)) return 0;
  return Math.max(0, Math.min(3, raw));
}

export function setStars(idx, stars) {
  const clamped = Math.max(0, Math.min(3, Math.round(stars)));
  if (clamped > getStars(idx)) {
    safeSet(`${STARS_PREFIX}${idx}`, String(clamped));
  }
  return getStars(idx);
}

export function allClassicMastered() {
  for (let i = 0; i < 6; i++) {
    if (getStars(i) < 3) return false;
  }
  return true;
}

export function getMeta() {
  const raw = safeGet(META_KEY);
  if (!raw) return { rushBest: 0, muted: false };
  try {
    const p = JSON.parse(raw);
    return {
      rushBest: Math.max(0, Math.round(Number(p?.rushBest) || 0)),
      muted: Boolean(p?.muted),
    };
  } catch {
    return { rushBest: 0, muted: false };
  }
}

export function saveRushBest(score) {
  const meta = getMeta();
  const clean = Math.max(0, Math.round(Number(score) || 0));
  if (clean > meta.rushBest) {
    meta.rushBest = clean;
    safeSet(META_KEY, JSON.stringify(meta));
  }
  return meta;
}

export function setMuted(muted) {
  const meta = getMeta();
  meta.muted = Boolean(muted);
  safeSet(META_KEY, JSON.stringify(meta));
  return meta;
}
