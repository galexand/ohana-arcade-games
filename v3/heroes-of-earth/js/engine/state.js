// Pure GameState creation, hero stats, economy, turn & calendar engine.

import { STARTING_RESOURCES, MINE_INCOME, RESOURCE_KEYS } from '../data/resources.js';
import { getFaction, getHeroDef, getHeroSpecialty, PLAYER_COLORS, getCreatureDef } from '../data/factions.js';
import { getArtifactDef } from '../data/artifacts.js';
import { SKILLS } from '../data/skills.js';
import { BUILDING_MAP } from '../data/buildings.js';
import { generateScenarioMap, getScenarioDef } from '../data/maps.js';
import { createRng } from './rng.js';
import { refreshTavernHeroes } from './castle.js';
import { evaluateCampaignObjectives } from './campaign.js';

export const BASE_HERO_MOVE = 1500;
export const BASE_SIGHT_RADIUS = 5;
export const MAX_ARMY_SLOTS = 5;
export const MAX_HERO_SKILLS = 8;

export function getSkillLevel(hero, skillId) {
  const found = hero.skills.find(s => s.id === skillId);
  return found ? found.level : 0;
}

export function getArtifactBonus(hero, key) {
  let total = 0;
  for (const artId of hero.artifacts) {
    const def = getArtifactDef(artId);
    if (def && def.bonuses && def.bonuses[key]) total += def.bonuses[key];
  }
  return total;
}

export function getHeroEffectiveStats(hero) {
  return {
    attack: hero.attack + getArtifactBonus(hero, 'attack'),
    defense: hero.defense + getArtifactBonus(hero, 'defense'),
    spellPower: hero.spellPower + getArtifactBonus(hero, 'spellPower'),
    knowledge: hero.knowledge + getArtifactBonus(hero, 'knowledge'),
  };
}

export function getHeroMaxMana(hero) {
  const stats = getHeroEffectiveStats(hero);
  return Math.max(10, stats.knowledge * 10);
}

export function getHeroMaxMove(hero, totalWeeks = 1) {
  let move = BASE_HERO_MOVE;
  const logLvl = getSkillLevel(hero, 'logistics');
  if (logLvl > 0) {
    move = Math.round(move * (1 + SKILLS.logistics.values[logLvl - 1]));
  }
  move += getArtifactBonus(hero, 'move');
  if (hero.stablesWeek && hero.stablesWeek === totalWeeks) {
    move += 400;
  }
  return move;
}

export function getHeroSightRadius(hero) {
  let r = BASE_SIGHT_RADIUS;
  const scoutLvl = getSkillLevel(hero, 'scouting');
  if (scoutLvl > 0) r += SKILLS.scouting.values[scoutLvl - 1];
  r += getArtifactBonus(hero, 'sight');
  return r;
}

export function getHeroMorale(hero) {
  let m = hero.tempMorale || 0;
  const leadLvl = getSkillLevel(hero, 'leadership');
  if (leadLvl > 0) m += SKILLS.leadership.values[leadLvl - 1];
  m += getArtifactBonus(hero, 'morale');
  return m;
}

export function getHeroLuck(hero) {
  let l = hero.tempLuck || 0;
  const luckLvl = getSkillLevel(hero, 'luck');
  if (luckLvl > 0) l += SKILLS.luck.values[luckLvl - 1];
  l += getArtifactBonus(hero, 'luck');
  return l;
}

export function getNextLevelXp(level) {
  return Math.round(1000 * Math.pow(level, 1.35));
}

export function getHeroById(state, heroId) {
  return state.heroes.find(h => h.id === heroId && h.alive) || null;
}

export function getHeroAt(state, x, y) {
  return state.heroes.find(h => h.alive && h.x === x && h.y === y) || null;
}

export function getObjectAt(state, x, y) {
  return state.map.objects.find(o => o.x === x && o.y === y) || null;
}

export function getCastleById(state, castleId) {
  return state.map.castles.find(c => c.id === castleId) || null;
}

export function getVisitingHero(state, castle) {
  if (!castle) return null;
  return state.heroes.find(
    h => h.alive && h.owner === castle.owner && h.x === castle.entranceX && h.y === castle.entranceY
  ) || null;
}

export function getPlayerDailyIncome(state, playerId) {
  const income = {};
  for (const k of RESOURCE_KEYS) income[k] = 0;

  // Castles (civic buildings)
  for (const castle of state.map.castles) {
    if (castle.owner !== playerId) continue;
    let best = 0;
    for (const bId of castle.buildings) {
      const def = BUILDING_MAP[bId];
      if (def && def.income && def.income > best) best = def.income;
    }
    income.gold += best;
  }

  // Owned mines
  for (const obj of state.map.objects) {
    if (obj.type === 'mine' && obj.owner === playerId) {
      income[obj.resource] = (income[obj.resource] || 0) + (MINE_INCOME[obj.resource] || 0);
    }
  }

  // Hero Estates skill + artifact dailyGold + gold specialty
  for (const hero of state.heroes) {
    if (!hero.alive || hero.owner !== playerId) continue;
    const estLvl = getSkillLevel(hero, 'estates');
    if (estLvl > 0) income.gold += SKILLS.estates.values[estLvl - 1];
    income.gold += getArtifactBonus(hero, 'dailyGold');
    const spec = getHeroSpecialty(hero);
    if (spec && spec.type === 'gold') income.gold += spec.value || 350;
  }

  return income;
}

export function createHeroInstance(id, owner, heroDef, x, y) {
  const maxMana = Math.max(10, heroDef.knowledge * 10);
  const hero = {
    id,
    owner,
    defId: heroDef.id,
    factionId: heroDef.factionId,
    portrait: heroDef.portrait,
    heroClass: heroDef.heroClass,
    x,
    y,
    facing: 1,
    alive: true,
    level: 1,
    xp: 0,
    attack: heroDef.attack,
    defense: heroDef.defense,
    spellPower: heroDef.spellPower,
    knowledge: heroDef.knowledge,
    skills: heroDef.startingSkills.map(s => ({ ...s })),
    spells: [...heroDef.startingSpells],
    artifacts: [],
    army: heroDef.startingArmy.map(st => ({ unitId: st.unitId, qty: st.qty, upgraded: false })),
    movePoints: BASE_HERO_MOVE,
    mana: maxMana,
    tempMorale: 0,
    tempLuck: 0,
    stablesWeek: 0,
    pendingPath: null,
  };
  hero.movePoints = getHeroMaxMove(hero, 1);
  return hero;
}

export function createFogGrid(w, h) {
  return {
    explored: Array.from({ length: h }, () => new Uint8Array(w)),
    visible: Array.from({ length: h }, () => new Uint8Array(w)),
  };
}

export function createSkirmishGame({ scenarioId = 'aloha_cove', difficulty = 'normal', players: playerConfigs, seed = null, mode = 'skirmish' }) {
  const scen = getScenarioDef(scenarioId);
  const finalSeed = seed !== null ? seed : Math.floor(Math.random() * 1e9);
  const defaultConfigs = [
    { factionId: 'ohana', heroId: 'lilo', isAI: false },
    { factionId: 'hamsterviel', heroId: 'hamsterviel', isAI: mode !== 'hotseat' },
    { factionId: 'federation', heroId: 'captainGantu', isAI: true },
    { factionId: 'experiments', heroId: 'stitch626', isAI: true },
  ].slice(0, scen.defaultPlayers);

  const configs = (playerConfigs && playerConfigs.length >= 2) ? playerConfigs : defaultConfigs;
  const map = generateScenarioMap(scen.id, configs, finalSeed);
  const startRes = STARTING_RESOURCES[difficulty] || STARTING_RESOURCES.normal;

  const players = configs.map((cfg, idx) => {
    const color = PLAYER_COLORS[idx % PLAYER_COLORS.length];
    const fac = getFaction(cfg.factionId);
    return {
      id: idx,
      nameKey: `playerSlot`,
      factionId: fac.id,
      color: color.hex,
      colorLight: color.light,
      colorDark: color.dark,
      isAI: Boolean(cfg.isAI),
      alive: true,
      resources: { ...startRes },
      obelisksVisited: 0,
    };
  });

  const heroes = [];
  map.castles.forEach((castle, idx) => {
    const cfg = configs[idx];
    const fac = getFaction(cfg.factionId);
    const chosen = getHeroDef(cfg.heroId) && getHeroDef(cfg.heroId).factionId === fac.id
      ? getHeroDef(cfg.heroId)
      : fac.heroes[0];
    const hero = createHeroInstance(`hero_${idx + 1}`, idx, chosen, castle.entranceX, castle.entranceY);
    heroes.push(hero);
  });

  const fog = players.map(() => createFogGrid(map.width, map.height));

  const state = {
    mode,
    scenarioId: scen.id,
    difficulty,
    seed: finalSeed,
    map,
    players,
    heroes,
    fog,
    activePlayerIndex: 0,
    selectedHeroId: heroes[0] ? heroes[0].id : null,
    day: 1,
    week: 1,
    month: 1,
    totalDays: 1,
    totalWeeks: 1,
    weekThemeIndex: 0,
    pendingLevelUps: [],
    pendingChest: null,
    logs: [],
    winner: null,
    nextHeroSeq: heroes.length + 1,
  };

  for (const castle of state.map.castles) {
    refreshTavernHeroes(state, castle);
  }

  return state;
}

export function getActivePlayer(state) {
  return state.players[state.activePlayerIndex] || state.players[0];
}

export function getPlayerHeroes(state, playerId) {
  return state.heroes.filter(h => h.alive && h.owner === playerId);
}

export function getPlayerCastles(state, playerId) {
  return state.map.castles.filter(c => c.owner === playerId);
}

export function getCastleWeeklyGrowth(castle, tier) {
  const fac = getFaction(castle.factionId);
  const unit = fac.creatures[tier - 1];
  if (!unit) return 0;
  let hasBase = castle.buildings.includes(`dwelling${tier}`);
  if (!hasBase) return 0;
  let growth = unit.growth;
  if (castle.buildings.includes('well')) growth += 2;
  if (castle.buildings.includes('castle')) growth = Math.round(growth * 2.0);
  else if (castle.buildings.includes('citadel')) growth = Math.round(growth * 1.5);
  return growth;
}

export function advanceDay(state) {
  state.totalDays += 1;
  state.day += 1;

  let newWeek = false;
  if (state.day > 7) {
    state.day = 1;
    state.week += 1;
    state.totalWeeks += 1;
    newWeek = true;
    if (state.week > 4) {
      state.week = 1;
      state.month += 1;
    }
    const rng = createRng(state.seed + state.totalWeeks * 97);
    state.weekThemeIndex = rng.int(0, 4);
  }

  // Daily income & castle reset
  const incomeReports = [];
  for (const p of state.players) {
    if (!p.alive) continue;
    const inc = getPlayerDailyIncome(state, p.id);
    for (const k of RESOURCE_KEYS) {
      p.resources[k] = (p.resources[k] || 0) + (inc[k] || 0);
    }
    incomeReports.push({ playerId: p.id, income: inc });
  }

  for (const castle of state.map.castles) {
    castle.builtToday = false;
    if (newWeek) {
      for (let tier = 1; tier <= 6; tier++) {
        castle.pools[tier] = (castle.pools[tier] || 0) + getCastleWeeklyGrowth(castle, tier);
      }
      refreshTavernHeroes(state, castle);
    }
  }

  // Refresh external dwellings on new week
  if (newWeek) {
    for (const obj of state.map.objects) {
      if (obj.type === 'dwelling') {
        const def = getCreatureDef(obj.unitId);
        obj.available = (obj.available || 0) + (obj.weeklyGrowth || (def ? def.growth : 4));
      }
    }
  }

  // Refresh hero movement & mana
  for (const hero of state.heroes) {
    if (!hero.alive) continue;
    if (newWeek) hero.stablesWeek = 0;
    hero.movePoints = getHeroMaxMove(hero, state.totalWeeks);
    const mystLvl = getSkillLevel(hero, 'mysticism');
    const regen = 1 + (mystLvl > 0 ? SKILLS.mysticism.values[mystLvl - 1] : 0);
    hero.mana = Math.min(getHeroMaxMana(hero), hero.mana + regen);
  }

  return { newWeek, day: state.day, week: state.week, month: state.month, weekThemeIndex: state.weekThemeIndex, incomeReports };
}

export function endPlayerTurn(state) {
  const n = state.players.length;
  let nextIdx = (state.activePlayerIndex + 1) % n;
  let wrapped = nextIdx <= state.activePlayerIndex;
  let safety = n + 1;
  while (!state.players[nextIdx].alive && safety-- > 0) {
    const prev = nextIdx;
    nextIdx = (nextIdx + 1) % n;
    if (nextIdx <= prev) wrapped = true;
  }

  let dayResult = null;
  if (wrapped) {
    dayResult = advanceDay(state);
  }

  state.activePlayerIndex = nextIdx;
  const pHeroes = getPlayerHeroes(state, nextIdx);
  state.selectedHeroId = pHeroes.length > 0 ? pHeroes[0].id : null;

  return {
    activePlayerIndex: nextIdx,
    activePlayer: state.players[nextIdx],
    dayResult,
  };
}

export function evaluateVictoryState(state) {
  // Update player alive flags
  for (const p of state.players) {
    const castles = getPlayerCastles(state, p.id).length;
    const heroes = getPlayerHeroes(state, p.id).length;
    p.alive = castles > 0 || heroes > 0;
  }

  if (state.mode === 'campaign') {
    const res = evaluateCampaignObjectives(state);
    if (res.ended) state.winner = res.winnerId;
    return res;
  }

  const alive = state.players.filter(p => p.alive);
  if (alive.length <= 1) {
    const winner = alive[0] || state.players[0];
    state.winner = winner.id;
    return {
      ended: true,
      winnerId: winner.id,
      victory: !winner.isAI,
      reason: 'conquest',
    };
  }
  return { ended: false };
}
