import { readJson, writeJson } from '../../shared/engine.js';

const LB_KEY = 'supermarket3dLeaderboard';
const PROGRESS_KEY = 'supermarket3dProgress';
const VALID_SHOPPERS = ['grandpa', 'coco', 'stitch', 'lilo'];

const DEFAULT_PROGRESS = {
  unlocked: 1,
  stars: {},
  bestScore: 0,
  bestSweepWave: 0,
  bestSweepScore: 0,
  shopper: 'grandpa',
  muted: false,
  musicMuted: false,
};

export function loadLeaderboard() {
  const parsed = readJson(LB_KEY, []);
  return Array.isArray(parsed) ? parsed : [];
}

export function saveLeaderboard(board) {
  const clean = Array.isArray(board) ? board.slice(0, 10) : [];
  writeJson(LB_KEY, clean);
  return clean;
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
  const p = readJson(PROGRESS_KEY, null);
  if (!p || typeof p !== 'object') return { ...DEFAULT_PROGRESS, stars: {} };
  return {
    unlocked: Math.max(1, Math.min(10, parseInt(p.unlocked || 1, 10) || 1)),
    stars: p.stars && typeof p.stars === 'object' ? { ...p.stars } : {},
    bestScore: Math.max(0, parseInt(p.bestScore || 0, 10) || 0),
    bestSweepWave: Math.max(0, parseInt(p.bestSweepWave || 0, 10) || 0),
    bestSweepScore: Math.max(0, parseInt(p.bestSweepScore || 0, 10) || 0),
    shopper: VALID_SHOPPERS.includes(p.shopper) ? p.shopper : 'grandpa',
    muted: Boolean(p.muted),
    musicMuted: Boolean(p.musicMuted),
  };
}

export function saveProgress(partial) {
  const cur = loadProgress();
  const merged = {
    ...cur,
    ...partial,
    stars: partial.stars ? { ...cur.stars, ...partial.stars } : cur.stars,
  };
  writeJson(PROGRESS_KEY, merged);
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

export function recordSweepRun(wave, score) {
  const cur = loadProgress();
  return saveProgress({
    bestSweepWave: Math.max(cur.bestSweepWave, Math.floor(wave || 0)),
    bestSweepScore: Math.max(cur.bestSweepScore, Math.floor(score || 0)),
    bestScore: Math.max(cur.bestScore, Math.floor(score || 0)),
  });
}
