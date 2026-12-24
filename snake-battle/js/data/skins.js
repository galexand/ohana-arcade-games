export const PLAYER_SKINS = [
  {
    id: 'stitch',
    labelKey: 'skin_stitch',
    body: '#38bdf8',
    pattern: '#0284c7',
    belly: '#e0f2fe',
    glow: '#7dd3fc',
    accent: '#f472b6',
    headStyle: 'ears',
  },
  {
    id: 'lilo',
    labelKey: 'skin_lilo',
    body: '#fb7185',
    pattern: '#be123c',
    belly: '#ffe4e6',
    glow: '#fda4af',
    accent: '#4ade80',
    headStyle: 'hibiscus',
  },
  {
    id: 'viper',
    labelKey: 'skin_viper',
    body: '#4ade80',
    pattern: '#15803d',
    belly: '#dcfce7',
    glow: '#86efac',
    accent: '#facc15',
    headStyle: 'crest',
  },
  {
    id: 'galaxy',
    labelKey: 'skin_galaxy',
    body: '#c084fc',
    pattern: '#6366f1',
    belly: '#fef08a',
    glow: '#e879f9',
    accent: '#38bdf8',
    rainbow: true,
    headStyle: 'stars',
  },
  {
    id: 'dragon',
    labelKey: 'skin_dragon',
    body: '#fb923c',
    pattern: '#c2410c',
    belly: '#fef3c7',
    glow: '#fdba74',
    accent: '#facc15',
    headStyle: 'horns',
  },
  {
    id: 'cyber',
    labelKey: 'skin_cyber',
    body: '#94a3b8',
    pattern: '#334155',
    belly: '#22d3ee',
    glow: '#38bdf8',
    accent: '#22d3ee',
    cyber: true,
    headStyle: 'visor',
  },
];

export const SKIN_MAP = Object.fromEntries(PLAYER_SKINS.map((s) => [s.id, s]));

export function getSkin(id) {
  return SKIN_MAP[id] || PLAYER_SKINS[0];
}

export const ANIMAL_PALETTES = [
  { body: '#4ade80', pattern: '#166534', belly: '#bbf7d0' },
  { body: '#fb923c', pattern: '#9a3412', belly: '#fed7aa' },
  { body: '#c084fc', pattern: '#6b21a8', belly: '#f3e8ff' },
  { body: '#2dd4bf', pattern: '#115e59', belly: '#ccfbf1' },
  { body: '#facc15', pattern: '#a16207', belly: '#fef9c3' },
  { body: '#f472b6', pattern: '#9d174d', belly: '#fce7f3' },
];

export const BOT_NAMES = [
  'Pudge',
  'Coco',
  'Scrump',
  'Capy',
  'Pleakley',
  'Angel',
  'Reuben',
  'Nani',
  'Sparky',
  'Kixx',
];

export const ROBOT_NAMES = [
  'Gantu-Bot',
  '627-X',
  'Leroy-MK2',
  'Hamster-Bot',
  'Mecha-Fang',
];

export const BOSS_NAME = 'MECHA-VIPER';
