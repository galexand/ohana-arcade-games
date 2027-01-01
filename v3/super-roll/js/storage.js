import {
  loadLeaderboardEntries,
  readJson,
  safeGet,
  safeSet,
  saveLeaderboardEntry,
  writeJson,
} from '../../shared/engine.js';

export const UNLOCKED_KEY = 'superRollUnlocked';
export const STARS_PREFIX = 'superRollStars';
export const BEST_PREFIX = 'superRollBestTime';
export const META_KEY = 'superRollMeta';
export const LB_KEY = 'superRollLeaderboard';

const VALID_SKINS = ['stitch', 'angel', 'reuben', 'leroy'];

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
  const p = readJson(META_KEY, null);
  if (!p || typeof p !== 'object') {
    return {
      skin: 'stitch',
      muted: false,
      musicMuted: false,
      endlessBestScore: 0,
      endlessBestDist: 0,
    };
  }
  return {
    skin: VALID_SKINS.includes(p.skin) ? p.skin : 'stitch',
    muted: Boolean(p.muted),
    musicMuted: Boolean(p.musicMuted),
    endlessBestScore: Number.isFinite(p.endlessBestScore) ? Math.max(0, Math.floor(p.endlessBestScore)) : 0,
    endlessBestDist: Number.isFinite(p.endlessBestDist) ? Math.max(0, Math.floor(p.endlessBestDist)) : 0,
  };
}

export function setPrefs(patch) {
  const m = getMeta();
  if (VALID_SKINS.includes(patch.skin)) m.skin = patch.skin;
  if (typeof patch.muted === 'boolean') m.muted = patch.muted;
  if (typeof patch.musicMuted === 'boolean') m.musicMuted = patch.musicMuted;
  if (Number.isFinite(patch.endlessBestScore)) {
    m.endlessBestScore = Math.max(m.endlessBestScore, Math.max(0, Math.floor(patch.endlessBestScore)));
  }
  if (Number.isFinite(patch.endlessBestDist)) {
    m.endlessBestDist = Math.max(m.endlessBestDist, Math.max(0, Math.floor(patch.endlessBestDist)));
  }
  writeJson(META_KEY, m);
  return m;
}

export function recordEndlessRun(score, distM) {
  return setPrefs({
    endlessBestScore: Math.max(0, Math.floor(score || 0)),
    endlessBestDist: Math.max(0, Math.floor(distM || 0)),
  });
}

export function loadLeaderboard() {
  return loadLeaderboardEntries(LB_KEY, 10);
}

export function addLeaderboardEntry({ name, score, dist = 0, skin = 'stitch' }) {
  const safeName = String(name || 'Ohana').trim().slice(0, 14) || 'Ohana';
  return saveLeaderboardEntry(
    LB_KEY,
    {
      name: safeName,
      score: Math.max(0, Math.floor(score || 0)),
      meta: { dist: Math.max(0, Math.floor(dist || 0)), skin },
    },
    10,
  );
}
