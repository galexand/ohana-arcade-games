export const LEVEL_COUNT = 12;
export const THEMES = ['beach', 'hills', 'alien', 'sunset'];

export function getLevelConfig(n) {
  const level = Math.min(LEVEL_COUNT, Math.max(1, Math.floor(n || 1)));
  const t = (level - 1) / (LEVEL_COUNT - 1);

  return {
    n: level,
    target: 6 + level,
    minGapSec: Number((2.05 - t * 1.15).toFixed(2)),
    maxGapSec: Number((2.65 - t * 1.38).toFixed(2)),
    speedMin: Math.round(320 + t * 230),
    speedMax: Math.round(375 + t * 285),
    arcMin: Math.round(355 + t * 90),
    arcMax: Math.round(425 + t * 130),
    curveChance: level >= 4 ? Number((0.18 + t * 0.18).toFixed(2)) : 0,
    changeupChance: level >= 6 ? Number((0.14 + t * 0.14).toFixed(2)) : 0,
    fireChance: level >= 8 ? Number((0.1 + t * 0.12).toFixed(2)) : 0,
    goldChance: level >= 9 ? Number((0.08 + (level - 9) * 0.025).toFixed(3)) : 0,
    maxConcurrent: level < 4 ? 1 : (level < 8 ? 2 : 3),
    themeIndex: (level - 1) % THEMES.length,
    theme: THEMES[(level - 1) % THEMES.length],
  };
}
