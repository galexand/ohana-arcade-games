// Resource metadata and starting stockpiles by difficulty.

export const RESOURCE_KEYS = ['gold', 'wood', 'ore', 'crystal', 'sulfur', 'plasma'];

export const RESOURCES = {
  gold:    { id: 'gold',    icon: '🪙', color: '#f5c555', baseValue: 1 },
  wood:    { id: 'wood',    icon: '🪵', color: '#b4743b', baseValue: 250 },
  ore:     { id: 'ore',     icon: '⛏️', color: '#94a3b8', baseValue: 250 },
  crystal: { id: 'crystal', icon: '💎', color: '#38bdf8', baseValue: 500 },
  sulfur:  { id: 'sulfur',  icon: '🟡', color: '#facc15', baseValue: 500 },
  plasma:  { id: 'plasma',  icon: '☄️', color: '#c084fc', baseValue: 650 },
};

export const STARTING_RESOURCES = {
  easy:       { gold: 12000, wood: 20, ore: 20, crystal: 8, sulfur: 8, plasma: 6 },
  normal:     { gold: 8000,  wood: 15, ore: 15, crystal: 5, sulfur: 5, plasma: 4 },
  hard:       { gold: 5000,  wood: 10, ore: 10, crystal: 3, sulfur: 3, plasma: 2 },
  impossible: { gold: 2500,  wood: 5,  ore: 5,  crystal: 1, sulfur: 1, plasma: 0 },
};

export const MINE_INCOME = {
  gold:    1000,
  wood:    2,
  ore:     2,
  crystal: 1,
  sulfur:  1,
  plasma:  1,
};

export const DIFFICULTY_IDS = ['easy', 'normal', 'hard', 'impossible'];
