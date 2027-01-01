import {
  loadLeaderboardEntries,
  readJson,
  safeGet,
  safeSet,
  saveLeaderboardEntry,
  writeJson,
} from '../../shared/engine.js';

const UNLOCK_KEY = 'superRingsUnlocked';
const SKIN_KEY = 'superRingsSkin';
const SKIN_UNLOCK_KEY = 'superRingsSkinsUnlocked';
const PREFS_KEY = 'superRingsPrefs';
export const LB_KEY = 'superRingsLeaderboard';

export function getUnlocked() {
  const n = parseInt(safeGet(UNLOCK_KEY) || '1', 10) || 1;
  return Math.max(1, Math.min(20, n));
}

export function setUnlocked(n) {
  const next = Math.max(1, Math.min(20, n));
  if (next > getUnlocked()) safeSet(UNLOCK_KEY, String(next));
}

export function getStars(n) {
  return Math.max(0, Math.min(3, parseInt(safeGet(`superRingsStars${n}`) || '0', 10) || 0));
}

export function setStars(n, stars) {
  if (stars > getStars(n)) safeSet(`superRingsStars${n}`, String(stars));
}

export function getBestTime(n) {
  const v = parseFloat(safeGet(`superRingsBestTime${n}`) || '0');
  return Number.isFinite(v) && v > 0 ? v : 0;
}

export function setBestTime(n, sec) {
  const prev = getBestTime(n);
  if (sec > 0 && (prev === 0 || sec < prev)) {
    safeSet(`superRingsBestTime${n}`, sec.toFixed(2));
  }
}

export function getEquippedSkin() {
  return safeGet(SKIN_KEY) || 'classic';
}

export function setEquippedSkin(id) {
  safeSet(SKIN_KEY, id);
}

export function getUnlockedSkins() {
  const parsed = readJson(SKIN_UNLOCK_KEY, null);
  return Array.isArray(parsed) && parsed.length ? parsed : ['classic'];
}

export function syncSkinUnlocks(skins) {
  const unlockedLevel = getUnlocked();
  const have = getUnlockedSkins().slice();
  let changed = false;
  for (const s of skins) {
    if (s.unlockLevel <= unlockedLevel && !have.includes(s.id)) {
      have.push(s.id);
      changed = true;
    }
  }
  if (changed) {
    writeJson(SKIN_UNLOCK_KEY, have);
  }
  return have;
}

export function recordLevelWin(levelNum, stars, timeSec, skins) {
  const before = syncSkinUnlocks(skins);
  setStars(levelNum, stars);
  setBestTime(levelNum, timeSec);
  if (levelNum < 20 && levelNum >= getUnlocked()) {
    setUnlocked(levelNum + 1);
  }
  const after = syncSkinUnlocks(skins);
  const newSkin = skins.find((s) => !before.includes(s.id) && after.includes(s.id)) || null;
  return { unlockedSkins: after, newSkinId: newSkin ? newSkin.id : null };
}

const DEFAULT_PREFS = {
  muted: false,
  musicMuted: false,
  endlessBestScore: 0,
  endlessBestDist: 0,
};

export function loadPrefs() {
  const p = readJson(PREFS_KEY, null);
  if (!p || typeof p !== 'object') return { ...DEFAULT_PREFS };
  return {
    muted: Boolean(p.muted),
    musicMuted: Boolean(p.musicMuted),
    endlessBestScore: Number.isFinite(p.endlessBestScore) ? Math.max(0, Math.floor(p.endlessBestScore)) : 0,
    endlessBestDist: Number.isFinite(p.endlessBestDist) ? Math.max(0, Math.floor(p.endlessBestDist)) : 0,
  };
}

export function savePrefs(partial) {
  const cur = loadPrefs();
  const merged = { ...cur, ...partial };
  merged.endlessBestScore = Math.max(cur.endlessBestScore, Math.floor(merged.endlessBestScore || 0));
  merged.endlessBestDist = Math.max(cur.endlessBestDist, Math.floor(merged.endlessBestDist || 0));
  writeJson(PREFS_KEY, merged);
  return merged;
}

export function recordEndlessRun(score, distM) {
  return savePrefs({
    endlessBestScore: Math.max(0, Math.floor(score || 0)),
    endlessBestDist: Math.max(0, Math.floor(distM || 0)),
  });
}

export function loadLeaderboard() {
  return loadLeaderboardEntries(LB_KEY, 10);
}

export function addLeaderboardEntry({ name, score, dist = 0, mode = 'endless', skin = 'classic' }) {
  const safeName = String(name || 'Roller').trim().slice(0, 14) || 'Roller';
  return saveLeaderboardEntry(
    LB_KEY,
    {
      name: safeName,
      score: Math.max(0, Math.floor(score || 0)),
      meta: { dist: Math.max(0, Math.floor(dist || 0)), mode, skin },
    },
    10,
  );
}
