const LB_KEY = 'supermarket3dLeaderboard';
const PROGRESS_KEY = 'supermarket3dProgress';

const DEFAULT_PROGRESS = {
  unlocked: 1,
  stars: {},
  bestScore: 0,
  shopper: 'grandpa',
  muted: false,
};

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

export function saveLeaderboard(board) {
  try {
    const clean = Array.isArray(board) ? board.slice(0, 10) : [];
    localStorage.setItem(LB_KEY, JSON.stringify(clean));
    return clean;
  } catch {
    return [];
  }
}

export function addLeaderboardEntry({ name, score, levels = 10 }) {
  const board = loadLeaderboard();
  const safeName = String(name || 'Coco').trim().slice(0, 12) || 'Coco';
  board.push({
    name: safeName,
    score: Math.max(0, Math.floor(score || 0)),
    levels,
  });
  board.sort((a, b) => (b.score || 0) - (a.score || 0));
  return saveLeaderboard(board.slice(0, 10));
}

export function loadProgress() {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS, stars: {} };
    const p = JSON.parse(raw);
    return {
      unlocked: Math.max(1, Math.min(10, parseInt(p.unlocked || 1, 10) || 1)),
      stars: p.stars && typeof p.stars === 'object' ? { ...p.stars } : {},
      bestScore: Math.max(0, parseInt(p.bestScore || 0, 10) || 0),
      shopper: typeof p.shopper === 'string' ? p.shopper : 'grandpa',
      muted: Boolean(p.muted),
    };
  } catch {
    return { ...DEFAULT_PROGRESS, stars: {} };
  }
}

export function saveProgress(partial) {
  const cur = loadProgress();
  const merged = {
    ...cur,
    ...partial,
    stars: partial.stars ? { ...cur.stars, ...partial.stars } : cur.stars,
  };
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(merged));
  } catch {
    // ignore storage errors
  }
  return merged;
}

export function recordLevelClear(levelIdx, starsEarned, totalScore) {
  const cur = loadProgress();
  const prevStars = cur.stars[levelIdx] || 0;
  const stars = { ...cur.stars, [levelIdx]: Math.max(prevStars, starsEarned) };
  const unlocked = Math.max(cur.unlocked, Math.min(10, levelIdx + 2));
  const bestScore = Math.max(cur.bestScore, Math.floor(totalScore || 0));
  return saveProgress({ unlocked, stars, bestScore });
}
