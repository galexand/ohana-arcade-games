// 4 factions, 16 heroes, 24 base creatures + 24 upgraded forms for Heroes of Earth.
// All names/characters are original "inspired-by" designs per REFERENCES.md.

export const FACTIONS = [
  {
    id: 'ohana',
    align: 'good',
    primary: '#1f9d55',
    secondary: '#f5c555',
    accent: '#38bdf8',
    rareResource: 'crystal',
    townTheme: 'beach',
    homeTerrain: 'grass',
    heroes: [
      {
        id: 'lilo', portrait: 'lilo', heroClass: 'magic',
        attack: 1, defense: 2, spellPower: 3, knowledge: 3,
        startingSkills: [{ id: 'leadership', level: 1 }, { id: 'wisdom', level: 1 }],
        startingSpells: ['bless', 'haste'],
        startingArmy: [{ unitId: 'beachScout', qty: 14 }, { unitId: 'hulaDancer', qty: 5 }],
        specialty: { type: 'unit', targetId: 'hulaDancer', value: 1, descKey: 'spec_lilo' },
      },
      {
        id: 'nani', portrait: 'nani', heroClass: 'balanced',
        attack: 3, defense: 3, spellPower: 1, knowledge: 2,
        startingSkills: [{ id: 'logistics', level: 1 }, { id: 'estates', level: 1 }],
        startingSpells: ['shield'],
        startingArmy: [{ unitId: 'beachScout', qty: 16 }, { unitId: 'coconutSlinger', qty: 4 }],
        specialty: { type: 'gold', value: 350, descKey: 'spec_nani' },
      },
      {
        id: 'david', portrait: 'david', heroClass: 'might',
        attack: 4, defense: 2, spellPower: 1, knowledge: 1,
        startingSkills: [{ id: 'pathfinding', level: 1 }, { id: 'archery', level: 1 }],
        startingSpells: [],
        startingArmy: [{ unitId: 'beachScout', qty: 12 }, { unitId: 'hulaDancer', qty: 6 }, { unitId: 'coconutSlinger', qty: 3 }],
        specialty: { type: 'unit', targetId: 'surfRider', value: 1, descKey: 'spec_david' },
      },
      {
        id: 'cobraBubbles', portrait: 'cobraBubbles', heroClass: 'might',
        attack: 3, defense: 4, spellPower: 1, knowledge: 2,
        startingSkills: [{ id: 'leadership', level: 1 }, { id: 'diplomacy', level: 1 }],
        startingSpells: ['curse'],
        startingArmy: [{ unitId: 'beachScout', qty: 18 }, { unitId: 'hulaDancer', qty: 4 }],
        specialty: { type: 'unit', targetId: 'beachScout', value: 1, descKey: 'spec_cobraBubbles' },
      },
    ],
    creatures: [
      {
        id: 'beachScout', tier: 1, atk: 3, def: 2, minDmg: 1, maxDmg: 2, hp: 5, speed: 5, growth: 14,
        ranged: false, ammo: 0, flying: false, traits: [], cost: { gold: 45 }, artKey: 'scout', color: '#f0d7a0',
        upgrade: { id: 'reefPathfinder', atk: 4, def: 3, minDmg: 1, maxDmg: 3, hp: 7, speed: 6, traits: ['fast'], upgradeCost: { gold: 25 } },
      },
      {
        id: 'hulaDancer', tier: 2, atk: 5, def: 3, minDmg: 2, maxDmg: 4, hp: 10, speed: 6, growth: 9,
        ranged: false, ammo: 0, flying: false, traits: [], cost: { gold: 95, wood: 1 }, artKey: 'dancer', color: '#fb7185',
        upgrade: { id: 'fireKnifeDancer', atk: 6, def: 4, minDmg: 2, maxDmg: 5, hp: 13, speed: 7, traits: ['doubleStrike'], upgradeCost: { gold: 50 } },
      },
      {
        id: 'coconutSlinger', tier: 3, atk: 6, def: 4, minDmg: 2, maxDmg: 5, hp: 12, speed: 5, growth: 7,
        ranged: true, ammo: 12, flying: false, traits: [], cost: { gold: 135 }, artKey: 'slinger', color: '#a16207',
        upgrade: { id: 'tikiMarksman', atk: 7, def: 5, minDmg: 3, maxDmg: 6, hp: 15, speed: 6, ammo: 16, traits: ['noRangePenalty'], upgradeCost: { gold: 70 } },
      },
      {
        id: 'surfRider', tier: 4, atk: 8, def: 7, minDmg: 4, maxDmg: 7, hp: 24, speed: 7, growth: 5,
        ranged: false, ammo: 0, flying: false, traits: ['charge'], cost: { gold: 220, wood: 1 }, artKey: 'surfer', color: '#38bdf8',
        upgrade: { id: 'tsunamiRider', atk: 9, def: 8, minDmg: 5, maxDmg: 8, hp: 30, speed: 8, traits: ['charge', 'noRetaliation'], upgradeCost: { gold: 110 } },
      },
      {
        id: 'volcanoShaman', tier: 5, atk: 10, def: 9, minDmg: 6, maxDmg: 10, hp: 34, speed: 6, growth: 3,
        ranged: true, ammo: 10, flying: false, traits: [], cost: { gold: 380, crystal: 1 }, artKey: 'shaman', color: '#84cc16',
        upgrade: { id: 'kauaiKahuna', atk: 12, def: 10, minDmg: 7, maxDmg: 12, hp: 42, speed: 7, ammo: 14, traits: ['noMeleePenalty'], upgradeCost: { gold: 190, crystal: 1 } },
      },
      {
        id: 'tikiColossus', tier: 6, atk: 14, def: 14, minDmg: 12, maxDmg: 20, hp: 90, speed: 6, growth: 2,
        ranged: false, ammo: 0, flying: false, traits: ['curseImmune'], cost: { gold: 700, crystal: 2, wood: 2 }, artKey: 'colossus', color: '#eab308',
        upgrade: { id: 'ancientAlohaGuardian', atk: 16, def: 16, minDmg: 15, maxDmg: 24, hp: 115, speed: 7, traits: ['curseImmune', 'magicResist'], upgradeCost: { gold: 350, crystal: 1 } },
      },
    ],
  },
  {
    id: 'experiments',
    align: 'neutral',
    primary: '#7c3aed',
    secondary: '#fb923c',
    accent: '#f472b6',
    rareResource: 'plasma',
    townTheme: 'lab',
    homeTerrain: 'jungle',
    heroes: [
      {
        id: 'stitch626', portrait: 'stitch626', heroClass: 'might',
        attack: 4, defense: 3, spellPower: 1, knowledge: 2,
        startingSkills: [{ id: 'logistics', level: 1 }, { id: 'luck', level: 1 }],
        startingSpells: ['haste'],
        startingArmy: [{ unitId: 'sparkySprite', qty: 15 }, { unitId: 'babyfierPuff', qty: 6 }],
        specialty: { type: 'speed', value: 1, descKey: 'spec_stitch626' },
      },
      {
        id: 'jumba', portrait: 'jumba', heroClass: 'magic',
        attack: 1, defense: 1, spellPower: 4, knowledge: 4,
        startingSkills: [{ id: 'wisdom', level: 1 }, { id: 'sorcery', level: 1 }],
        startingSpells: ['plasmaBolt', 'slow'],
        startingArmy: [{ unitId: 'sparkySprite', qty: 12 }, { unitId: 'sampleGroover', qty: 4 }],
        specialty: { type: 'spell', targetId: 'plasmaBolt', value: 0.25, descKey: 'spec_jumba' },
      },
      {
        id: 'angel624', portrait: 'angel624', heroClass: 'magic',
        attack: 2, defense: 2, spellPower: 3, knowledge: 3,
        startingSkills: [{ id: 'luck', level: 1 }, { id: 'mysticism', level: 1 }],
        startingSpells: ['cure', 'bless'],
        startingArmy: [{ unitId: 'sparkySprite', qty: 14 }, { unitId: 'babyfierPuff', qty: 5 }],
        specialty: { type: 'spell', targetId: 'cure', value: 0.25, descKey: 'spec_angel624' },
      },
      {
        id: 'reuben625', portrait: 'reuben625', heroClass: 'balanced',
        attack: 3, defense: 3, spellPower: 2, knowledge: 2,
        startingSkills: [{ id: 'estates', level: 1 }, { id: 'scouting', level: 1 }],
        startingSpells: ['shield'],
        startingArmy: [{ unitId: 'sparkySprite', qty: 16 }, { unitId: 'babyfierPuff', qty: 4 }],
        specialty: { type: 'gold', value: 350, descKey: 'spec_reuben625' },
      },
    ],
    creatures: [
      {
        id: 'sparkySprite', tier: 1, atk: 3, def: 1, minDmg: 1, maxDmg: 3, hp: 4, speed: 6, growth: 16,
        ranged: false, ammo: 0, flying: false, traits: ['shockCounter'], cost: { gold: 40 }, artKey: 'sparky', color: '#fde047',
        upgrade: { id: 'voltSparky', atk: 4, def: 2, minDmg: 2, maxDmg: 4, hp: 6, speed: 7, traits: ['shockCounter', 'noRetaliation'], upgradeCost: { gold: 25 } },
      },
      {
        id: 'babyfierPuff', tier: 2, atk: 4, def: 4, minDmg: 2, maxDmg: 4, hp: 11, speed: 5, growth: 9,
        ranged: false, ammo: 0, flying: false, traits: ['weaken'], cost: { gold: 90 }, artKey: 'babyfier', color: '#f9a8d4',
        upgrade: { id: 'pinkMenace', atk: 5, def: 5, minDmg: 3, maxDmg: 5, hp: 14, speed: 6, traits: ['weaken', 'curseOnHit'], upgradeCost: { gold: 50 } },
      },
      {
        id: 'sampleGroover', tier: 3, atk: 6, def: 5, minDmg: 3, maxDmg: 5, hp: 14, speed: 5, growth: 7,
        ranged: true, ammo: 10, flying: false, traits: [], cost: { gold: 145 }, artKey: 'sample', color: '#fb923c',
        upgrade: { id: 'sonicBoombox', atk: 7, def: 6, minDmg: 4, maxDmg: 6, hp: 18, speed: 6, ammo: 14, traits: ['sonicBlast'], upgradeCost: { gold: 75 } },
      },
      {
        id: 'sirenAngelkin', tier: 4, atk: 8, def: 6, minDmg: 4, maxDmg: 7, hp: 22, speed: 8, growth: 5,
        ranged: false, ammo: 0, flying: true, traits: ['fearAura'], cost: { gold: 240, crystal: 1 }, artKey: 'siren', color: '#f472b6',
        upgrade: { id: 'melodicSiren', atk: 9, def: 8, minDmg: 5, maxDmg: 8, hp: 28, speed: 9, traits: ['fearAura', 'noRetaliation'], upgradeCost: { gold: 120 } },
      },
      {
        id: 'richterQuake', tier: 5, atk: 11, def: 10, minDmg: 7, maxDmg: 12, hp: 44, speed: 5, growth: 3,
        ranged: false, ammo: 0, flying: false, traits: ['armorCrush'], cost: { gold: 400, ore: 1, sulfur: 1 }, artKey: 'richter', color: '#a855f7',
        upgrade: { id: 'tremorTitan', atk: 13, def: 12, minDmg: 9, maxDmg: 14, hp: 55, speed: 6, traits: ['armorCrush', 'doubleHitChance'], upgradeCost: { gold: 200, sulfur: 1 } },
      },
      {
        id: 'alpha626', tier: 6, atk: 16, def: 12, minDmg: 14, maxDmg: 22, hp: 85, speed: 8, growth: 2,
        ranged: false, ammo: 0, flying: true, traits: ['noRetaliation'], cost: { gold: 750, plasma: 2, crystal: 1 }, artKey: 'exp626', color: '#2563eb',
        upgrade: { id: 'fourArmed626', atk: 18, def: 14, minDmg: 16, maxDmg: 26, hp: 110, speed: 9, traits: ['noRetaliation', 'doubleStrike'], upgradeCost: { gold: 400, plasma: 1 } },
      },
    ],
  },
  {
    id: 'federation',
    align: 'good',
    primary: '#2563eb',
    secondary: '#cbd5e1',
    accent: '#38bdf8',
    rareResource: 'plasma',
    townTheme: 'orbital',
    homeTerrain: 'sand',
    heroes: [
      {
        id: 'councilwoman', portrait: 'councilwoman', heroClass: 'magic',
        attack: 1, defense: 2, spellPower: 3, knowledge: 4,
        startingSkills: [{ id: 'wisdom', level: 1 }, { id: 'diplomacy', level: 1 }],
        startingSpells: ['shield', 'plasmaBolt'],
        startingArmy: [{ unitId: 'cadetPatrol', qty: 12 }, { unitId: 'hoverDrone', qty: 6 }],
        specialty: { type: 'gold', value: 400, descKey: 'spec_councilwoman' },
      },
      {
        id: 'pleakley', portrait: 'pleakley', heroClass: 'magic',
        attack: 1, defense: 1, spellPower: 3, knowledge: 4,
        startingSkills: [{ id: 'scouting', level: 1 }, { id: 'pathfinding', level: 1 }],
        startingSpells: ['haste', 'dispel'],
        startingArmy: [{ unitId: 'cadetPatrol', qty: 14 }, { unitId: 'hoverDrone', qty: 4 }],
        specialty: { type: 'speed', value: 1, descKey: 'spec_pleakley' },
      },
      {
        id: 'captainGantu', portrait: 'gantu', heroClass: 'might',
        attack: 4, defense: 4, spellPower: 1, knowledge: 1,
        startingSkills: [{ id: 'ballistics', level: 1 }, { id: 'leadership', level: 1 }],
        startingSpells: [],
        startingArmy: [{ unitId: 'cadetPatrol', qty: 10 }, { unitId: 'plasmaTrooper', qty: 4 }],
        specialty: { type: 'unit', targetId: 'plasmaTrooper', value: 1, descKey: 'spec_captainGantu' },
      },
      {
        id: 'commander608', portrait: 'commander608', heroClass: 'balanced',
        attack: 3, defense: 3, spellPower: 2, knowledge: 2,
        startingSkills: [{ id: 'archery', level: 1 }, { id: 'logistics', level: 1 }],
        startingSpells: ['precision'],
        startingArmy: [{ unitId: 'cadetPatrol', qty: 14 }, { unitId: 'hoverDrone', qty: 5 }],
        specialty: { type: 'unit', targetId: 'cadetPatrol', value: 1, descKey: 'spec_commander608' },
      },
    ],
    creatures: [
      {
        id: 'cadetPatrol', tier: 1, atk: 3, def: 2, minDmg: 1, maxDmg: 3, hp: 5, speed: 4, growth: 14,
        ranged: true, ammo: 12, flying: false, traits: [], cost: { gold: 50 }, artKey: 'cadet', color: '#93c5fd',
        upgrade: { id: 'laserCadet', atk: 4, def: 3, minDmg: 2, maxDmg: 3, hp: 7, speed: 5, ammo: 16, traits: ['noRangePenalty'], upgradeCost: { gold: 25 } },
      },
      {
        id: 'hoverDrone', tier: 2, atk: 4, def: 5, minDmg: 2, maxDmg: 3, hp: 10, speed: 7, growth: 9,
        ranged: false, ammo: 0, flying: true, traits: ['shielded'], cost: { gold: 95, ore: 1 }, artKey: 'drone', color: '#cbd5e1',
        upgrade: { id: 'shieldDrone', atk: 5, def: 7, minDmg: 2, maxDmg: 4, hp: 13, speed: 8, traits: ['shielded', 'mindImmune'], upgradeCost: { gold: 50 } },
      },
      {
        id: 'plasmaTrooper', tier: 3, atk: 7, def: 5, minDmg: 3, maxDmg: 5, hp: 14, speed: 5, growth: 7,
        ranged: true, ammo: 12, flying: false, traits: [], cost: { gold: 155, ore: 1 }, artKey: 'trooper', color: '#3b82f6',
        upgrade: { id: 'heavyPlasmaTrooper', atk: 8, def: 6, minDmg: 3, maxDmg: 6, hp: 18, speed: 6, ammo: 18, traits: ['doubleShot'], upgradeCost: { gold: 80 } },
      },
      {
        id: 'droidSentinel', tier: 4, atk: 8, def: 9, minDmg: 4, maxDmg: 8, hp: 28, speed: 5, growth: 5,
        ranged: false, ammo: 0, flying: false, traits: ['mindImmune'], cost: { gold: 250, ore: 2 }, artKey: 'sentinel', color: '#64748b',
        upgrade: { id: 'mechJuggernaut', atk: 10, def: 11, minDmg: 5, maxDmg: 9, hp: 36, speed: 6, traits: ['mindImmune', 'armorCrush'], upgradeCost: { gold: 125 } },
      },
      {
        id: 'starCruiser', tier: 5, atk: 11, def: 9, minDmg: 6, maxDmg: 11, hp: 36, speed: 8, growth: 3,
        ranged: true, ammo: 10, flying: true, traits: [], cost: { gold: 420, plasma: 1 }, artKey: 'cruiser', color: '#0ea5e9',
        upgrade: { id: 'orbitalStriker', atk: 13, def: 11, minDmg: 8, maxDmg: 13, hp: 46, speed: 9, ammo: 14, traits: ['noMeleePenalty'], upgradeCost: { gold: 210, plasma: 1 } },
      },
      {
        id: 'gantuTitan', tier: 6, atk: 15, def: 15, minDmg: 13, maxDmg: 22, hp: 96, speed: 6, growth: 2,
        ranged: false, ammo: 0, flying: false, traits: ['armorPierce'], cost: { gold: 760, ore: 2, plasma: 2 }, artKey: 'gantuTitan', color: '#1e293b',
        upgrade: { id: 'admiralDreadnought', atk: 17, def: 17, minDmg: 16, maxDmg: 26, hp: 120, speed: 7, traits: ['armorPierce', 'noRetaliation'], upgradeCost: { gold: 400, plasma: 1 } },
      },
    ],
  },
  {
    id: 'hamsterviel',
    align: 'evil',
    primary: '#dc2626',
    secondary: '#475569',
    accent: '#fb923c',
    rareResource: 'sulfur',
    townTheme: 'volcanic',
    homeTerrain: 'volcanic',
    heroes: [
      {
        id: 'hamsterviel', portrait: 'hamsterviel', heroClass: 'magic',
        attack: 1, defense: 1, spellPower: 4, knowledge: 4,
        startingSkills: [{ id: 'wisdom', level: 1 }, { id: 'sorcery', level: 1 }],
        startingSpells: ['curse', 'plasmaBolt'],
        startingArmy: [{ unitId: 'hamsterMinion', qty: 18 }, { unitId: 'leroyClone', qty: 5 }],
        specialty: { type: 'spell', targetId: 'plasmaBolt', value: 0.25, descKey: 'spec_hamsterviel' },
      },
      {
        id: 'leroy629', portrait: 'leroy', heroClass: 'might',
        attack: 5, defense: 3, spellPower: 1, knowledge: 1,
        startingSkills: [{ id: 'ballistics', level: 1 }, { id: 'logistics', level: 1 }],
        startingSpells: [],
        startingArmy: [{ unitId: 'hamsterMinion', qty: 16 }, { unitId: 'leroyClone', qty: 7 }],
        specialty: { type: 'unit', targetId: 'leroyClone', value: 1, descKey: 'spec_leroy629' },
      },
      {
        id: 'mertle', portrait: 'mertle', heroClass: 'balanced',
        attack: 2, defense: 3, spellPower: 3, knowledge: 2,
        startingSkills: [{ id: 'leadership', level: 1 }, { id: 'mysticism', level: 1 }],
        startingSpells: ['slow'],
        startingArmy: [{ unitId: 'hamsterMinion', qty: 18 }, { unitId: 'turretBot', qty: 3 }],
        specialty: { type: 'gold', value: 350, descKey: 'spec_mertle' },
      },
      {
        id: 'cyberHamster', portrait: 'cyberHamster', heroClass: 'might',
        attack: 3, defense: 4, spellPower: 1, knowledge: 2,
        startingSkills: [{ id: 'archery', level: 1 }, { id: 'estates', level: 1 }],
        startingSpells: ['shield'],
        startingArmy: [{ unitId: 'hamsterMinion', qty: 15 }, { unitId: 'turretBot', qty: 4 }],
        specialty: { type: 'unit', targetId: 'turretBot', value: 1, descKey: 'spec_cyberHamster' },
      },
    ],
    creatures: [
      {
        id: 'hamsterMinion', tier: 1, atk: 2, def: 2, minDmg: 1, maxDmg: 2, hp: 5, speed: 5, growth: 18,
        ranged: false, ammo: 0, flying: false, traits: ['swarm'], cost: { gold: 35 }, artKey: 'minion', color: '#a8a29e',
        upgrade: { id: 'capedMinion', atk: 3, def: 3, minDmg: 1, maxDmg: 3, hp: 7, speed: 6, traits: ['swarm', 'fast'], upgradeCost: { gold: 20 } },
      },
      {
        id: 'leroyClone', tier: 2, atk: 5, def: 3, minDmg: 2, maxDmg: 4, hp: 10, speed: 6, growth: 10,
        ranged: false, ammo: 0, flying: false, traits: [], cost: { gold: 90, ore: 1 }, artKey: 'leroyUnit', color: '#dc2626',
        upgrade: { id: 'redFuryClone', atk: 6, def: 4, minDmg: 3, maxDmg: 5, hp: 13, speed: 7, traits: ['noRetaliation'], upgradeCost: { gold: 50 } },
      },
      {
        id: 'turretBot', tier: 3, atk: 7, def: 6, minDmg: 3, maxDmg: 6, hp: 16, speed: 4, growth: 7,
        ranged: true, ammo: 10, flying: false, traits: ['mindImmune'], cost: { gold: 150, ore: 1 }, artKey: 'turret', color: '#71717a',
        upgrade: { id: 'siegeBlasterBot', atk: 8, def: 7, minDmg: 4, maxDmg: 7, hp: 20, speed: 5, ammo: 14, traits: ['mindImmune', 'noRangePenalty'], upgradeCost: { gold: 80 } },
      },
      {
        id: 'fibberFiend', tier: 4, atk: 9, def: 7, minDmg: 5, maxDmg: 9, hp: 23, speed: 6, growth: 5,
        ranged: false, ammo: 0, flying: false, traits: ['highVariance'], cost: { gold: 245, sulfur: 1 }, artKey: 'fibber', color: '#f97316',
        upgrade: { id: 'shockFiend', atk: 11, def: 8, minDmg: 6, maxDmg: 11, hp: 29, speed: 7, traits: ['highVariance', 'shockCounter'], upgradeCost: { gold: 120 } },
      },
      {
        id: 'amnesioWraith', tier: 5, atk: 10, def: 9, minDmg: 6, maxDmg: 10, hp: 36, speed: 8, growth: 3,
        ranged: false, ammo: 0, flying: true, traits: ['slowOnHit'], cost: { gold: 390, sulfur: 1, crystal: 1 }, artKey: 'amnesio', color: '#9333ea',
        upgrade: { id: 'memoryPhantom', atk: 12, def: 11, minDmg: 8, maxDmg: 12, hp: 46, speed: 9, traits: ['slowOnHit', 'noRetaliation'], upgradeCost: { gold: 200, sulfur: 1 } },
      },
      {
        id: 'megaMech', tier: 6, atk: 15, def: 15, minDmg: 13, maxDmg: 21, hp: 94, speed: 5, growth: 2,
        ranged: false, ammo: 0, flying: false, traits: ['flameBreath'], cost: { gold: 760, ore: 3, sulfur: 2 }, artKey: 'warbot', color: '#111827',
        upgrade: { id: 'emperorWarbot', atk: 17, def: 17, minDmg: 16, maxDmg: 25, hp: 120, speed: 6, traits: ['flameBreath', 'mindImmune'], upgradeCost: { gold: 400, sulfur: 1 } },
      },
    ],
  },
];

export const FACTION_MAP = Object.fromEntries(FACTIONS.map(f => [f.id, f]));

const HERO_INDEX = new Map();
const CREATURE_INDEX = new Map();
const UPGRADE_INDEX = new Map();

for (const fac of FACTIONS) {
  for (const h of fac.heroes) {
    HERO_INDEX.set(h.id, { ...h, factionId: fac.id });
  }
  for (const c of fac.creatures) {
    const base = { ...c, factionId: fac.id, upgraded: false };
    CREATURE_INDEX.set(c.id, base);
    if (c.upgrade) {
      const upDef = {
        ...base,
        ...c.upgrade,
        baseId: c.id,
        upgraded: true,
        traits: Array.isArray(c.upgrade.traits) ? c.upgrade.traits : base.traits,
      };
      UPGRADE_INDEX.set(c.id, upDef);
      CREATURE_INDEX.set(c.upgrade.id, upDef);
    }
  }
}

export function getFaction(id) {
  return FACTION_MAP[id] || FACTIONS[0];
}

export function getHeroDef(id) {
  return HERO_INDEX.get(id) || null;
}

export function getHeroSpecialty(heroOrDef) {
  if (!heroOrDef) return null;
  if (heroOrDef.specialty) return heroOrDef.specialty;
  const def = getHeroDef(heroOrDef.defId || heroOrDef.id);
  return def?.specialty || null;
}

export function getCreatureDef(id, upgraded = false) {
  if (upgraded && UPGRADE_INDEX.has(id)) return UPGRADE_INDEX.get(id);
  return CREATURE_INDEX.get(id) || null;
}

export function getAllHeroes() {
  return Array.from(HERO_INDEX.values());
}

export function getAllBaseCreatures() {
  return FACTIONS.flatMap(f => f.creatures);
}

export const PLAYER_COLORS = [
  { id: 'blue',   hex: '#3b82f6', light: '#93c5fd', dark: '#1e3a8a' },
  { id: 'red',    hex: '#ef4444', light: '#fca5a5', dark: '#7f1d1d' },
  { id: 'green',  hex: '#22c55e', light: '#86efac', dark: '#14532d' },
  { id: 'purple', hex: '#a855f7', light: '#d8b4fe', dark: '#581c87' },
];
