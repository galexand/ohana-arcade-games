export const ARENAS = [
  {
    id: 'jungle',
    labelKey: 'arena_jungle',
    featureKey: 'feat_jungle',
    hazardType: 'groves',
    swatch: '#22c55e',
    bgCenter: '#133726',
    bgEdge: '#06140e',
    grid: 'rgba(134, 239, 172, 0.08)',
    dot: 'rgba(255, 255, 255, 0.05)',
    wall: '#fb7185',
    wallGlow: 'rgba(251, 113, 133, 0.35)',
    hazard: 'rgba(250, 204, 21, 0.38)',
    decor: 'fireflies',
    decorColor: 'rgba(254, 240, 138, 0.52)',
  },
  {
    id: 'coral',
    labelKey: 'arena_coral',
    featureKey: 'feat_coral',
    hazardType: 'currents',
    swatch: '#06b6d4',
    bgCenter: '#0d4758',
    bgEdge: '#031820',
    grid: 'rgba(103, 232, 249, 0.09)',
    dot: 'rgba(165, 243, 252, 0.07)',
    wall: '#38bdf8',
    wallGlow: 'rgba(56, 189, 248, 0.38)',
    hazard: 'rgba(251, 113, 133, 0.38)',
    decor: 'bubbles',
    decorColor: 'rgba(165, 243, 252, 0.35)',
  },
  {
    id: 'galactic',
    labelKey: 'arena_galactic',
    featureKey: 'feat_galactic',
    hazardType: 'wormholes',
    swatch: '#a855f7',
    bgCenter: '#1c1345',
    bgEdge: '#060516',
    grid: 'rgba(192, 132, 252, 0.12)',
    dot: 'rgba(244, 114, 182, 0.08)',
    wall: '#e879f9',
    wallGlow: 'rgba(232, 121, 249, 0.38)',
    hazard: 'rgba(56, 189, 248, 0.45)',
    decor: 'stars',
    decorColor: 'rgba(224, 242, 254, 0.65)',
  },
  {
    id: 'volcano',
    labelKey: 'arena_volcano',
    featureKey: 'feat_volcano',
    hazardType: 'vents',
    swatch: '#f97316',
    bgCenter: '#381910',
    bgEdge: '#110705',
    grid: 'rgba(251, 146, 60, 0.09)',
    dot: 'rgba(254, 215, 170, 0.06)',
    wall: '#f97316',
    wallGlow: 'rgba(249, 115, 22, 0.42)',
    hazard: 'rgba(250, 204, 21, 0.42)',
    decor: 'embers',
    decorColor: 'rgba(251, 146, 60, 0.65)',
  },
];

export const ARENA_MAP = Object.fromEntries(ARENAS.map((a) => [a.id, a]));

export function getArena(id) {
  return ARENA_MAP[id] || ARENAS[0];
}

export const POWERUPS = {
  magnet: { id: 'magnet', icon: '🧲', color: '#f472b6', duration: 8, labelKey: 'pu_magnet' },
  shield: { id: 'shield', icon: '🛡️', color: '#38bdf8', duration: 7, labelKey: 'pu_shield' },
  turbo:  { id: 'turbo',  icon: '⚡', color: '#facc15', duration: 6, labelKey: 'pu_turbo' },
  double: { id: 'double', icon: '⭐', color: '#4ade80', duration: 10, labelKey: 'pu_double' },
};

export const POWERUP_TYPES = Object.keys(POWERUPS);
