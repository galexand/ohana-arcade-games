export const LEVEL_COUNT = 12;

export function getLevelConfig(n) {
  const lvl = Math.max(1, Math.min(LEVEL_COUNT, Math.round(n)));
  const k = (lvl - 1) / (LEVEL_COUNT - 1);
  const wallCount = lvl < 4 ? 0 : (lvl < 7 ? 3 : (lvl < 9 ? 4 : 5));
  const wallHalfW = wallCount === 0 ? 0 : 0.42 + (wallCount - 1) * 0.36; // meters

  return {
    level: lvl,
    theme: Math.min(2, Math.floor((lvl - 1) / 4)), // 0 day, 1 sunset, 2 night
    target: lvl <= 2 ? 2 : (lvl <= 9 ? 3 : 4),
    shots: lvl <= 2 ? 4 : (lvl <= 5 ? 5 : (lvl <= 9 ? 6 : 7)),
    keeperReach: 1.65 + k * 1.2,      // max 2.85m (< 3.66m half-goal width!)
    keeperSpeed: 4.4 + k * 3.2,       // m/s
    keeperError: 0.72 - k * 0.56,     // meters
    moveKeeper: lvl >= 7,
    keeperMoveAmp: lvl >= 7 ? 0.85 + k * 0.55 : 0,
    keeperMoveSpeed: lvl >= 7 ? 1.25 + k * 0.65 : 0,
    wallCount,
    wallHalfW,
    wallHeight: 1.48,                 // meters (chips above 1.48m sail over!)
    windX: lvl >= 9 ? (lvl % 2 === 0 ? 1 : -1) * (1.2 + (lvl - 9) * 0.55) : 0,
    hasTargetRing: lvl >= 2,
  };
}

export function getEndlessConfig(goalsCount) {
  const pseudoLvl = Math.min(12, 1 + Math.floor(goalsCount / 2));
  const base = getLevelConfig(pseudoLvl);
  return {
    ...base,
    level: pseudoLvl,
    hasTargetRing: true,
    theme: Math.min(2, Math.floor(goalsCount / 5)),
  };
}
