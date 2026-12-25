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
    bestStreak: 0,
    muted: false,
    difficulty: 'normal',
    arena: 'beach',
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
    return {
      records,
      tournamentWins: Math.max(0, Math.round(Number(p?.tournamentWins) || 0)),
      bestStreak: Math.max(0, Math.round(Number(p?.bestStreak) || 0)),
      muted: Boolean(p?.muted),
      difficulty: ['easy', 'normal', 'grandmaster'].includes(p?.difficulty) ? p.difficulty : 'normal',
      arena: ['beach', 'volcano', 'ice', 'galactic'].includes(p?.arena) ? p.arena : 'beach',
    };
  } catch {
    return base;
  }
}

export function saveProgress(prog) {
  safeSet(PROGRESS_KEY, JSON.stringify(prog));
  return prog;
}

export function recordMatchResult(winnerId, loserId, isTournamentWin = false) {
  const prog = loadProgress();
  if (winnerId === 'stitch') addLegacyResult('S', true);
  if (winnerId === 'reuben') addLegacyResult('R', true);
  if (loserId === 'stitch') addLegacyResult('S', false);
  if (loserId === 'reuben') addLegacyResult('R', false);

  if (prog.records[winnerId]) prog.records[winnerId].w += 1;
  if (prog.records[loserId]) prog.records[loserId].l += 1;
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
  if (['easy', 'normal', 'grandmaster'].includes(patch.difficulty)) prog.difficulty = patch.difficulty;
  if (['beach', 'volcano', 'ice', 'galactic'].includes(patch.arena)) prog.arena = patch.arena;
  return saveProgress(prog);
}
