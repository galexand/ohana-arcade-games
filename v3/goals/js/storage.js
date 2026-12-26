export const UNLOCKED_KEY = 'goalsUnlocked';
export const STARS_PREFIX = 'goalsStars';
export const LEADERBOARD_KEY = 'goalsLeaderboard';
export const META_KEY = 'goalsMeta';
export const LEVEL_COUNT = 12;

function safeGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
function safeSet(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } }

export function getUnlocked() {
  const n = parseInt(safeGet(UNLOCKED_KEY) || '1', 10);
  return Number.isFinite(n) ? Math.max(1, Math.min(LEVEL_COUNT, n)) : 1;
}
export function setUnlocked(n) {
  const v = Math.max(getUnlocked(), Math.min(LEVEL_COUNT, Math.round(n)));
  safeSet(UNLOCKED_KEY, String(v));
  return v;
}
export function getStars(idx) {
  const s = parseInt(safeGet(`${STARS_PREFIX}${idx}`) || '0', 10);
  return Number.isFinite(s) ? Math.max(0, Math.min(3, s)) : 0;
}
export function setStars(idx, stars) {
  const clamped = Math.max(0, Math.min(3, Math.round(stars)));
  if (clamped > getStars(idx)) safeSet(`${STARS_PREFIX}${idx}`, String(clamped));
  return getStars(idx);
}
export function loadLeaderboard() {
  const raw = safeGet(LEADERBOARD_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((e) => e && typeof e.score === 'number' && Number.isFinite(e.score))
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);
  } catch {
    return [];
  }
}
export function saveScore(name, score) {
  const cleanName = String(name || 'Lilo').trim().slice(0, 14) || 'Lilo';
  const cleanScore = Math.max(0, Math.round(Number(score) || 0));
  const board = loadLeaderboard();
  board.push({ name: cleanName, score: cleanScore });
  board.sort((a, b) => b.score - a.score);
  const trimmed = board.slice(0, 10);
  safeSet(LEADERBOARD_KEY, JSON.stringify(trimmed));
  return trimmed;
}
export function getMeta() {
  const fallback = { endlessBest: 0, muted: false, musicMuted: false, heroId: 'stitch', cupsWon: 0, fastestKmh: 0 };
  const raw = safeGet(META_KEY);
  if (!raw) return fallback;
  try {
    const p = JSON.parse(raw);
    return {
      endlessBest: Math.max(0, Math.round(Number(p?.endlessBest) || 0)),
      muted: Boolean(p?.muted),
      musicMuted: Boolean(p?.musicMuted),
      heroId: typeof p?.heroId === 'string' ? p.heroId : 'stitch',
      cupsWon: Math.max(0, Math.round(Number(p?.cupsWon) || 0)),
      fastestKmh: Math.max(0, Math.round(Number(p?.fastestKmh) || 0)),
    };
  } catch {
    return fallback;
  }
}
export function updateMeta(patch) {
  const m = { ...getMeta(), ...patch };
  safeSet(META_KEY, JSON.stringify(m));
  return m;
}
export function saveEndlessBest(score) {
  const m = getMeta();
  if (score > m.endlessBest) {
    return updateMeta({ endlessBest: Math.round(score) });
  }
  return m;
}
export function setMuted(muted) {
  return updateMeta({ muted: Boolean(muted) });
}
export function setMusicMuted(musicMuted) {
  return updateMeta({ musicMuted: Boolean(musicMuted) });
}
export function setHeroPref(heroId) {
  return updateMeta({ heroId: String(heroId || 'stitch') });
}
export function recordCupWin() {
  const m = getMeta();
  return updateMeta({ cupsWon: (m.cupsWon || 0) + 1 });
}
