export const LEVEL_COUNT = 12;

export const HEROES = [
  {
    id: 'stitch',
    num: '626',
    color: '#2563eb',
    accent: '#38bdf8',
    spinMult: 1.26,
    speedMult: 1.0,
    ringMult: 1.0,
    keeperDelay: 0,
    reachBonus: 0.14,
    superKind: 'plasma_curve',
  },
  {
    id: 'lilo',
    num: '01',
    color: '#e11d48',
    accent: '#fb7185',
    spinMult: 1.05,
    speedMult: 1.0,
    ringMult: 1.28,
    keeperDelay: 0,
    reachBonus: 0.04,
    superKind: 'rainbow_dip',
  },
  {
    id: 'reuben',
    num: '625',
    color: '#ca8a04',
    accent: '#facc15',
    spinMult: 0.96,
    speedMult: 1.18,
    ringMult: 1.0,
    keeperDelay: 0,
    reachBonus: 0.08,
    superKind: 'meteor_cannon',
  },
  {
    id: 'angel',
    num: '624',
    color: '#db2777',
    accent: '#f472b6',
    spinMult: 1.12,
    speedMult: 1.04,
    ringMult: 1.08,
    keeperDelay: 0.09,
    reachBonus: 0.06,
    superKind: 'knuckle_mirage',
  },
];

export function getHero(id) {
  return HEROES.find((h) => h.id === id) || HEROES[0];
}

export const CUP_ROUNDS = [
  { round: 0, id: 'quarter', bossId: 'jumba', bossColor: '#7e22ce', theme: 0, keeperReach: 2.35, keeperSpeed: 5.8, keeperError: 0.36, aiSkill: 0.65 },
  { round: 1, id: 'semi',    bossId: 'bubbles', bossColor: '#1e293b', theme: 1, keeperReach: 2.65, keeperSpeed: 6.6, keeperError: 0.25, aiSkill: 0.78 },
  { round: 2, id: 'final',   bossId: 'leroy', bossColor: '#dc2626', theme: 2, keeperReach: 2.85, keeperSpeed: 7.4, keeperError: 0.16, aiSkill: 0.88 },
];

export function getCupConfig(roundIdx = 0) {
  const r = CUP_ROUNDS[Math.max(0, Math.min(CUP_ROUNDS.length - 1, roundIdx))];
  return {
    level: r.round + 1,
    cupRound: r.round,
    roundId: r.id,
    bossId: r.bossId,
    bossColor: r.bossColor,
    theme: r.theme,
    target: 5,
    shots: 5,
    keeperReach: r.keeperReach,
    keeperSpeed: r.keeperSpeed,
    keeperError: r.keeperError,
    moveKeeper: r.round >= 1,
    keeperMoveAmp: r.round >= 1 ? 0.95 : 0,
    keeperMoveSpeed: 1.5,
    wallCount: 0,
    wallHalfW: 0,
    wallHeight: 1.48,
    wallJumpChance: 0,
    kickX: 0,
    windX: r.round === 2 ? 1.4 : 0,
    hasTargetRing: false,
    aiSkill: r.aiSkill,
  };
}

export function getLevelConfig(n) {
  const lvl = Math.max(1, Math.min(LEVEL_COUNT, Math.round(n)));
  const k = (lvl - 1) / (LEVEL_COUNT - 1);
  const wallCount = lvl < 4 ? 0 : (lvl < 7 ? 3 : (lvl < 9 ? 4 : 5));
  const wallHalfW = wallCount === 0 ? 0 : 0.42 + (wallCount - 1) * 0.36; // meters
  const angledOffsets = [0, 0, 0, 0, 0, -1.15, 1.15, 0, -1.35, 1.35, -1.0, 0];
  const kickX = angledOffsets[lvl - 1] || 0;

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
    wallCenterX: kickX * 0.52,
    wallHeight: 1.48,                 // meters (chips above 1.48m sail over!)
    wallJumpChance: wallCount > 0 && lvl >= 6 ? 0.55 : 0,
    kickX,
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
