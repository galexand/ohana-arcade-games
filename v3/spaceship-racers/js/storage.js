// LocalStorage persistence for SpaceShip Racers best times & cleared circuits.

const BESTS_KEY = 'spaceshipRacers2Bests';
const SCORES_KEY = 'spaceshipRacers3Scores';
const CLEARED_KEY = 'spaceshipRacers2Cleared';
const CUP_KEY = 'spaceshipRacers3CupWon';

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) { return fallback; }
}
function writeJSON(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
}

export function getBestTime(levelIdx) {
  const map = readJSON(BESTS_KEY, {});
  const val = map[levelIdx];
  return typeof val === 'number' ? val : null;
}

export function saveBestTime(levelIdx, sec) {
  const map = readJSON(BESTS_KEY, {});
  const prev = map[levelIdx];
  const isNew = typeof prev !== 'number' || sec < prev;
  if (isNew) {
    map[levelIdx] = sec;
    writeJSON(BESTS_KEY, map);
  }
  return isNew;
}

export function markLevelCleared(levelIdx) {
  const set = new Set(readJSON(CLEARED_KEY, []));
  set.add(levelIdx);
  writeJSON(CLEARED_KEY, Array.from(set));
}

export function isLevelCleared(levelIdx) {
  return readJSON(CLEARED_KEY, []).includes(levelIdx);
}

export function getBestScore(levelIdx) {
  const map = readJSON(SCORES_KEY, {});
  const val = map[levelIdx];
  return typeof val === 'number' ? val : 0;
}

export function saveBestScore(levelIdx, score) {
  const map = readJSON(SCORES_KEY, {});
  if (score > (map[levelIdx] || 0)) {
    map[levelIdx] = score;
    writeJSON(SCORES_KEY, map);
  }
}

export function saveCupWon() {
  try { localStorage.setItem(CUP_KEY, '1'); } catch (e) {}
}

export function isCupWon() {
  try { return localStorage.getItem(CUP_KEY) === '1'; } catch (e) { return false; }
}

export function formatTime(sec) {
  if (typeof sec !== 'number' || !isFinite(sec) || sec < 0) return '--:--.--';
  const ms = Math.round(sec * 1000);
  const m = Math.floor(ms / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const cs = Math.floor((ms % 1000) / 10);
  return `${m}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}
