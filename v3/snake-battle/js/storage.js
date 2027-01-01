import {
  loadLeaderboardEntries,
  readJson,
  safeGet,
  safeSet,
  saveLeaderboardEntry,
  writeJson,
} from '../../shared/engine.js';

const BEST_KEY = 'snakeBattleBest';
const LB_KEY = 'snakeBattleLeaderboard';
const PREFS_KEY = 'snakeBattlePrefs';

const DEFAULT_PREFS = {
  skin: 'stitch',
  p2Skin: 'dragon',
  arena: 'jungle',
  mode: 'endless',
  muted: false,
  musicMuted: false,
  royaleWins: 0,
};

export function getBest() {
  const val = parseInt(safeGet(BEST_KEY) || '0', 10);
  return Number.isFinite(val) && val > 0 ? val : 0;
}

export function setBest(score) {
  const clean = Math.max(0, Math.floor(score || 0));
  safeSet(BEST_KEY, String(clean));
  return clean;
}

export function loadLeaderboard() {
  return loadLeaderboardEntries(LB_KEY, 10);
}

export function saveLeaderboard(entries) {
  const clean = Array.isArray(entries) ? entries.slice(0, 10) : [];
  writeJson(LB_KEY, clean);
  return clean;
}

export function addLeaderboardEntry({ name, score, length = 0, kills = 0, mode = 'endless', skin = 'stitch' }) {
  const safeName = String(name || 'Snake').trim().slice(0, 12) || 'Snake';
  return saveLeaderboardEntry(
    LB_KEY,
    {
      name: safeName,
      score: Math.max(0, Math.floor(score || 0)),
      meta: {
        length: Math.max(0, Math.floor(length || 0)),
        kills: Math.max(0, Math.floor(kills || 0)),
        mode,
        skin,
      },
    },
    10,
  );
}

export function loadPrefs() {
  const parsed = readJson(PREFS_KEY, null);
  if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_PREFS };
  return {
    skin: typeof parsed.skin === 'string' ? parsed.skin : DEFAULT_PREFS.skin,
    p2Skin: typeof parsed.p2Skin === 'string' ? parsed.p2Skin : DEFAULT_PREFS.p2Skin,
    arena: typeof parsed.arena === 'string' ? parsed.arena : DEFAULT_PREFS.arena,
    mode: typeof parsed.mode === 'string' ? parsed.mode : DEFAULT_PREFS.mode,
    muted: Boolean(parsed.muted),
    musicMuted: Boolean(parsed.musicMuted),
    royaleWins: Number.isFinite(parsed.royaleWins) ? Math.max(0, Math.floor(parsed.royaleWins)) : 0,
  };
}

export function savePrefs(partial) {
  const merged = { ...loadPrefs(), ...partial };
  writeJson(PREFS_KEY, merged);
  return merged;
}

export function recordRoyaleWin() {
  const cur = loadPrefs();
  return savePrefs({ royaleWins: (cur.royaleWins || 0) + 1 }).royaleWins;
}
