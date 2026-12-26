// 12 secondary skills (Basic / Advanced / Expert) and class offering weights.

export const SKILLS = {
  pathfinding: { id: 'pathfinding', icon: '🥾', values: [0.25, 0.50, 1.00], unit: 'roughPenaltyReduction' },
  logistics:   { id: 'logistics',   icon: '🐎', values: [0.10, 0.20, 0.30], unit: 'moveBonus' },
  archery:     { id: 'archery',     icon: '🏹', values: [0.10, 0.25, 0.50], unit: 'rangedDmgBonus' },
  leadership:  { id: 'leadership',  icon: '🚩', values: [1, 2, 3],          unit: 'morale' },
  luck:        { id: 'luck',        icon: '🍀', values: [1, 2, 3],          unit: 'luck' },
  wisdom:      { id: 'wisdom',      icon: '📖', values: [3, 4, 5],          unit: 'maxSpellLevel' },
  mysticism:   { id: 'mysticism',   icon: '🔮', values: [2, 3, 4],          unit: 'manaRegen' },
  estates:     { id: 'estates',     icon: '💰', values: [100, 250, 500],    unit: 'dailyGold' },
  scouting:    { id: 'scouting',    icon: '🔭', values: [1, 2, 3],          unit: 'sightBonus' },
  ballistics:  { id: 'ballistics',  icon: '🎯', values: [1, 2, 3],          unit: 'siegeTier' },
  diplomacy:   { id: 'diplomacy',   icon: '🤝', values: [0.25, 0.50, 0.75], unit: 'surrenderDiscount' },
  sorcery:     { id: 'sorcery',     icon: '✨', values: [0.05, 0.10, 0.15], unit: 'spellDmgBonus' },
};

export const SKILL_IDS = Object.keys(SKILLS);

export const CLASS_SKILL_WEIGHTS = {
  might: {
    pathfinding: 4, logistics: 4, archery: 3, leadership: 4, luck: 3,
    wisdom: 1, mysticism: 1, estates: 2, scouting: 3, ballistics: 4,
    diplomacy: 2, sorcery: 1,
  },
  magic: {
    pathfinding: 2, logistics: 2, archery: 1, leadership: 2, luck: 3,
    wisdom: 5, mysticism: 4, estates: 2, scouting: 2, ballistics: 1,
    diplomacy: 3, sorcery: 5,
  },
  balanced: {
    pathfinding: 3, logistics: 3, archery: 3, leadership: 3, luck: 3,
    wisdom: 3, mysticism: 2, estates: 3, scouting: 3, ballistics: 2,
    diplomacy: 3, sorcery: 2,
  },
};

export const CLASS_PRIMARY_WEIGHTS = {
  might:    { attack: 35, defense: 35, spellPower: 15, knowledge: 15 },
  magic:    { attack: 15, defense: 15, spellPower: 35, knowledge: 35 },
  balanced: { attack: 25, defense: 25, spellPower: 25, knowledge: 25 },
};
