export const LEGACY_S_KEY = 'ohanaSumoRecordS';
export const LEGACY_R_KEY = 'ohanaSumoRecordR';
export const PROGRESS_KEY = 'ohanaSumoProgress';

function safeGet(k) {
  try { return localStorage.getItem(k); } catch { return null; }
}
function safeSet(k, v) {
  try { localStorage.setItem(k, v); return true; } catch { return false; }
}

export function getLegacyRecord(code) {
  const key = code === 'R' ? LEGACY_R_KEY : LEGACY_S_KEY;
  const raw = safeGet(key);
  if (!raw) return { w: 0, l: 0 };
  const [w, l] = raw.split(',').map((n) => Math.max(0, Math.round(Number(n) || 0)));
  return { w: w || 0, l: l || 0 };
}

export function addLegacyResult(code, won) {
  const key = code === 'R' ? LEGACY_R_KEY : LEGACY_S_KEY;
  const rec = getLegacyRecord(code);
  if (won) rec.w += 1;
  else rec.l += 1;
  safeSet(key, `${rec.w},${rec.l}`);
  return rec;
}

function defaultProgress() {
  return {
    records: {
      stitch: getLegacyRecord('S'),
      reuben: getLegacyRecord('R'),
      angel: { w: 0, l: 0 },
      gantu: { w: 0, l: 0 },
    },
    tournamentWins: 0,
    currentStreak: 0,
    bestStreak: 0,
    muted: false,
    musicMuted: false,
    difficulty: 'normal',
    arena: 'beach',
    p2Id: 'reuben',
  };
}

export function loadProgress() {
  const raw = safeGet(PROGRESS_KEY);
  const base = defaultProgress();
  if (!raw) return base;
  try {
    const p = JSON.parse(raw);
    const records = { ...base.records };
    if (p?.records && typeof p.records === 'object') {
      for (const id of ['stitch', 'reuben', 'angel', 'gantu']) {
        if (p.records[id]) {
          records[id] = {
            w: Math.max(0, Math.round(Number(p.records[id].w) || 0)),
            l: Math.max(0, Math.round(Number(p.records[id].l) || 0)),
          };
        }
      }
    }
    // Keep Stitch/Reuben records synced with legacy keys if legacy keys exist
    if (safeGet(LEGACY_S_KEY)) records.stitch = getLegacyRecord('S');
    if (safeGet(LEGACY_R_KEY)) records.reuben = getLegacyRecord('R');

    return {
      records,
      tournamentWins: Math.max(0, Math.round(Number(p?.tournamentWins) || 0)),
      currentStreak: Math.max(0, Math.round(Number(p?.currentStreak) || 0)),
      bestStreak: Math.max(0, Math.round(Number(p?.bestStreak) || 0)),
      muted: Boolean(p?.muted),
      musicMuted: Boolean(p?.musicMuted),
      difficulty: ['easy', 'normal', 'grandmaster'].includes(p?.difficulty) ? p.difficulty : 'normal',
      arena: ['beach', 'volcano', 'ice', 'galactic'].includes(p?.arena) ? p.arena : 'beach',
      p2Id: ['stitch', 'reuben', 'angel', 'gantu'].includes(p?.p2Id) ? p.p2Id : 'reuben',
    };
  } catch {
    return base;
  }
}

export function saveProgress(prog) {
  safeSet(PROGRESS_KEY, JSON.stringify(prog));
  return prog;
}

/**
 * Records match outcome.
 * When `options` is omitted (legacy / 2P Versus), both winner and loser fighter records update.
 * When `options.onlyFighterId` is passed (1P vs CPU), only the human player's fighter record and win-streak update.
 */
export function recordMatchResult(winnerId, loserId, isTournamentWin = false, options = null) {
  const prog = loadProgress();
  const onlyId = options?.onlyFighterId || null;

  const creditWin = !onlyId || onlyId === winnerId;
  const creditLoss = !onlyId || onlyId === loserId;

  if (creditWin) {
    if (winnerId === 'stitch') addLegacyResult('S', true);
    if (winnerId === 'reuben') addLegacyResult('R', true);
    if (prog.records[winnerId]) prog.records[winnerId].w += 1;
  }
  if (creditLoss) {
    if (loserId === 'stitch') addLegacyResult('S', false);
    if (loserId === 'reuben') addLegacyResult('R', false);
    if (prog.records[loserId]) prog.records[loserId].l += 1;
  }

  if (onlyId) {
    if (onlyId === winnerId) {
      prog.currentStreak = (prog.currentStreak || 0) + 1;
      prog.bestStreak = Math.max(prog.bestStreak || 0, prog.currentStreak);
    } else {
      prog.currentStreak = 0;
    }
  } else {
    prog.currentStreak = (prog.currentStreak || 0) + 1;
    prog.bestStreak = Math.max(prog.bestStreak || 0, prog.currentStreak);
  }

  if (isTournamentWin) prog.tournamentWins += 1;
  return saveProgress(prog);
}

export function getFighterRecord(fighterId) {
  if (fighterId === 'stitch') return getLegacyRecord('S');
  if (fighterId === 'reuben') return getLegacyRecord('R');
  const prog = loadProgress();
  return prog.records[fighterId] || { w: 0, l: 0 };
}

export function setPrefs(patch) {
  const prog = loadProgress();
  if (typeof patch.muted === 'boolean') prog.muted = patch.muted;
  if (typeof patch.musicMuted === 'boolean') prog.musicMuted = patch.musicMuted;
  if (['easy', 'normal', 'grandmaster'].includes(patch.difficulty)) prog.difficulty = patch.difficulty;
  if (['beach', 'volcano', 'ice', 'galactic'].includes(patch.arena)) prog.arena = patch.arena;
  if (['stitch', 'reuben', 'angel', 'gantu'].includes(patch.p2Id)) prog.p2Id = patch.p2Id;
  return saveProgress(prog);
}
