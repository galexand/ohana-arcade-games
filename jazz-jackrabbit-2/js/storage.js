// LocalStorage persistence for unlocks, star ratings, Top-10 leaderboard & name.

const UNLOCK_KEY = 'jazz2Unlocked';
const STARS_KEY = 'jazz2Stars';
const LB_KEY = 'jazz2Leaderboard';
const NAME_KEY = 'jazz2LastName';

export function getUnlockedWorlds() {
  try {
    const v = Number(localStorage.getItem(UNLOCK_KEY) || '1');
    return Math.max(1, Math.min(6, Number.isFinite(v) ? v : 1));
  } catch (e) {
    return 1;
  }
}

export function unlockWorld(worldIdx1Based) {
  try {
    const cur = getUnlockedWorlds();
    if (worldIdx1Based > cur) {
      localStorage.setItem(UNLOCK_KEY, String(Math.min(6, worldIdx1Based)));
    }
  } catch (e) {}
}

export function getWorldStars() {
  try {
    const raw = localStorage.getItem(STARS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.from({ length: 6 }, (_, i) => Number(parsed[i] || 0));
  } catch (e) {
    return [0, 0, 0, 0, 0, 0];
  }
}

export function saveWorldStars(worldIdx, stars) {
  try {
    const arr = getWorldStars();
    if (stars > arr[worldIdx]) {
      arr[worldIdx] = Math.min(3, Math.max(1, stars));
      localStorage.setItem(STARS_KEY, JSON.stringify(arr));
    }
  } catch (e) {}
}

export function getLeaderboard() {
  try {
    const raw = localStorage.getItem(LB_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch (e) {
    return [];
  }
}

export function addLeaderboardEntry(entry) {
  const list = getLeaderboard();
  list.push({
    name: (entry.name || 'Player').slice(0, 20),
    score: Math.round(entry.score || 0),
    mode: entry.mode || '1P',
    world: entry.world || 1,
    at: Date.now(),
  });
  list.sort((a, b) => b.score - a.score);
  const top = list.slice(0, 10);
  try {
    localStorage.setItem(LB_KEY, JSON.stringify(top));
    localStorage.setItem(NAME_KEY, (entry.name || '').slice(0, 20));
  } catch (e) {}
  return top;
}

export function getLastPlayerName() {
  try { return localStorage.getItem(NAME_KEY) || ''; } catch (e) { return ''; }
}
