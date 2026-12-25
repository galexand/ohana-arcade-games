// 6-Mission Story Campaign: "The Battle for Earth"
// Pre-mission 3-choice bonus picker, hero carry-over, pod/survive/crown objectives.

import { getFaction, getHeroDef } from '../data/factions.js';
import { TERRAINS, generateScenarioMap } from '../data/maps.js';
import { STARTING_RESOURCES } from '../data/resources.js';
import {
  createHeroInstance,
  createFogGrid,
  getHeroMaxMana,
  getHeroMaxMove,
  getPlayerCastles,
  getPlayerHeroes,
} from './state.js';
import { refreshTavernHeroes } from './castle.js';
import { updateFog } from './adventure.js';
import { createRng } from './rng.js';

export const CAMPAIGN_MISSIONS = [
  {
    index: 0,
    id: 'm1_kauai',
    width: 26, height: 26,
    scenarioBase: 'aloha_cove',
    seed: 1001,
    difficulty: 'easy',
    objective: 'conquest',
    playerFaction: 'experiments',
    playerHero: 'stitch626',
    extraHeroes: [],
    enemies: [{ factionId: 'federation', heroId: 'captainGantu' }],
    praiseKey: 'councilPraise_0',
    bonuses: [
      { id: 'b_gold', kind: 'gold', amount: 2000 },
      { id: 'b_lei', kind: 'artifact', artifactId: 'alohaLei' },
      { id: 'b_sparky', kind: 'unit', unitId: 'sparkySprite', qty: 12 },
    ],
  },
  {
    index: 1,
    id: 'm2_pods',
    width: 30, height: 30,
    scenarioBase: 'aloha_cove',
    seed: 2002,
    difficulty: 'normal',
    objective: 'collectPods',
    targetPods: 5,
    playerFaction: 'experiments',
    playerHero: 'stitch626',
    extraHeroes: [],
    enemies: [{ factionId: 'federation', heroId: 'pleakley' }],
    praiseKey: 'councilPraise_1',
    bonuses: [
      { id: 'b_board', kind: 'artifact', artifactId: 'surfboardSwiftness' },
      { id: 'b_crys', kind: 'resources', resources: { gold: 1500, crystal: 5 } },
      { id: 'b_baby', kind: 'unit', unitId: 'babyfierPuff', qty: 8 },
    ],
  },
  {
    index: 2,
    id: 'm3_siege',
    width: 30, height: 30,
    scenarioBase: 'twin_volcanoes',
    seed: 3003,
    difficulty: 'normal',
    objective: 'surviveDays',
    targetDays: 14,
    playerFaction: 'ohana',
    playerHero: 'lilo',
    extraHeroes: [],
    enemies: [{ factionId: 'federation', heroId: 'captainGantu' }],
    praiseKey: 'councilPraise_2',
    bonuses: [
      { id: 'b_citadel', kind: 'building', buildingId: 'citadel' },
      { id: 'b_pauldron', kind: 'artifact', artifactId: 'gantuPauldron' },
      { id: 'b_slinger', kind: 'unit', unitId: 'coconutSlinger', qty: 10 },
    ],
  },
  {
    index: 3,
    id: 'm4_alliance',
    width: 34, height: 34,
    scenarioBase: 'twin_volcanoes',
    seed: 4004,
    difficulty: 'normal',
    objective: 'conquest',
    playerFaction: 'ohana',
    playerHero: 'lilo',
    extraHeroes: ['stitch626'],
    enemies: [{ factionId: 'hamsterviel', heroId: 'leroy629' }],
    praiseKey: 'councilPraise_3',
    bonuses: [
      { id: 'b_core', kind: 'artifact', artifactId: 'plasmaCore' },
      { id: 'b_surfer', kind: 'unit', unitId: 'surfRider', qty: 5 },
      { id: 'b_gold3', kind: 'gold', amount: 3000 },
    ],
  },
  {
    index: 4,
    id: 'm5_volcano',
    width: 36, height: 36,
    scenarioBase: 'archipelago',
    seed: 5005,
    difficulty: 'hard',
    objective: 'findCrown',
    playerFaction: 'experiments',
    playerHero: 'stitch626',
    extraHeroes: [],
    enemies: [{ factionId: 'hamsterviel', heroId: 'mertle' }],
    praiseKey: 'councilPraise_4',
    bonuses: [
      { id: 'b_compass', kind: 'artifact', artifactId: 'oceanicCompass' },
      { id: 'b_shaman', kind: 'unit', unitId: 'volcanoShaman', qty: 4 },
      { id: 'b_rare', kind: 'resources', resources: { sulfur: 8, plasma: 6 } },
    ],
  },
  {
    index: 5,
    id: 'm6_earth',
    width: 40, height: 40,
    scenarioBase: 'battle_for_earth',
    seed: 6006,
    difficulty: 'hard',
    objective: 'conquest',
    playerFaction: 'ohana',
    playerHero: 'lilo',
    extraHeroes: ['stitch626'],
    enemies: [
      { factionId: 'hamsterviel', heroId: 'hamsterviel' },
      { factionId: 'hamsterviel', heroId: 'leroy629' },
    ],
    praiseKey: 'councilPraise_5',
    bonuses: [
      { id: 'b_medallion', kind: 'artifact', artifactId: 'councilMedallion' },
      { id: 'b_alpha', kind: 'unit', unitId: 'alpha626', qty: 3 },
      { id: 'b_gold5', kind: 'gold', amount: 5000 },
    ],
  },
];

export function extractCarryHero(hero) {
  if (!hero) return null;
  return {
    level: hero.level,
    xp: hero.xp,
    attack: hero.attack,
    defense: hero.defense,
    spellPower: hero.spellPower,
    knowledge: hero.knowledge,
    skills: hero.skills.map(s => ({ ...s })),
    spells: [...hero.spells],
    artifacts: hero.artifacts.slice(0, 3),
  };
}

function applyBonus(state, hero, castle, bonus) {
  if (!bonus) return;
  const player = state.players[0];
  if (bonus.kind === 'gold') {
    player.resources.gold += bonus.amount;
  } else if (bonus.kind === 'resources') {
    for (const [k, v] of Object.entries(bonus.resources)) {
      player.resources[k] = (player.resources[k] || 0) + v;
    }
  } else if (bonus.kind === 'artifact') {
    hero.artifacts.push(bonus.artifactId);
  } else if (bonus.kind === 'unit') {
    const existing = hero.army.find(s => s.unitId === bonus.unitId && !s.upgraded);
    if (existing) existing.qty += bonus.qty;
    else if (hero.army.length < 5) hero.army.push({ unitId: bonus.unitId, qty: bonus.qty, upgraded: false });
  } else if (bonus.kind === 'building') {
    if (!castle.buildings.includes(bonus.buildingId)) castle.buildings.push(bonus.buildingId);
  }
}

function getReachableTileSet(map, startX, startY) {
  const key = (x, y) => `${x},${y}`;
  const seen = new Set([key(startX, startY)]);
  const queue = [{ x: startX, y: startY }];
  let head = 0;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (head < queue.length) {
    const cur = queue[head++];
    for (const [dx, dy] of dirs) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (nx < 0 || ny < 0 || nx >= map.width || ny >= map.height) continue;
      const k = key(nx, ny);
      if (seen.has(k)) continue;
      if (!TERRAINS[map.tiles[ny][nx]].passable) continue;
      seen.add(k);
      queue.push({ x: nx, y: ny });
    }
  }
  return seen;
}

function placePodsOnMap(map, count, seed) {
  const rng = createRng(seed + 555);
  const occ = new Set(map.objects.map(o => `${o.x},${o.y}`));
  const home = map.castles[0];
  const reachable = getReachableTileSet(map, home.entranceX, home.entranceY);
  const candidates = [];
  for (let y = 3; y < map.height - 3; y++) {
    for (let x = 3; x < map.width - 3; x++) {
      if (!TERRAINS[map.tiles[y][x]].passable) continue;
      if (!reachable.has(`${x},${y}`)) continue;
      if (occ.has(`${x},${y}`)) continue;
      const distHome = Math.hypot(x - home.x, y - home.y);
      if (distHome < 4) continue;
      candidates.push({ x, y });
    }
  }
  const picked = rng.shuffle(candidates);
  let placed = 0;
  for (const pt of picked) {
    if (placed >= count) break;
    map.objects.push({ id: `pod_${placed + 1}`, type: 'pod', podNum: placed + 1, x: pt.x, y: pt.y });
    placed++;
  }
  return placed;
}

function ensureMinimumObelisks(map, minCount, seed) {
  const existing = map.objects.filter(o => o.type === 'obelisk');
  if (existing.length >= minCount) {
    map.totalObelisks = existing.length;
    return existing.length;
  }
  const rng = createRng(seed + 888);
  const occ = new Set(map.objects.map(o => `${o.x},${o.y}`));
  const home = map.castles[0];
  const reachable = getReachableTileSet(map, home.entranceX, home.entranceY);
  const candidates = [];
  for (let y = 2; y < map.height - 2; y++) {
    for (let x = 2; x < map.width - 2; x++) {
      if (!reachable.has(`${x},${y}`) || occ.has(`${x},${y}`)) continue;
      if (Math.hypot(x - home.x, y - home.y) < 5) continue;
      candidates.push({ x, y });
    }
  }
  const shuffled = rng.shuffle(candidates);
  let count = existing.length;
  for (const pt of shuffled) {
    if (count >= minCount) break;
    count++;
    map.objects.push({
      id: `obelisk_extra_${count}`,
      type: 'obelisk',
      x: pt.x,
      y: pt.y,
      visitedPlayers: [],
    });
  }
  map.totalObelisks = count;
  return count;
}

export function createCampaignMissionGame(missionIndex, bonusIndex = 0, progress = null) {
  const mission = CAMPAIGN_MISSIONS[missionIndex] || CAMPAIGN_MISSIONS[0];
  const playerConfigs = [
    { factionId: mission.playerFaction, heroId: mission.playerHero, isAI: false },
    ...mission.enemies.map(e => ({ factionId: e.factionId, heroId: e.heroId, isAI: true })),
  ];

  const map = generateScenarioMap(mission.scenarioBase, playerConfigs, mission.seed);
  const startRes = STARTING_RESOURCES[mission.difficulty] || STARTING_RESOURCES.normal;

  const colors = [
    { hex: '#3b82f6', light: '#93c5fd', dark: '#1e3a8a' },
    { hex: '#ef4444', light: '#fca5a5', dark: '#7f1d1d' },
    { hex: '#a855f7', light: '#d8b4fe', dark: '#581c87' },
  ];

  const players = playerConfigs.map((cfg, idx) => ({
    id: idx,
    nameKey: 'playerSlot',
    factionId: cfg.factionId,
    color: colors[idx % colors.length].hex,
    colorLight: colors[idx % colors.length].light,
    colorDark: colors[idx % colors.length].dark,
    isAI: Boolean(cfg.isAI),
    alive: true,
    resources: { ...startRes },
    obelisksVisited: 0,
    podsCollected: 0,
  }));

  const heroes = [];
  map.castles.forEach((castle, idx) => {
    const cfg = playerConfigs[idx];
    const fac = getFaction(cfg.factionId);
    const def = getHeroDef(cfg.heroId) || fac.heroes[0];
    heroes.push(createHeroInstance(`hero_${idx + 1}`, idx, def, castle.entranceX, castle.entranceY));
  });

  // Spawn allied extra heroes (M4 Stitch + Lilo, M6 Stitch + Lilo!)
  const pCastle = map.castles[0];
  mission.extraHeroes.forEach((hId, i) => {
    const def = getHeroDef(hId);
    if (!def) return;
    const spawnX = Math.min(map.width - 2, pCastle.entranceX + 1 + i);
    const spawnY = pCastle.entranceY;
    if (!TERRAINS[map.tiles[spawnY][spawnX]].passable) map.tiles[spawnY][spawnX] = 'grass';
    heroes.push(createHeroInstance(`hero_extra_${i + 1}`, 0, def, spawnX, spawnY));
  });

  // Apply carry-over stats/skills/spells/artifacts to Player 0's main hero
  const mainHero = heroes[0];
  if (progress && progress.carryHero && missionIndex > 0) {
    const ch = progress.carryHero;
    mainHero.level = Math.max(mainHero.level, ch.level || 1);
    mainHero.xp = ch.xp || 0;
    mainHero.attack = Math.max(mainHero.attack, ch.attack || mainHero.attack);
    mainHero.defense = Math.max(mainHero.defense, ch.defense || mainHero.defense);
    mainHero.spellPower = Math.max(mainHero.spellPower, ch.spellPower || mainHero.spellPower);
    mainHero.knowledge = Math.max(mainHero.knowledge, ch.knowledge || mainHero.knowledge);
    if (Array.isArray(ch.skills) && ch.skills.length) mainHero.skills = ch.skills.map(s => ({ ...s }));
    if (Array.isArray(ch.spells)) {
      for (const sp of ch.spells) if (!mainHero.spells.includes(sp)) mainHero.spells.push(sp);
    }
    if (Array.isArray(ch.artifacts)) {
      for (const a of ch.artifacts) if (!mainHero.artifacts.includes(a)) mainHero.artifacts.push(a);
    }
    mainHero.mana = getHeroMaxMana(mainHero);
    mainHero.movePoints = getHeroMaxMove(mainHero, 1);
  }

  // Mission-specific pod placement
  let placedPods = 0;
  if (mission.objective === 'collectPods') {
    placedPods = placePodsOnMap(map, mission.targetPods || 5, mission.seed);
  }

  // Ensure Mission 5 has at least 3 reachable obelisk objects placed on the map
  if (mission.objective === 'findCrown') {
    ensureMinimumObelisks(map, 3, mission.seed);
  }

  const state = {
    mode: 'campaign',
    scenarioId: mission.scenarioBase,
    difficulty: mission.difficulty,
    seed: mission.seed,
    map,
    players,
    heroes,
    fog: players.map(() => createFogGrid(map.width, map.height)),
    activePlayerIndex: 0,
    selectedHeroId: mainHero.id,
    day: 1,
    week: 1,
    month: 1,
    totalDays: 1,
    totalWeeks: 1,
    weekThemeIndex: missionIndex % 5,
    pendingLevelUps: [],
    pendingChest: null,
    logs: [],
    winner: null,
    ultimateArtifactFound: false,
    nextHeroSeq: heroes.length + 1,
    campaign: {
      missionIndex,
      missionId: mission.id,
      objective: mission.objective,
      targetPods: placedPods || mission.targetPods || 0,
      targetDays: mission.targetDays || 0,
      podsCollected: 0,
    },
  };

  // Apply chosen pre-mission bonus
  applyBonus(state, mainHero, pCastle, mission.bonuses[bonusIndex] || mission.bonuses[0]);

  for (const castle of state.map.castles) refreshTavernHeroes(state, castle);
  for (const p of state.players) updateFog(state, p.id);

  return state;
}

export function evaluateCampaignObjectives(state) {
  const cm = state.campaign;
  if (!cm) return { ended: false };

  const humanCastles = getPlayerCastles(state, 0).length;
  const humanHeroes = getPlayerHeroes(state, 0).length;
  if (humanCastles === 0 && humanHeroes === 0) {
    return { ended: true, victory: false, winnerId: 1, reason: 'defeated', missionIndex: cm.missionIndex };
  }

  const enemiesAlive = state.players.slice(1).some(p => {
    const ec = getPlayerCastles(state, p.id).length;
    const eh = getPlayerHeroes(state, p.id).length;
    return ec > 0 || eh > 0;
  });

  if (cm.objective === 'collectPods' && cm.podsCollected >= cm.targetPods) {
    return { ended: true, victory: true, winnerId: 0, reason: 'collectPods', missionIndex: cm.missionIndex };
  }
  if (cm.objective === 'surviveDays' && state.totalDays >= cm.targetDays) {
    return { ended: true, victory: true, winnerId: 0, reason: 'surviveDays', missionIndex: cm.missionIndex };
  }
  if (cm.objective === 'findCrown' && state.ultimateArtifactFound) {
    return { ended: true, victory: true, winnerId: 0, reason: 'findCrown', missionIndex: cm.missionIndex };
  }
  if (!enemiesAlive) {
    return { ended: true, victory: true, winnerId: 0, reason: 'conquest', missionIndex: cm.missionIndex };
  }

  return { ended: false };
}

export function getCampaignObjectiveSummary(state, t) {
  const cm = state.campaign;
  if (!cm) return '';
  if (cm.objective === 'collectPods') {
    return t('objSum_pods', { cur: cm.podsCollected, total: cm.targetPods });
  }
  if (cm.objective === 'surviveDays') {
    return t('objSum_days', { cur: state.totalDays, total: cm.targetDays });
  }
  if (cm.objective === 'findCrown') {
    return t('objSum_crown', { cur: state.players[0].obelisksVisited, total: state.map.totalObelisks });
  }
  return t('objSum_conquest');
}
