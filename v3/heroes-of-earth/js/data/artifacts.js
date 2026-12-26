// 14 Stitch & Earth artifacts with stat, movement, morale, luck, sight & economy bonuses.

export const ARTIFACTS = [
  { id: 'surfboardSwiftness', slot: 'boots',  rarity: 'common', icon: '🏄', bonuses: { move: 300 } },
  { id: 'alohaLei',           slot: 'neck',   rarity: 'common', icon: '🌺', bonuses: { morale: 1, knowledge: 1 } },
  { id: 'plasmaCore',         slot: 'weapon', rarity: 'rare',   icon: '🔋', bonuses: { spellPower: 3 } },
  { id: 'goldenUkulele',      slot: 'misc',   rarity: 'rare',   icon: '🎸', bonuses: { morale: 2, luck: 1 } },
  { id: 'fourLeafHibiscus',   slot: 'misc',   rarity: 'common', icon: '🍀', bonuses: { luck: 2 } },
  { id: 'gantuPauldron',      slot: 'armor',  rarity: 'rare',   icon: '🛡️', bonuses: { defense: 3 } },
  { id: 'pleakleyBinoculars', slot: 'head',   rarity: 'common', icon: '🔭', bonuses: { sight: 2, move: 100 } },
  { id: 'volcanicAmulet',     slot: 'neck',   rarity: 'epic',   icon: '🌋', bonuses: { attack: 2, spellPower: 2 } },
  { id: 'councilMedallion',   slot: 'neck',   rarity: 'epic',   icon: '🏅', bonuses: { attack: 1, defense: 1, spellPower: 1, knowledge: 1 } },
  { id: 'luckySandwich',      slot: 'misc',   rarity: 'common', icon: '🥪', bonuses: { defense: 1, luck: 1 } },
  { id: 'containmentRing',    slot: 'ring',   rarity: 'rare',   icon: '💍', bonuses: { knowledge: 3 } },
  { id: 'hamsterScepter',     slot: 'weapon', rarity: 'epic',   icon: '👑', bonuses: { attack: 4, dailyGold: 250 } },
  { id: 'oceanicCompass',     slot: 'misc',   rarity: 'rare',   icon: '🧭', bonuses: { move: 400, sight: 1 } },
  { id: 'alohaCrown',         slot: 'head',   rarity: 'ultimate', icon: '✨', bonuses: { attack: 4, defense: 4, spellPower: 4, knowledge: 4, morale: 2, luck: 2, dailyGold: 1000 } },
];

export const COLLECTIBLE_ARTIFACT_IDS = ARTIFACTS.filter(a => a.rarity !== 'ultimate').map(a => a.id);

export function getArtifactDef(id) {
  return ARTIFACTS.find(a => a.id === id) || null;
}
