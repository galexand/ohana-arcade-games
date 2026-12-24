const BEST_KEY = 'snakeBattleBest';
const LB_KEY = 'snakeBattleLeaderboard';
const PREFS_KEY = 'snakeBattlePrefs';

const DEFAULT_PREFS = {
  skin: 'stitch',
  arena: 'jungle',
  mode: 'endless',
  muted: false,
};

export function getBest() {
  try {
    const val = parseInt(localStorage.getItem(BEST_KEY) || '0', 10);
    return Number.isFinite(val) && val > 0 ? val : 0;
  } catch {
    return 0;
  }
}

export function setBest(score) {
  try {
    const clean = Math.max(0, Math.floor(score));
    localStorage.setItem(BEST_KEY, String(clean));
    return clean;
  } catch {
    return 0;
  }
}

export function loadLeaderboard() {
  try {
    const raw = localStorage.getItem(LB_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLeaderboard(entries) {
  try {
    const clean = Array.isArray(entries) ? entries.slice(0, 10) : [];
    localStorage.setItem(LB_KEY, JSON.stringify(clean));
    return clean;
  } catch {
    return [];
  }
}

export function addLeaderboardEntry({ name, score, length = 0, kills = 0, mode = 'endless', skin = 'stitch' }) {
  const board = loadLeaderboard();
  const safeName = String(name || 'Snake').trim().slice(0, 12) || 'Snake';
  board.push({
    name: safeName,
    score: Math.max(0, Math.floor(score || 0)),
    length: Math.max(0, Math.floor(length || 0)),
    kills: Math.max(0, Math.floor(kills || 0)),
    mode,
    skin,
  });
  board.sort((a, b) => (b.score || 0) - (a.score || 0));
  return saveLeaderboard(board.slice(0, 10));
}

export function loadPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const parsed = JSON.parse(raw);
    return {
      skin: typeof parsed.skin === 'string' ? parsed.skin : DEFAULT_PREFS.skin,
      arena: typeof parsed.arena === 'string' ? parsed.arena : DEFAULT_PREFS.arena,
      mode: typeof parsed.mode === 'string' ? parsed.mode : DEFAULT_PREFS.mode,
      muted: Boolean(parsed.muted),
    };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function savePrefs(partial) {
  const merged = { ...loadPrefs(), ...partial };
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(merged));
  } catch {
    // ignore storage errors
  }
  return merged;
}
