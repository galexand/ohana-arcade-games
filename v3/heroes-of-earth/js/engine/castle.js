// Pure Castle, Building, Garrison, Recruit, Upgrade, Disband, Tavern,
// Marketplace, Mage Guild & Hero-to-Hero Trade engine.

import { RESOURCES, RESOURCE_KEYS } from '../data/resources.js';
import { getFaction, getHeroDef, getAllHeroes, getCreatureDef } from '../data/factions.js';
import { BUILDING_MAP } from '../data/buildings.js';
import { getSpellsByLevel } from '../data/spells.js';
import { SKILLS } from '../data/skills.js';
import { createRng } from './rng.js';
import {
  getCastleWeeklyGrowth,
  getHeroMaxMana,
  getSkillLevel,
  getVisitingHero,
  getPlayerHeroes,
  createHeroInstance,
  MAX_ARMY_SLOTS,
} from './state.js';
import { updateFog } from './adventure.js';

export const MAX_HEROES_PER_PLAYER = 6;
export const HERO_HIRE_COST = { gold: 2500 };
export const MAX_GARRISON_SLOTS = 5;

const MAGE_SPELLS_PER_LEVEL = { 1: 3, 2: 3, 3: 2, 4: 2, 5: 1 };

export function canAfford(player, cost = {}) {
  if (!player || !player.resources) return false;
  for (const [k, v] of Object.entries(cost)) {
    if ((v || 0) > (player.resources[k] || 0)) return false;
  }
  return true;
}

export function spendResources(player, cost = {}) {
  for (const [k, v] of Object.entries(cost)) {
    if (v > 0) player.resources[k] = (player.resources[k] || 0) - v;
  }
}

export function getCastleMageLevel(castle) {
  let max = 0;
  for (let i = 1; i <= 5; i++) {
    if (castle.buildings.includes(`mageGuild${i}`)) max = i;
  }
  return max;
}

export function getCastleFortLevel(castle) {
  if (castle.buildings.includes('castle')) return 3;
  if (castle.buildings.includes('citadel')) return 2;
  if (castle.buildings.includes('fort')) return 1;
  return 0;
}

export function getCastleDailyGold(castle) {
  let best = 0;
  for (const bId of castle.buildings) {
    const def = BUILDING_MAP[bId];
    if (def && def.income && def.income > best) best = def.income;
  }
  return best;
}

export function populateMageGuildSpells(state, castle, level) {
  if (!Array.isArray(castle.spells)) castle.spells = [];
  const pool = getSpellsByLevel(level).filter(s => !castle.spells.includes(s.id));
  const want = MAGE_SPELLS_PER_LEVEL[level] || 1;
  const rng = createRng((state.seed || 1337) + level * 193 + castle.x * 31 + castle.y * 17);
  const picked = rng.shuffle(pool).slice(0, want);
  for (const sp of picked) {
    castle.spells.push(sp.id);
  }
  return picked.map(s => s.id);
}

export function teachCastleSpellsToHero(castle, hero) {
  if (!castle || !hero || !Array.isArray(castle.spells) || castle.spells.length === 0) return [];
  const wisLvl = getSkillLevel(hero, 'wisdom');
  const maxSpellLevel = wisLvl > 0 ? SKILLS.wisdom.values[wisLvl - 1] : 2;
  const learned = [];
  for (const spId of castle.spells) {
    if (hero.spells.includes(spId)) continue;
    // Check spell level
    let spLevel = 1;
    for (let lvl = 1; lvl <= 5; lvl++) {
      if (getSpellsByLevel(lvl).some(s => s.id === spId)) {
        spLevel = lvl;
        break;
      }
    }
    if (spLevel <= maxSpellLevel) {
      hero.spells.push(spId);
      learned.push(spId);
    }
  }
  return learned;
}

export function applyCastleVisitEffects(castle, hero) {
  if (!castle || !hero || castle.owner !== hero.owner) {
    return { learnedSpells: [], manaRefilled: false };
  }
  const learnedSpells = teachCastleSpellsToHero(castle, hero);
  let manaRefilled = false;
  if (getCastleMageLevel(castle) > 0) {
    const maxMana = getHeroMaxMana(hero);
    if (hero.mana < maxMana) {
      hero.mana = maxMana;
      manaRefilled = true;
    }
  }
  return { learnedSpells, manaRefilled };
}

export function canBuildBuilding(state, castle, buildingId) {
  const def = BUILDING_MAP[buildingId];
  if (!def) return { ok: false, reason: 'invalid' };
  if (castle.buildings.includes(buildingId)) return { ok: false, reason: 'alreadyBuilt' };
  if (castle.builtToday) return { ok: false, reason: 'builtToday' };

  for (const req of (def.requires || [])) {
    if (!castle.buildings.includes(req)) {
      return { ok: false, reason: 'prereq', missingPrereq: req };
    }
  }

  if (def.uniquePerPlayer) {
    const ownsOther = state.map.castles.some(c => c.owner === castle.owner && c.buildings.includes(buildingId));
    if (ownsOther) return { ok: false, reason: 'uniqueCapitol' };
  }

  const player = state.players[castle.owner];
  if (!canAfford(player, def.cost)) return { ok: false, reason: 'cannotAfford' };

  return { ok: true, reason: 'ready' };
}

export function buildBuilding(state, castle, buildingId) {
  const check = canBuildBuilding(state, castle, buildingId);
  if (!check.ok) return { ok: false, ...check };

  const def = BUILDING_MAP[buildingId];
  const player = state.players[castle.owner];
  spendResources(player, def.cost);
  castle.buildings.push(buildingId);
  castle.builtToday = true;

  let addedUnits = 0;
  let newSpells = [];
  let learnedSpells = [];

  if (def.tier && !def.isUpgrade) {
    addedUnits = getCastleWeeklyGrowth(castle, def.tier);
    castle.pools[def.tier] = (castle.pools[def.tier] || 0) + addedUnits;
  }

  if (def.mageLevel) {
    newSpells = populateMageGuildSpells(state, castle, def.mageLevel);
    const visitor = getVisitingHero(state, castle);
    if (visitor) {
      const res = applyCastleVisitEffects(castle, visitor);
      learnedSpells = res.learnedSpells;
    }
  }

  if (buildingId === 'tavern' && (!castle.tavernHeroes || castle.tavernHeroes.length === 0)) {
    refreshTavernHeroes(state, castle);
  }

  return { ok: true, buildingId, addedUnits, newSpells, learnedSpells };
}

export function getRecruitableUnit(castle, tier) {
  const fac = getFaction(castle.factionId);
  const base = fac.creatures[tier - 1];
  if (!base) return null;
  const upgraded = castle.buildings.includes(`dwelling${tier}up`);
  return getCreatureDef(base.id, upgraded);
}

export function canAcceptUnitStack(list, unitId, upgraded = false, maxSlots = MAX_GARRISON_SLOTS) {
  if (list.some(s => s.unitId === unitId && Boolean(s.upgraded) === Boolean(upgraded))) return true;
  return list.length < maxSlots;
}

function getRecruitTargetList(state, castle, targetType) {
  if (targetType === 'hero') {
    const visitor = getVisitingHero(state, castle);
    return visitor ? visitor.army : null;
  }
  return castle.garrison;
}

export function getMaxRecruitable(state, castle, tier, targetType = 'garrison') {
  if (!castle.buildings.includes(`dwelling${tier}`)) return 0;
  const avail = castle.pools[tier] || 0;
  if (avail <= 0) return 0;
  const unit = getRecruitableUnit(castle, tier);
  if (!unit) return 0;
  const list = getRecruitTargetList(state, castle, targetType);
  if (!list) return 0;
  const isUp = Boolean(unit.upgraded);
  const matchId = isUp ? unit.baseId : unit.id;
  if (!canAcceptUnitStack(list, matchId, isUp)) return 0;

  const player = state.players[castle.owner];
  let maxByRes = avail;
  for (const [k, v] of Object.entries(unit.cost || {})) {
    if (v > 0) {
      maxByRes = Math.min(maxByRes, Math.floor((player.resources[k] || 0) / v));
    }
  }
  return Math.max(0, maxByRes);
}

export function recruitUnits(state, castle, tier, count, targetType = 'garrison') {
  const qty = Math.floor(count);
  if (qty <= 0) return { ok: false, reason: 'invalidCount' };
  if (!castle.buildings.includes(`dwelling${tier}`)) return { ok: false, reason: 'notBuilt' };
  const avail = castle.pools[tier] || 0;
  if (avail <= 0) return { ok: false, reason: 'emptyPool' };
  if (qty > avail) return { ok: false, reason: 'notEnoughPool' };

  const unit = getRecruitableUnit(castle, tier);
  if (!unit) return { ok: false, reason: 'invalidUnit' };
  const isUp = Boolean(unit.upgraded);
  const baseUnitId = isUp ? unit.baseId : unit.id;

  const list = getRecruitTargetList(state, castle, targetType);
  if (!list) return { ok: false, reason: 'noHero' };
  if (!canAcceptUnitStack(list, baseUnitId, isUp)) return { ok: false, reason: 'slotFull' };

  const totalCost = {};
  for (const [k, v] of Object.entries(unit.cost || {})) {
    if (v > 0) totalCost[k] = v * qty;
  }
  const player = state.players[castle.owner];
  if (!canAfford(player, totalCost)) return { ok: false, reason: 'cannotAfford' };

  spendResources(player, totalCost);
  castle.pools[tier] -= qty;

  const existing = list.find(s => s.unitId === baseUnitId && Boolean(s.upgraded) === isUp);
  if (existing) {
    existing.qty += qty;
  } else {
    list.push({ unitId: baseUnitId, qty, upgraded: isUp });
  }

  return { ok: true, unit, qty, targetType, totalCost };
}

export function transferStack(sourceList, sourceIdx, destList, isSourceHero = false, maxDestSlots = MAX_ARMY_SLOTS) {
  const src = sourceList[sourceIdx];
  if (!src) return { ok: false, reason: 'empty' };
  if (isSourceHero && sourceList.length <= 1) {
    return { ok: false, reason: 'lastHeroStack' };
  }

  const matchIdx = destList.findIndex(s => s.unitId === src.unitId && Boolean(s.upgraded) === Boolean(src.upgraded));
  if (matchIdx !== -1) {
    destList[matchIdx].qty += src.qty;
    sourceList.splice(sourceIdx, 1);
    return { ok: true, merged: true };
  }

  if (destList.length >= maxDestSlots) {
    return { ok: false, reason: 'destFull' };
  }

  destList.push({ ...src });
  sourceList.splice(sourceIdx, 1);
  return { ok: true, merged: false };
}

export function swapOrMergeStacks(listA, idxA, listB, idxB, isAHero = false, isBHero = false) {
  const a = listA[idxA];
  const b = listB[idxB];
  if (!a) return { ok: false, reason: 'empty' };

  if (listA === listB && idxA === idxB) return { ok: true, noop: true };

  // Target slot empty -> transfer
  if (!b) {
    if (listA === listB) return { ok: true, noop: true };
    return transferStack(listA, idxA, listB, isAHero);
  }

  // Same unit & upgrade -> merge A into B
  if (a.unitId === b.unitId && Boolean(a.upgraded) === Boolean(b.upgraded)) {
    if (listA !== listB && isAHero && listA.length <= 1) {
      return { ok: false, reason: 'lastHeroStack' };
    }
    b.qty += a.qty;
    listA.splice(idxA, 1);
    return { ok: true, merged: true };
  }

  // Otherwise swap cleanly (neither list loses a stack count)
  void isBHero;
  listA[idxA] = { ...b };
  listB[idxB] = { ...a };
  return { ok: true, swapped: true };
}

export function splitStack(list, idx, splitQty, maxSlots = MAX_ARMY_SLOTS) {
  const src = list[idx];
  if (!src) return { ok: false, reason: 'empty' };
  if (list.length >= maxSlots) return { ok: false, reason: 'slotFull' };
  const qty = Math.floor(splitQty);
  if (qty < 1 || qty >= src.qty) return { ok: false, reason: 'invalidSplit' };

  src.qty -= qty;
  list.push({ unitId: src.unitId, qty, upgraded: Boolean(src.upgraded) });
  return { ok: true, qty };
}

export function getUpgradeQuote(castle, stack) {
  if (!castle || !stack) return { ok: false, reason: 'empty' };
  if (stack.upgraded) return { ok: false, reason: 'alreadyUpgraded' };
  const fromDef = getCreatureDef(stack.unitId, false);
  if (!fromDef) return { ok: false, reason: 'invalidUnit' };
  if (fromDef.factionId !== castle.factionId) return { ok: false, reason: 'wrongFaction' };
  if (!castle.buildings.includes(`dwelling${fromDef.tier}up`)) return { ok: false, reason: 'needsUpgradeBuilding' };
  const toDef = getCreatureDef(stack.unitId, true);
  if (!toDef || !toDef.upgraded) return { ok: false, reason: 'noUpgrade' };

  const unitCost = toDef.upgradeCost || { gold: Math.max(10, Math.round((fromDef.cost?.gold || 50) * 0.5)) };
  const totalCost = {};
  for (const [k, v] of Object.entries(unitCost)) {
    if (v > 0) totalCost[k] = v * stack.qty;
  }
  return { ok: true, fromDef, toDef, unitCost, totalCost };
}

export function upgradeStackInCastle(state, castle, list, idx) {
  const stack = list[idx];
  const quote = getUpgradeQuote(castle, stack);
  if (!quote.ok) return quote;

  const player = state.players[castle.owner];
  if (!canAfford(player, quote.totalCost)) return { ok: false, reason: 'cannotAfford', totalCost: quote.totalCost };

  spendResources(player, quote.totalCost);

  // If another matching upgraded stack exists in this list, merge into it
  const existingIdx = list.findIndex((s, i) => i !== idx && s.unitId === stack.unitId && Boolean(s.upgraded));
  if (existingIdx !== -1) {
    list[existingIdx].qty += stack.qty;
    list.splice(idx, 1);
  } else {
    stack.upgraded = true;
  }

  return { ok: true, ...quote };
}

export function disbandStack(list, idx, isHero = false) {
  if (!list[idx]) return { ok: false, reason: 'empty' };
  if (isHero && list.length <= 1) return { ok: false, reason: 'lastHeroStack' };
  const [removed] = list.splice(idx, 1);
  return { ok: true, removed };
}

export function transferArtifact(fromHero, toHero, artIdx) {
  if (!fromHero || !toHero || !Array.isArray(fromHero.artifacts)) return { ok: false, reason: 'invalid' };
  const artId = fromHero.artifacts[artIdx];
  if (!artId) return { ok: false, reason: 'empty' };
  fromHero.artifacts.splice(artIdx, 1);
  toHero.artifacts.push(artId);
  return { ok: true, artifactId: artId };
}

// ============ TAVERN ============
export function refreshTavernHeroes(state, castle) {
  const usedIds = new Set(state.heroes.filter(h => h.alive).map(h => h.defId));
  const all = getAllHeroes().filter(h => !usedIds.has(h.id));
  const rng = createRng((state.seed || 1337) + (state.totalWeeks || 1) * 313 + castle.x * 17 + castle.y * 29);

  const sameFaction = rng.shuffle(all.filter(h => h.factionId === castle.factionId));
  const others = rng.shuffle(all.filter(h => h.factionId !== castle.factionId));

  const picked = [];
  if (sameFaction.length > 0) picked.push(sameFaction[0].id);
  else if (others.length > 0) picked.push(others.shift().id);

  const remaining = rng.shuffle([...sameFaction.slice(1), ...others]).filter(h => !picked.includes(h.id));
  if (remaining.length > 0) picked.push(remaining[0].id);

  castle.tavernHeroes = picked;
  return picked;
}

export function hireTavernHero(state, castle, heroDefId) {
  if (!castle.buildings.includes('tavern')) return { ok: false, reason: 'noTavern' };
  if (!Array.isArray(castle.tavernHeroes) || !castle.tavernHeroes.includes(heroDefId)) {
    return { ok: false, reason: 'notAvailable' };
  }
  const pHeroes = getPlayerHeroes(state, castle.owner);
  if (pHeroes.length >= MAX_HEROES_PER_PLAYER) return { ok: false, reason: 'maxHeroes' };
  const visitor = getVisitingHero(state, castle);
  if (visitor) return { ok: false, reason: 'entranceOccupied' };

  const player = state.players[castle.owner];
  if (!canAfford(player, HERO_HIRE_COST)) return { ok: false, reason: 'cannotAfford' };

  const def = getHeroDef(heroDefId);
  if (!def) return { ok: false, reason: 'invalidHero' };

  spendResources(player, HERO_HIRE_COST);
  const seq = state.nextHeroSeq || (state.heroes.length + 1);
  state.nextHeroSeq = seq + 1;

  const newHero = createHeroInstance(`hero_${seq}`, castle.owner, def, castle.entranceX, castle.entranceY);
  state.heroes.push(newHero);
  state.selectedHeroId = newHero.id;
  castle.tavernHeroes = castle.tavernHeroes.filter(id => id !== heroDefId);

  updateFog(state, castle.owner);
  applyCastleVisitEffects(castle, newHero);

  return { ok: true, hero: newHero };
}

// ============ MARKETPLACE ============
export function getPlayerMarketCount(state, playerId) {
  return state.map.castles.filter(c => c.owner === playerId && c.buildings.includes('marketplace')).length;
}

export function getMarketEfficiency(marketCount) {
  if (marketCount <= 0) return 0;
  return Math.min(0.55, 0.22 + (Math.min(marketCount, 6) - 1) * 0.066);
}

export function getMarketRate(marketCount, sellRes, buyRes) {
  if (marketCount <= 0 || sellRes === buyRes) return null;
  if (!RESOURCE_KEYS.includes(sellRes) || !RESOURCE_KEYS.includes(buyRes)) return null;
  const eff = getMarketEfficiency(marketCount);
  const sellVal = RESOURCES[sellRes].baseValue;
  const buyVal = RESOURCES[buyRes].baseValue;

  if (buyRes === 'gold') {
    return { sellAmount: 1, buyAmount: Math.max(25, Math.round((sellVal * eff) / 5) * 5) };
  }
  if (sellRes === 'gold') {
    return { sellAmount: Math.max(100, Math.round((buyVal / eff) / 25) * 25), buyAmount: 1 };
  }
  const sellAmount = Math.max(2, Math.ceil((buyVal / (sellVal * eff)) * 0.85));
  return { sellAmount, buyAmount: 1 };
}

export function executeMarketTrade(state, playerId, sellRes, buyRes, batches = 1) {
  const count = Math.floor(batches);
  if (count <= 0) return { ok: false, reason: 'invalidCount' };
  const markets = getPlayerMarketCount(state, playerId);
  if (markets <= 0) return { ok: false, reason: 'noMarket' };
  const rate = getMarketRate(markets, sellRes, buyRes);
  if (!rate) return { ok: false, reason: 'invalidPair' };

  const player = state.players[playerId];
  const need = rate.sellAmount * count;
  const gain = rate.buyAmount * count;
  if ((player.resources[sellRes] || 0) < need) return { ok: false, reason: 'cannotAfford' };

  player.resources[sellRes] -= need;
  player.resources[buyRes] = (player.resources[buyRes] || 0) + gain;
  return { ok: true, sellRes, buyRes, spent: need, gained: gain, rate };
}
