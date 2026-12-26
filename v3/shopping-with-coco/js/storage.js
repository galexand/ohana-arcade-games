export const LEADERBOARD_KEY = 'supermarketLeaderboard';
export const PROGRESS_KEY = 'supermarketIsoProgress';

const VALID_SHOPPERS = ['bunicul', 'coco', 'stitch', 'lilo'];

function safeGet(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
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

export function saveScore(name, score, level = 1) {
  const cleanName = String(name || 'Shopper').trim().slice(0, 18) || 'Shopper';
  const cleanScore = Math.max(0, Math.round(Number(score) || 0));
  const cleanLevel = Math.max(1, Math.min(99, Math.round(Number(level) || 1)));
  const entry = {
    name: cleanName,
    score: cleanScore,
    level: cleanLevel,
    date: new Date().toLocaleDateString(),
  };
  const board = loadLeaderboard();
  board.push(entry);
  board.sort((a, b) => b.score - a.score);
  const trimmed = board.slice(0, 10);
  safeSet(LEADERBOARD_KEY, JSON.stringify(trimmed));
  return trimmed;
}

const DEFAULT_PROGRESS = {
  unlockedLevel: 1,
  bestStars: {},
  bestScores: {},
  bestSweepScore: 0,
  bestSweepWave: 0,
  shopper: 'bunicul',
  muted: false,
  musicMuted: false,
};

export function loadProgress() {
  const raw = safeGet(PROGRESS_KEY);
  if (!raw) return { ...DEFAULT_PROGRESS, bestStars: {}, bestScores: {} };
  try {
    const parsed = JSON.parse(raw);
    const shopper = VALID_SHOPPERS.includes(parsed?.shopper)
      ? parsed.shopper
      : 'bunicul';
    return {
      unlockedLevel: Math.max(1, Math.min(10, Math.round(parsed?.unlockedLevel || 1))),
      bestStars: parsed?.bestStars && typeof parsed.bestStars === 'object' ? { ...parsed.bestStars } : {},
      bestScores: parsed?.bestScores && typeof parsed.bestScores === 'object' ? { ...parsed.bestScores } : {},
      bestSweepScore: Math.max(0, Math.round(Number(parsed?.bestSweepScore) || 0)),
      bestSweepWave: Math.max(0, Math.round(Number(parsed?.bestSweepWave) || 0)),
      shopper,
      muted: Boolean(parsed?.muted),
      musicMuted: Boolean(parsed?.musicMuted),
    };
  } catch {
    return { ...DEFAULT_PROGRESS, bestStars: {}, bestScores: {} };
  }
}

function saveProgress(prog) {
  safeSet(PROGRESS_KEY, JSON.stringify(prog));
  return prog;
}

export function saveLevelResult(level, stars, score) {
  const prog = loadProgress();
  const lvl = Math.max(1, Math.min(10, Math.round(level)));
  const st = Math.max(0, Math.min(3, Math.round(stars)));
  const sc = Math.max(0, Math.round(score));
  const prevStars = Number(prog.bestStars[lvl] || 0);
  const prevScore = Number(prog.bestScores[lvl] || 0);
  if (st > prevStars) prog.bestStars[lvl] = st;
  if (sc > prevScore) prog.bestScores[lvl] = sc;
  if (st >= 1 && lvl >= prog.unlockedLevel && lvl < 10) {
    prog.unlockedLevel = lvl + 1;
  }
  return saveProgress(prog);
}

export function saveSweepResult(wave, score) {
  const prog = loadProgress();
  const w = Math.max(0, Math.round(Number(wave) || 0));
  const s = Math.max(0, Math.round(Number(score) || 0));
  if (w > prog.bestSweepWave) prog.bestSweepWave = w;
  if (s > prog.bestSweepScore) prog.bestSweepScore = s;
  return saveProgress(prog);
}

export function setSelectedShopper(shopper) {
  const prog = loadProgress();
  if (VALID_SHOPPERS.includes(shopper)) {
    prog.shopper = shopper;
    saveProgress(prog);
  }
  return prog;
}

export function setMuted(muted) {
  const prog = loadProgress();
  prog.muted = Boolean(muted);
  saveProgress(prog);
  return prog;
}

export function setMusicMuted(musicMuted) {
  const prog = loadProgress();
  prog.musicMuted = Boolean(musicMuted);
  saveProgress(prog);
  return prog;
}
