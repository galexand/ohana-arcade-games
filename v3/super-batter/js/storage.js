import {
  loadLeaderboardEntries,
  readJson,
  safeGet,
  safeSet,
  saveLeaderboardEntry,
  writeJson,
} from '../../shared/engine.js';
import { LEVEL_COUNT } from './engine/levels.js';

export const UNLOCKED_KEY = 'superBatterUnlocked';
export const STARS_PREFIX = 'superBatterStars';
export const META_KEY = 'superBatterMeta';
export const LB_KEY = 'superBatterLeaderboard';

export function getUnlocked() {
  const n = parseInt(safeGet(UNLOCKED_KEY) || '1', 10);
  if (Number.isFinite(n)) return Math.min(LEVEL_COUNT, Math.max(1, n));
  return 1;
}

export function setUnlocked(n) {
  const safe = Math.min(LEVEL_COUNT, Math.max(1, Math.floor(n || 1)));
  const prev = getUnlocked();
  if (safe > prev) safeSet(UNLOCKED_KEY, String(safe));
  return getUnlocked();
}

export function getStars(index0) {
  const s = parseInt(safeGet(`${STARS_PREFIX}${index0}`) || '0', 10);
  if (Number.isFinite(s)) return Math.min(3, Math.max(0, s));
  return 0;
}

export function setStars(index0, stars) {
  const safe = Math.min(3, Math.max(0, Math.floor(stars || 0)));
  if (safe > getStars(index0)) {
    safeSet(`${STARS_PREFIX}${index0}`, String(safe));
  }
  return getStars(index0);
}

export function getTotalStars() {
  let sum = 0;
  for (let i = 0; i < LEVEL_COUNT; i++) sum += getStars(i);
  return sum;
}

const DEFAULT_META = {
  derbyBest: 0,
  blitzBest: 0,
  bestDistance: 0,
  batter: 'exp608',
  muted: false,
  musicMuted: false,
};

export function loadMeta() {
  const parsed = readJson(META_KEY, null);
  if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_META };
  return {
    derbyBest: Number.isFinite(parsed.derbyBest) ? Math.max(0, Math.floor(parsed.derbyBest)) : 0,
    blitzBest: Number.isFinite(parsed.blitzBest) ? Math.max(0, Math.floor(parsed.blitzBest)) : 0,
    bestDistance: Number.isFinite(parsed.bestDistance) ? Math.max(0, Math.floor(parsed.bestDistance)) : 0,
    batter: typeof parsed.batter === 'string' ? parsed.batter : 'exp608',
    muted: Boolean(parsed.muted),
    musicMuted: Boolean(parsed.musicMuted),
  };
}

export function saveMeta(partial) {
  const cur = loadMeta();
  const next = {
    ...cur,
    ...partial,
  };
  next.derbyBest = Math.max(cur.derbyBest, Math.floor(next.derbyBest || 0));
  next.blitzBest = Math.max(cur.blitzBest, Math.floor(next.blitzBest || 0));
  next.bestDistance = Math.max(cur.bestDistance, Math.floor(next.bestDistance || 0));
  writeJson(META_KEY, next);
  return next;
}

export function loadLeaderboard() {
  return loadLeaderboardEntries(LB_KEY, 10);
}

export function addLeaderboardEntry({ name, score, dist = 0, mode = 'derby', batter = 'exp608' }) {
  const safeName = String(name || 'Slugger').trim().slice(0, 14) || 'Slugger';
  return saveLeaderboardEntry(
    LB_KEY,
    {
      name: safeName,
      score: Math.max(0, Math.floor(score || 0)),
      meta: {
        dist: Math.max(0, Math.floor(dist || 0)),
        mode,
        batter,
      },
    },
    10,
  );
}
