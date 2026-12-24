// Castle building definitions, prerequisites, costs, income, fort & mage guild levels.

export const BUILDINGS = [
  // Civic / Income
  { id: 'townHall',    category: 'civic', icon: '🏛️', cost: { gold: 0 },                                  requires: [],           income: 500 },
  { id: 'cityHall',    category: 'civic', icon: '🏢', cost: { gold: 2500, wood: 5, ore: 5 },              requires: ['townHall'], income: 1000 },
  { id: 'capitol',     category: 'civic', icon: '👑', cost: { gold: 6000, wood: 10, ore: 10, crystal: 5 },requires: ['cityHall'], income: 2000, uniquePerPlayer: true },

  // Fortifications
  { id: 'fort',        category: 'fort',  icon: '🧱', cost: { gold: 2000, wood: 10, ore: 10 },            requires: [],           fortLevel: 1 },
  { id: 'citadel',     category: 'fort',  icon: '🏰', cost: { gold: 3500, ore: 15, sulfur: 3 },           requires: ['fort'],     fortLevel: 2, growthMultiplier: 1.5 },
  { id: 'castle',      category: 'fort',  icon: '🏯', cost: { gold: 5000, wood: 10, ore: 20, crystal: 5 },requires: ['citadel'],  fortLevel: 3, growthMultiplier: 2.0 },

  // Utility
  { id: 'tavern',      category: 'util',  icon: '🍹', cost: { gold: 500, wood: 5 },                       requires: [],           defenderMorale: 2 },
  { id: 'marketplace', category: 'util',  icon: '⚖️', cost: { gold: 500, wood: 5 },                       requires: [] },
  { id: 'well',        category: 'util',  icon: '⛲', cost: { gold: 750, wood: 3, ore: 3 },               requires: [],           growthBonus: 2 },

  // Mage Guild 1-5
  { id: 'mageGuild1',  category: 'magic', icon: '📘', cost: { gold: 1500, wood: 5, ore: 5 },              requires: [],            mageLevel: 1 },
  { id: 'mageGuild2',  category: 'magic', icon: '📗', cost: { gold: 1000, wood: 4, ore: 4, crystal: 3, sulfur: 2 }, requires: ['mageGuild1'], mageLevel: 2 },
  { id: 'mageGuild3',  category: 'magic', icon: '📙', cost: { gold: 1500, crystal: 5, sulfur: 4, plasma: 2 }, requires: ['mageGuild2'], mageLevel: 3 },
  { id: 'mageGuild4',  category: 'magic', icon: '📕', cost: { gold: 2000, crystal: 6, sulfur: 6, plasma: 4 }, requires: ['mageGuild3'], mageLevel: 4 },
  { id: 'mageGuild5',  category: 'magic', icon: '📜', cost: { gold: 3000, crystal: 8, sulfur: 8, plasma: 8 }, requires: ['mageGuild4'], mageLevel: 5 },

  // Dwellings 1-6 (base)
  { id: 'dwelling1',   category: 'unit',  icon: '1️⃣', tier: 1, isUpgrade: false, cost: { gold: 400, wood: 3 },                                    requires: ['fort'] },
  { id: 'dwelling2',   category: 'unit',  icon: '2️⃣', tier: 2, isUpgrade: false, cost: { gold: 800, wood: 5, ore: 2 },                            requires: ['dwelling1'] },
  { id: 'dwelling3',   category: 'unit',  icon: '3️⃣', tier: 3, isUpgrade: false, cost: { gold: 1200, wood: 5, ore: 5 },                           requires: ['dwelling2'] },
  { id: 'dwelling4',   category: 'unit',  icon: '4️⃣', tier: 4, isUpgrade: false, cost: { gold: 1800, ore: 8, crystal: 3 },                        requires: ['dwelling3'] },
  { id: 'dwelling5',   category: 'unit',  icon: '5️⃣', tier: 5, isUpgrade: false, cost: { gold: 2800, ore: 10, sulfur: 5, crystal: 3 },            requires: ['dwelling4'] },
  { id: 'dwelling6',   category: 'unit',  icon: '6️⃣', tier: 6, isUpgrade: false, cost: { gold: 4500, ore: 12, crystal: 6, sulfur: 6, plasma: 5 }, requires: ['dwelling5'] },

  // Dwellings 1-6 (upgrades)
  { id: 'dwelling1up', category: 'unit',  icon: '⭐', tier: 1, isUpgrade: true,  cost: { gold: 600, wood: 3 },                                    requires: ['dwelling1'] },
  { id: 'dwelling2up', category: 'unit',  icon: '⭐', tier: 2, isUpgrade: true,  cost: { gold: 1000, wood: 4, ore: 4 },                           requires: ['dwelling2'] },
  { id: 'dwelling3up', category: 'unit',  icon: '⭐', tier: 3, isUpgrade: true,  cost: { gold: 1500, ore: 6, crystal: 2 },                        requires: ['dwelling3'] },
  { id: 'dwelling4up', category: 'unit',  icon: '⭐', tier: 4, isUpgrade: true,  cost: { gold: 2200, ore: 8, crystal: 5 },                        requires: ['dwelling4'] },
  { id: 'dwelling5up', category: 'unit',  icon: '⭐', tier: 5, isUpgrade: true,  cost: { gold: 3200, sulfur: 6, plasma: 4 },                        requires: ['dwelling5'] },
  { id: 'dwelling6up', category: 'unit',  icon: '⭐', tier: 6, isUpgrade: true,  cost: { gold: 5000, crystal: 8, sulfur: 8, plasma: 8 },          requires: ['dwelling6'] },
];

export function getBuildingDef(id) {
  return BUILDINGS.find(b => b.id === id) || null;
}

export const BUILDING_MAP = Object.fromEntries(BUILDINGS.map(b => [b.id, b]));
