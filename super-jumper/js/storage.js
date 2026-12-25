// LocalStorage persistence for unlocked worlds, star ratings & high scores.

const UNLOCK_KEY = 'superJumper2Unlocked';
const STARS_KEY = 'superJumper2Stars';
const FRIENDS_KEY = 'superJumper2Friends';
const SCORES_KEY = 'superJumper2Scores';
const NAME_KEY = 'superJumper2LastName';

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) { return fallback; }
}

function writeJSON(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
}

export function getUnlockedWorlds() {
  const raw = parseInt(localStorage.getItem(UNLOCK_KEY) || '12', 10); // All worlds selectable for family fun
  return Math.max(1, Math.min(12, isNaN(raw) ? 12 : raw));
}

export function unlockWorld(worldIndex) {
  const next = Math.min(12, Math.max(getUnlockedWorlds(), worldIndex + 1));
  try { localStorage.setItem(UNLOCK_KEY, String(next)); } catch (e) {}
}

export function getWorldStars() {
  return readJSON(STARS_KEY, {});
}

export function saveWorldStars(worldIndex, stars) {
  const map = getWorldStars();
  const prev = map[worldIndex] || 0;
  if (stars > prev) {
    map[worldIndex] = Math.min(3, stars);
    writeJSON(STARS_KEY, map);
  }
}

export function getWorldFriends() {
  return readJSON(FRIENDS_KEY, {});
}

export function saveWorldFriend(worldIndex, code) {
  if (!code) return;
  const map = getWorldFriends();
  map[worldIndex] = code;
  writeJSON(FRIENDS_KEY, map);
}

export function getScores() {
  return readJSON(SCORES_KEY, []);
}

export function saveScore(name, score, coins, worldNum) {
  const cleanName = (name || 'OHANA').trim().slice(0, 12).toUpperCase() || 'OHANA';
  try { localStorage.setItem(NAME_KEY, cleanName); } catch (e) {}
  const list = getScores();
  list.push({ name: cleanName, score, coins, world: worldNum, date: Date.now() });
  list.sort((a, b) => b.score - a.score);
  const top = list.slice(0, 10);
  writeJSON(SCORES_KEY, top);
  return top;
}

export function getLastPlayerName() {
  try { return localStorage.getItem(NAME_KEY) || ''; } catch (e) { return ''; }
}
