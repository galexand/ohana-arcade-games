// Adventure map engine: fog of war, hero movement, object interactions,
// XP / level-up rewards, and Stage 1 encounter resolution stubs.

import { RESOURCE_KEYS, MINE_INCOME } from '../data/resources.js';
import { getCreatureDef } from '../data/factions.js';
import { getSpellDef } from '../data/spells.js';
import { SKILLS, SKILL_IDS, CLASS_SKILL_WEIGHTS, CLASS_PRIMARY_WEIGHTS } from '../data/skills.js';
import {
  getHeroById,
  getHeroAt,
  getObjectAt,
  getHeroSightRadius,
  getHeroMaxMana,
  getHeroMaxMove,
  getNextLevelXp,
  getSkillLevel,
  MAX_ARMY_SLOTS,
  MAX_HERO_SKILLS,
} from './state.js';
import { createRng } from './rng.js';
import { applyCastleVisitEffects } from './castle.js';

function revealCircle(fog, w, h, cx, cy, radius, markVisible = true) {
  const r2 = radius * radius;
  const x0 = Math.max(0, Math.floor(cx - radius));
  const x1 = Math.min(w - 1, Math.ceil(cx + radius));
  const y0 = Math.max(0, Math.floor(cy - radius));
  const y1 = Math.min(h - 1, Math.ceil(cy + radius));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r2) {
        fog.explored[y][x] = 1;
        if (markVisible) fog.visible[y][x] = 1;
      }
    }
  }
}

export function updateFog(state, playerId) {
  const fog = state.fog[playerId];
  if (!fog) return;
  const { width: w, height: h } = state.map;

  // Clear live visibility; explored stays permanently revealed!
  for (let y = 0; y < h; y++) fog.visible[y].fill(0);

  for (const hero of state.heroes) {
    if (!hero.alive || hero.owner !== playerId) continue;
    revealCircle(fog, w, h, hero.x, hero.y, getHeroSightRadius(hero), true);
  }
  for (const castle of state.map.castles) {
    if (castle.owner !== playerId) continue;
    revealCircle(fog, w, h, castle.x, castle.y, 5, true);
  }
  for (const obj of state.map.objects) {
    if (obj.type === 'watchtower' && obj.owner === playerId) {
      revealCircle(fog, w, h, obj.x, obj.y, 8, true);
    }
  }
}

export function isTileVisible(state, playerId, x, y) {
  const fog = state.fog[playerId];
  if (!fog || y < 0 || x < 0 || y >= state.map.height || x >= state.map.width) return false;
  return fog.visible[y][x] === 1;
}

export function isTileExplored(state, playerId, x, y) {
  const fog = state.fog[playerId];
  if (!fog || y < 0 || x < 0 || y >= state.map.height || x >= state.map.width) return false;
  return fog.explored[y][x] === 1;
}

function removeObjectById(state, objId) {
  const idx = state.map.objects.findIndex(o => o.id === objId);
  if (idx !== -1) state.map.objects.splice(idx, 1);
}

function tryAddUnitsToHero(hero, unitId, qty) {
  const existing = hero.army.find(s => s.unitId === unitId && !s.upgraded);
  if (existing) {
    existing.qty += qty;
    return true;
  }
  if (hero.army.length < MAX_ARMY_SLOTS) {
    hero.army.push({ unitId, qty, upgraded: false });
    return true;
  }
  return false;
}

export function grantHeroXp(state, hero, xpAmount) {
  hero.xp += xpAmount;
  const leveled = [];
  const rng = createRng(state.seed + hero.xp + hero.level * 37);

  while (hero.xp >= getNextLevelXp(hero.level)) {
    hero.xp -= getNextLevelXp(hero.level);
    hero.level += 1;

    // Roll primary stat gain by class weight
    const weights = CLASS_PRIMARY_WEIGHTS[hero.heroClass] || CLASS_PRIMARY_WEIGHTS.balanced;
    const total = weights.attack + weights.defense + weights.spellPower + weights.knowledge;
    let roll = rng.next() * total;
    let gainedStat = 'attack';
    for (const [k, v] of Object.entries(weights)) {
      if (roll < v) {
        gainedStat = k;
        break;
      }
      roll -= v;
    }
    hero[gainedStat] += 1;

    // Offer 2 secondary skill choices
    const skillWeights = CLASS_SKILL_WEIGHTS[hero.heroClass] || CLASS_SKILL_WEIGHTS.balanced;
    const candidates = [];
    for (const sId of SKILL_IDS) {
      const curLvl = getSkillLevel(hero, sId);
      if (curLvl >= 3) continue;
      if (curLvl === 0 && hero.skills.length >= MAX_HERO_SKILLS) continue;
      candidates.push({ skillId: sId, nextLevel: curLvl + 1, isUpgrade: curLvl > 0, weight: skillWeights[sId] || 1 });
    }
    const choices = [];
    for (let i = 0; i < 2 && candidates.length > 0; i++) {
      const wSum = candidates.reduce((acc, c) => acc + c.weight, 0);
      let r = rng.next() * wSum;
      let pickIdx = 0;
      for (let j = 0; j < candidates.length; j++) {
        if (r < candidates[j].weight) {
          pickIdx = j;
          break;
        }
        r -= candidates[j].weight;
      }
      choices.push(candidates.splice(pickIdx, 1)[0]);
    }

    const offer = { heroId: hero.id, level: hero.level, gainedStat, choices };
    leveled.push(offer);
    if (!state.players[hero.owner].isAI && choices.length > 0) {
      state.pendingLevelUps.push(offer);
    } else if (choices.length > 0) {
      applyLevelUpChoice(hero, choices[0]);
    }
  }
  return leveled;
}

export function applyLevelUpChoice(hero, choice) {
  if (!hero || !choice) return;
  const existing = hero.skills.find(s => s.id === choice.skillId);
  if (existing) {
    existing.level = Math.min(3, choice.nextLevel);
  } else if (hero.skills.length < MAX_HERO_SKILLS) {
    hero.skills.push({ id: choice.skillId, level: 1 });
  }
}

export function resolveChestChoice(state, heroId, objectId, choice) {
  const hero = getHeroById(state, heroId);
  const obj = state.map.objects.find(o => o.id === objectId && o.type === 'chest');
  if (!hero || !obj) return null;
  const player = state.players[hero.owner];
  removeObjectById(state, objectId);
  state.pendingChest = null;

  if (choice === 'xp') {
    const leveled = grantHeroXp(state, hero, obj.xp);
    return { type: 'chestResolved', choice: 'xp', xp: obj.xp, leveled };
  }
  player.resources.gold += obj.gold;
  return { type: 'chestResolved', choice: 'gold', gold: obj.gold, leveled: [] };
}

export function handleObjectInteraction(state, hero, obj, fromX, fromY) {
  const player = state.players[hero.owner];

  switch (obj.type) {
    case 'resource': {
      player.resources[obj.resource] = (player.resources[obj.resource] || 0) + obj.amount;
      removeObjectById(state, obj.id);
      return { type: 'resource', resource: obj.resource, amount: obj.amount };
    }
    case 'mine': {
      obj.owner = hero.owner;
      return { type: 'mine', resource: obj.resource, income: MINE_INCOME[obj.resource] || 1 };
    }
    case 'chest': {
      const pending = { heroId: hero.id, objectId: obj.id, gold: obj.gold, xp: obj.xp };
      state.pendingChest = pending;
      return { type: 'chest', ...pending };
    }
    case 'artifact': {
      hero.artifacts.push(obj.artifactId);
      removeObjectById(state, obj.id);
      return { type: 'artifact', artifactId: obj.artifactId };
    }
    case 'watchtower': {
      obj.owner = hero.owner;
      updateFog(state, hero.owner);
      return { type: 'watchtower' };
    }
    case 'windmill': {
      if (obj.visitedWeek === state.totalWeeks) {
        return { type: 'windmillEmpty' };
      }
      obj.visitedWeek = state.totalWeeks;
      const rng = createRng(state.seed + state.totalWeeks * 13 + obj.x * 7 + obj.y);
      const nonGold = RESOURCE_KEYS.filter(k => k !== 'gold');
      const res = rng.pick(nonGold);
      const amount = rng.int(3, 5);
      player.resources[res] += amount;
      return { type: 'windmill', resource: res, amount };
    }
    case 'shrine': {
      if (!Array.isArray(obj.visitedHeroIds)) obj.visitedHeroIds = [];
      if (obj.visitedHeroIds.includes(hero.id)) {
        return { type: 'shrineVisited', stat: obj.stat };
      }
      obj.visitedHeroIds.push(hero.id);
      hero[obj.stat] = (hero[obj.stat] || 0) + 1;
      return { type: 'shrine', stat: obj.stat, amount: 1 };
    }
    case 'fountain': {
      hero.mana = getHeroMaxMana(hero);
      hero.tempMorale = Math.max(hero.tempMorale || 0, 2);
      return { type: 'fountain' };
    }
    case 'stables': {
      const already = hero.stablesWeek === state.totalWeeks;
      hero.stablesWeek = state.totalWeeks;
      if (!already) hero.movePoints += 400;
      return { type: 'stables', bonusMove: already ? 0 : 400, maxMove: getHeroMaxMove(hero, state.totalWeeks) };
    }
    case 'spellShrine': {
      const spell = getSpellDef(obj.spellId);
      if (!spell) return { type: 'none' };
      if (hero.spells.includes(spell.id)) {
        return { type: 'spellKnown', spellId: spell.id };
      }
      const wisLvl = getSkillLevel(hero, 'wisdom');
      const maxLvl = wisLvl > 0 ? SKILLS.wisdom.values[wisLvl - 1] : 2;
      if (spell.level > maxLvl) {
        return { type: 'spellWisdom', spellId: spell.id };
      }
      hero.spells.push(spell.id);
      return { type: 'spellLearned', spellId: spell.id };
    }
    case 'dwelling': {
      const qty = obj.available || 0;
      const def = getCreatureDef(obj.unitId);
      if (qty <= 0) {
        return { type: 'dwellingEmpty', unitId: obj.unitId };
      }
      const added = tryAddUnitsToHero(hero, obj.unitId, qty);
      if (!added) {
        return { type: 'dwellingFull', unitId: obj.unitId, qty };
      }
      obj.available = 0;
      obj.owner = hero.owner;
      return { type: 'dwellingJoined', unitId: obj.unitId, qty, name: def ? def.id : obj.unitId };
    }
    case 'obelisk': {
      if (!Array.isArray(obj.visitedPlayers)) obj.visitedPlayers = [];
      if (obj.visitedPlayers.includes(hero.owner)) {
        return { type: 'obeliskDone', cur: player.obelisksVisited, total: state.map.totalObelisks };
      }
      obj.visitedPlayers.push(hero.owner);
      player.obelisksVisited += 1;
      return { type: 'obelisk', cur: player.obelisksVisited, total: state.map.totalObelisks };
    }
    case 'pod': {
      removeObjectById(state, obj.id);
      player.podsCollected = (player.podsCollected || 0) + 1;
      if (state.campaign) {
        state.campaign.podsCollected = (state.campaign.podsCollected || 0) + 1;
      }
      return {
        type: 'pod',
        cur: state.campaign ? state.campaign.podsCollected : player.podsCollected,
        total: state.campaign ? state.campaign.targetPods : 5,
      };
    }
    case 'portal': {
      const target = state.map.objects.find(o => o.id === obj.targetId);
      if (target) {
        hero.x = target.x;
        hero.y = target.y;
        updateFog(state, hero.owner);
        return { type: 'portal', toX: target.x, toY: target.y };
      }
      return { type: 'none' };
    }
    case 'castle': {
      const castle = state.map.castles.find(c => c.id === obj.id);
      if (castle && castle.owner === hero.owner) {
        // Place hero cleanly at castle entrance if empty, else return to previous tile
        const blocker = getHeroAt(state, castle.entranceX, castle.entranceY);
        if (!blocker || blocker.id === hero.id) {
          hero.x = castle.entranceX;
          hero.y = castle.entranceY;
        } else {
          hero.x = fromX;
          hero.y = fromY;
        }
        const visit = applyCastleVisitEffects(castle, hero);
        return {
          type: 'castleOpen',
          castleId: castle.id,
          learnedSpells: visit.learnedSpells,
          manaRefilled: visit.manaRefilled,
        };
      }
      hero.x = fromX;
      hero.y = fromY;
      return { type: 'encounter', targetType: 'castle', castleId: obj.id, objectId: obj.id };
    }
    case 'monster': {
      hero.x = fromX;
      hero.y = fromY;
      return { type: 'encounter', targetType: 'monster', objectId: obj.id, unitId: obj.unitId, qty: obj.qty };
    }
    default:
      return { type: 'none' };
  }
}

export function digForArtifact(state, heroId) {
  const hero = getHeroById(state, heroId);
  if (!hero) return { ok: false, reason: 'invalidHero' };
  const maxMove = getHeroMaxMove(hero, state.totalWeeks);
  if (hero.movePoints < maxMove) {
    return { ok: false, reason: 'needFullMove' };
  }
  hero.movePoints = 0;

  const target = state.map.buriedArtifactTile || { x: Math.floor(state.map.width / 2), y: Math.floor(state.map.height / 2) };
  const dx = target.x - hero.x;
  const dy = target.y - hero.y;

  if (!state.ultimateArtifactFound && Math.abs(dx) <= 1 && Math.abs(dy) <= 1) {
    state.ultimateArtifactFound = true;
    hero.artifacts.push('alohaCrown');
    return { ok: true, found: true, artifactId: 'alohaCrown' };
  }

  let dir = '';
  if (dy < 0) dir += 'N';
  else if (dy > 0) dir += 'S';
  if (dx > 0) dir += 'E';
  else if (dx < 0) dir += 'W';
  return { ok: true, found: false, dir: dir || 'HERE' };
}

export function computeArmyPower(army) {
  let power = 0;
  for (const s of army) {
    const def = getCreatureDef(s.unitId, s.upgraded);
    if (!def) continue;
    power += s.qty * (def.hp + (def.minDmg + def.maxDmg) * 2 + def.atk + def.def);
  }
  return power;
}

export function resolveEncounterPreview(state, heroId, interaction) {
  const hero = getHeroById(state, heroId);
  if (!hero) return { won: false };
  const heroPow = computeArmyPower(hero.army) * (1 + hero.attack * 0.08 + hero.defense * 0.05);

  if (interaction.targetType === 'monster') {
    const obj = state.map.objects.find(o => o.id === interaction.objectId);
    if (!obj) return { won: false };
    const def = getCreatureDef(obj.unitId);
    const enemyPow = obj.qty * (def ? (def.hp + (def.minDmg + def.maxDmg) * 2 + def.atk + def.def) : 20);
    if (heroPow >= enemyPow * 0.9) {
      const xp = Math.max(250, Math.round(enemyPow * 1.5));
      hero.x = obj.x;
      hero.y = obj.y;
      removeObjectById(state, obj.id);
      updateFog(state, hero.owner);
      const leveled = grantHeroXp(state, hero, xp);
      return { won: true, xp, leveled };
    }
    return { won: false };
  }

  return { won: false };
}

export function executeHeroPath(state, heroId, maxStepsThisTurn = true) {
  const hero = getHeroById(state, heroId);
  if (!hero || !hero.pendingPath || hero.pendingPath.length === 0) {
    return { movedSteps: [], stoppedReason: 'noPath', interaction: null };
  }

  const movedSteps = [];
  let interaction = null;
  let stoppedReason = 'done';

  while (hero.pendingPath.length > 0) {
    const next = hero.pendingPath[0];
    if (maxStepsThisTurn && next.cost > hero.movePoints) {
      stoppedReason = 'outOfMoves';
      break;
    }

    const fromX = hero.x;
    const fromY = hero.y;
    const dx = next.x - fromX;
    if (dx !== 0) hero.facing = dx > 0 ? 1 : -1;

    hero.pendingPath.shift();

    // Check hero collision (friendly = Hero Trade, enemy = Encounter)
    const otherHero = getHeroAt(state, next.x, next.y);
    if (otherHero && otherHero.id !== hero.id) {
      if (otherHero.owner === hero.owner) {
        interaction = { type: 'heroTrade', heroAId: hero.id, heroBId: otherHero.id };
        stoppedReason = 'heroTrade';
        hero.pendingPath = null;
        break;
      }
      interaction = { type: 'encounter', targetType: 'enemyHero', targetHeroId: otherHero.id };
      stoppedReason = 'encounter';
      hero.pendingPath = null;
      break;
    }

    hero.x = next.x;
    hero.y = next.y;
    hero.movePoints = Math.max(0, hero.movePoints - next.cost);
    movedSteps.push({ fromX, fromY, toX: next.x, toY: next.y });

    updateFog(state, hero.owner);

    const obj = getObjectAt(state, next.x, next.y);
    if (obj) {
      interaction = handleObjectInteraction(state, hero, obj, fromX, fromY);
      if (interaction.type === 'encounter' || interaction.type === 'castleOpen' || interaction.type === 'chest') {
        stoppedReason = interaction.type;
        hero.pendingPath = null;
        break;
      }
      if (interaction.type === 'portal') {
        stoppedReason = 'portal';
        hero.pendingPath = null;
        break;
      }
    }
  }

  if (hero.pendingPath && hero.pendingPath.length === 0) {
    hero.pendingPath = null;
  }

  return { movedSteps, stoppedReason, interaction };
}
