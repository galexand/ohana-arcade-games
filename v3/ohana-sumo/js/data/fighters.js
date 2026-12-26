export const FIGHTERS = {
  stitch: {
    id: 'stitch',
    legacyCode: 'S',
    icon: '👽',
    nameKey: 'fighter_stitch_name',
    tagKey: 'fighter_stitch_tag',
    perkKey: 'perk_stitch',
    specialKey: 'special_stitch',
    color: '#2563eb',
    dark: '#1e3a8a',
    belly: '#bae6fd',
    accent: '#38bdf8',
    mass: 1.0,
    accel: 940,
    maxSpeed: 295,
    dashPower: 1.0,
    shovePower: 1.04,
    shoveCd: 0.34,
    dodgeCd: 1.65,
    radius: 27,
  },
  reuben: {
    id: 'reuben',
    legacyCode: 'R',
    icon: '🥪',
    nameKey: 'fighter_reuben_name',
    tagKey: 'fighter_reuben_tag',
    perkKey: 'perk_reuben',
    specialKey: 'special_reuben',
    color: '#eab308',
    dark: '#92400e',
    belly: '#fef3c7',
    accent: '#facc15',
    mass: 1.24,
    accel: 820,
    maxSpeed: 262,
    dashPower: 1.06,
    shovePower: 1.12,
    shoveCd: 0.48,
    dodgeCd: 1.95,
    radius: 29,
  },
  angel: {
    id: 'angel',
    legacyCode: null,
    icon: '💕',
    nameKey: 'fighter_angel_name',
    tagKey: 'fighter_angel_tag',
    perkKey: 'perk_angel',
    specialKey: 'special_angel',
    color: '#ec4899',
    dark: '#9d174d',
    belly: '#fce7f3',
    accent: '#f472b6',
    mass: 0.88,
    accel: 1090,
    maxSpeed: 332,
    dashPower: 0.96,
    shovePower: 0.95,
    shoveCd: 0.45,
    dodgeCd: 1.22,
    radius: 25,
  },
  gantu: {
    id: 'gantu',
    legacyCode: null,
    icon: '🦈',
    nameKey: 'fighter_gantu_name',
    tagKey: 'fighter_gantu_tag',
    perkKey: 'perk_gantu',
    specialKey: 'special_gantu',
    color: '#475569',
    dark: '#1e293b',
    belly: '#cbd5e1',
    accent: '#ef4444',
    mass: 1.42,
    accel: 760,
    maxSpeed: 234,
    dashPower: 1.22,
    shovePower: 1.24,
    shoveCd: 0.52,
    dodgeCd: 2.25,
    radius: 33,
  },
};

export const FIGHTER_LIST = [FIGHTERS.stitch, FIGHTERS.reuben, FIGHTERS.angel, FIGHTERS.gantu];

export function getFighterDef(id) {
  return FIGHTERS[id] || FIGHTERS.stitch;
}

export const TOURNAMENT_LADDER = [
  { opponent: 'angel', arena: 'beach', difficulty: 'easy' },
  { opponent: 'stitch', arena: 'ice', difficulty: 'normal' },
  { opponent: 'reuben', arena: 'volcano', difficulty: 'normal' },
  { opponent: 'gantu', arena: 'galactic', difficulty: 'grandmaster' },
];

export function resolveTournamentOpponent(stageIndex, p1Id) {
  const bout = TOURNAMENT_LADDER[stageIndex] || TOURNAMENT_LADDER[0];
  if (bout.opponent !== p1Id) return bout.opponent;
  const fallbacks = ['reuben', 'stitch', 'angel', 'gantu'].filter((id) => id !== p1Id);
  return fallbacks[stageIndex % fallbacks.length] || 'reuben';
}
