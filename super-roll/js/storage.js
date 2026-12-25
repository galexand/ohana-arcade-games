export const UNLOCKED_KEY = 'superRollUnlocked';
export const STARS_PREFIX = 'superRollStars';
export const BEST_PREFIX = 'superRollBestTime';
export const META_KEY = 'superRollMeta';

function safeGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
function safeSet(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } }

export function getUnlocked() {
  const n = parseInt(safeGet(UNLOCKED_KEY) || '1', 10);
  return Number.isFinite(n) ? Math.max(1, Math.min(20, n)) : 1;
}
export function setUnlocked(n) {
  const v = Math.max(getUnlocked(), Math.min(20, Math.round(n)));
  safeSet(UNLOCKED_KEY, String(v));
  return v;
}
export function getStars(n) {
  const s = parseInt(safeGet(`${STARS_PREFIX}${n}`) || '0', 10);
  return Number.isFinite(s) ? Math.max(0, Math.min(3, s)) : 0;
}
export function setStars(n, stars) {
  const c = Math.max(0, Math.min(3, Math.round(stars)));
  if (c > getStars(n)) safeSet(`${STARS_PREFIX}${n}`, String(c));
  return getStars(n);
}
export function getBestTime(n) {
  const v = parseFloat(safeGet(`${BEST_PREFIX}${n}`) || '');
  return Number.isFinite(v) && v > 0 ? v : null;
}
export function setBestTime(n, sec) {
  const prev = getBestTime(n);
  if (prev === null || sec < prev) safeSet(`${BEST_PREFIX}${n}`, String(Number(sec.toFixed(2))));
  return getBestTime(n);
}
export function getMeta() {
  const raw = safeGet(META_KEY);
  if (!raw) return { skin: 'stitch', muted: false };
  try {
    const p = JSON.parse(raw);
    const skin = ['stitch', 'angel', 'reuben', 'leroy'].includes(p?.skin) ? p.skin : 'stitch';
    return { skin, muted: Boolean(p?.muted) };
  } catch {
    return { skin: 'stitch', muted: false };
  }
}
export function setPrefs(patch) {
  const m = getMeta();
  if (['stitch', 'angel', 'reuben', 'leroy'].includes(patch.skin)) m.skin = patch.skin;
  if (typeof patch.muted === 'boolean') m.muted = patch.muted;
  safeSet(META_KEY, JSON.stringify(m));
  return m;
}
