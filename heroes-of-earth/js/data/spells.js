// 20 spells across Levels 1-5 (combat & adventure).

export const SPELLS = [
  // Level 1
  { id: 'plasmaBolt',    level: 1, mana: 4,  school: 'combat',    icon: '⚡', target: 'enemy',     basePower: 12, powerScale: 8,  effect: 'damage' },
  { id: 'bless',         level: 1, mana: 4,  school: 'combat',    icon: '🌟', target: 'ally',      basePower: 1,  powerScale: 0,  effect: 'maxDamage' },
  { id: 'curse',         level: 1, mana: 4,  school: 'combat',    icon: '💢', target: 'enemy',     basePower: 1,  powerScale: 0,  effect: 'minDamage' },
  { id: 'haste',         level: 1, mana: 4,  school: 'combat',    icon: '💨', target: 'ally',      basePower: 2,  powerScale: 0,  effect: 'speedUp' },
  { id: 'slow',          level: 1, mana: 4,  school: 'combat',    icon: '🐌', target: 'enemy',     basePower: 2,  powerScale: 0,  effect: 'speedDown' },
  { id: 'shield',        level: 1, mana: 4,  school: 'combat',    icon: '🛡️', target: 'ally',      basePower: 0.25, powerScale: 0, effect: 'defenseUp' },

  // Level 2
  { id: 'cure',          level: 2, mana: 6,  school: 'combat',    icon: '💚', target: 'ally',      basePower: 15, powerScale: 6,  effect: 'healCleanse' },
  { id: 'lightningBolt', level: 2, mana: 8,  school: 'combat',    icon: '🌩️', target: 'enemy',     basePower: 25, powerScale: 15, effect: 'damage' },
  { id: 'blind',         level: 2, mana: 7,  school: 'combat',    icon: '🙈', target: 'enemy',     basePower: 2,  powerScale: 1,  effect: 'blind' },
  { id: 'dispel',        level: 2, mana: 5,  school: 'combat',    icon: '🧹', target: 'any',       basePower: 1,  powerScale: 0,  effect: 'dispel' },
  { id: 'precision',     level: 2, mana: 6,  school: 'combat',    icon: '🎯', target: 'ally',      basePower: 3,  powerScale: 0,  effect: 'rangedAtkUp' },

  // Level 3
  { id: 'fireball',      level: 3, mana: 10, school: 'combat',    icon: '🔥', target: 'hexRing',   basePower: 20, powerScale: 12, effect: 'aoeDamage' },
  { id: 'massHaste',     level: 3, mana: 10, school: 'combat',    icon: '🌪️', target: 'allAllies', basePower: 2,  powerScale: 0,  effect: 'speedUp' },
  { id: 'massSlow',      level: 3, mana: 10, school: 'combat',    icon: '🧊', target: 'allEnemies',basePower: 2,  powerScale: 0,  effect: 'speedDown' },
  { id: 'steelSkin',     level: 3, mana: 8,  school: 'combat',    icon: '🦾', target: 'ally',      basePower: 5,  powerScale: 0,  effect: 'flatDefUp' },

  // Level 4
  { id: 'chainLightning',level: 4, mana: 14, school: 'combat',    icon: '⛓️', target: 'enemy',     basePower: 40, powerScale: 20, effect: 'chainDamage' },
  { id: 'meteorShower',  level: 4, mana: 14, school: 'combat',    icon: '☄️', target: 'hexRing',   basePower: 35, powerScale: 18, effect: 'aoeDamage' },
  { id: 'townPortal',    level: 4, mana: 14, school: 'adventure', icon: '🏰', target: 'castle',    basePower: 1,  powerScale: 0,  effect: 'teleportCastle' },

  // Level 5
  { id: 'volcanoEruption',level:5, mana: 20, school: 'combat',    icon: '🌋', target: 'all',       basePower: 50, powerScale: 25, effect: 'globalDamage' },
  { id: 'resurrection',  level: 5, mana: 18, school: 'combat',    icon: '🕊️', target: 'ally',      basePower: 50, powerScale: 30, effect: 'resurrect' },
];

export function getSpellDef(id) {
  return SPELLS.find(s => s.id === id) || null;
}

export function getSpellsByLevel(level) {
  return SPELLS.filter(s => s.level === level);
}
