import {
  loadLeaderboardEntries,
  readJson,
  safeGet,
  safeSet,
  saveLeaderboardEntry,
  writeJson,
} from '../../shared/engine.js';

export const UNLOCKED_KEY = 'superCookingUnlocked';
export const STARS_PREFIX = 'superCookingStars';
export const META_KEY = 'superCookingMeta';
export const LB_KEY = 'superCookingLeaderboard';
export const MAX_RECIPES = 8;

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

const DEFAULT_META = {
  rushBest: 0,
  vipBest: 0,
  chef: 'capy',
  muted: false,
  musicMuted: false,
};

export function getMeta() {
  const p = readJson(META_KEY, null);
  if (!p || typeof p !== 'object') return { ...DEFAULT_META };
  return {
    rushBest: Math.max(0, Math.round(Number(p.rushBest) || 0)),
    vipBest: Math.max(0, Math.round(Number(p.vipBest) || 0)),
    chef: typeof p.chef === 'string' ? p.chef : 'capy',
    muted: Boolean(p.muted),
    musicMuted: Boolean(p.musicMuted),
  };
}

export function saveMeta(partial) {
  const cur = getMeta();
  const next = { ...cur, ...partial };
  next.rushBest = Math.max(cur.rushBest, Math.round(Number(next.rushBest) || 0));
  next.vipBest = Math.max(cur.vipBest, Math.round(Number(next.vipBest) || 0));
  writeJson(META_KEY, next);
  return next;
}

export function saveRushBest(score) {
  return saveMeta({ rushBest: score });
}

export function saveVipBest(score) {
  return saveMeta({ vipBest: score });
}

export function setMuted(muted) {
  return saveMeta({ muted: Boolean(muted) });
}

export function setMusicMuted(musicMuted) {
  return saveMeta({ musicMuted: Boolean(musicMuted) });
}

export function setChef(chef) {
  return saveMeta({ chef: String(chef || 'capy') });
}

export function loadLeaderboard() {
  return loadLeaderboardEntries(LB_KEY, 10);
}

export function addLeaderboardEntry({ name, score, mode = 'story', chef = 'capy', grade = 'A' }) {
  const safeName = String(name || 'Chef').trim().slice(0, 14) || 'Chef';
  return saveLeaderboardEntry(
    LB_KEY,
    {
      name: safeName,
      score: Math.max(0, Math.round(Number(score) || 0)),
      meta: { mode, chef, grade },
    },
    10,
  );
}
