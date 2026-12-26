/**
 * Ohana Arcade • Carbon v3 Shared Safe Storage, Leaderboard & i18n Parity Helpers
 */

export function safeGet(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function safeSet(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function readJson(key, fallback) {
  const raw = safeGet(key);
  if (!raw) return typeof fallback === 'function' ? fallback() : fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return typeof fallback === 'function' ? fallback() : fallback;
  }
}

export function writeJson(key, data) {
  return safeSet(key, JSON.stringify(data));
}

export function loadLeaderboardEntries(key, limit = 10, lowerIsBetter = false) {
  const parsed = readJson(key, []);
  if (!Array.isArray(parsed)) return [];
  return parsed
    .filter((e) => e && typeof e.score === 'number' && Number.isFinite(e.score))
    .sort((a, b) => (lowerIsBetter ? a.score - b.score : b.score - a.score))
    .slice(0, limit);
}

export function saveLeaderboardEntry(key, { name, score, meta = {} }, limit = 10, lowerIsBetter = false) {
  const cleanName = String(name || 'Ohana').trim().slice(0, 18) || 'Ohana';
  const cleanScore = Math.max(0, Math.round(Number(score) || 0));
  const entry = {
    name: cleanName,
    score: cleanScore,
    ...meta,
    date: new Date().toLocaleDateString(),
  };
  const board = loadLeaderboardEntries(key, limit * 2, lowerIsBetter);
  board.push(entry);
  board.sort((a, b) => (lowerIsBetter ? a.score - b.score : b.score - a.score));
  const trimmed = board.slice(0, limit);
  writeJson(key, trimmed);
  return trimmed;
}

/**
 * Validates 100% key parity between two language packs (default EN & RO).
 * Throws a descriptive Error if any key is missing in either language.
 */
export function assertI18nParity(dict, langA = 'en', langB = 'ro') {
  const a = Object.keys(dict[langA] || {});
  const b = Object.keys(dict[langB] || {});
  const missB = a.filter((k) => !(k in dict[langB]));
  const missA = b.filter((k) => !(k in dict[langA]));
  if (missB.length > 0 || missA.length > 0) {
    throw new Error(
      `i18n parity mismatch — missing in ${langB}: [${missB.join(', ')}]; missing in ${langA}: [${missA.join(', ')}]`,
    );
  }
  return true;
}
