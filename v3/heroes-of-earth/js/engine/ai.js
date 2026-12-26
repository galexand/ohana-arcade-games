// Non-cheating utility-scored Adventure AI (castle building, recruiting,
// hero hiring, path scoring, silent chest & AI-vs-AI combat auto-resolution).

import { getCreatureDef } from '../data/factions.js';
import { getPlayerCastles, getPlayerHeroes, getVisitingHero, getHeroAt } from './state.js';
import {
  buildBuilding,
  getMaxRecruitable,
  recruitUnits,
  transferStack,
  upgradeStackInCastle,
  hireTavernHero,
} from './castle.js';
import { findPath } from './pathfinding.js';
import {
  updateFog,
  isTileExplored,
  isTileVisible,
  executeHeroPath,
  resolveChestChoice,
  computeArmyPower,
} from './adventure.js';
import {
  createCombatState,
  stepCombatAi,
  applyCombatOutcomeToGame,
} from './combat.js';

const BUILD_PRIORITY = [
  'tavern',
  'dwelling2',
  'cityHall',
  'dwelling3',
  'citadel',
  'mageGuild1',
  'dwelling4',
  'well',
  'castle',
  'dwelling5',
  'capitol',
  'dwelling6',
  'marketplace',
  'mageGuild2',
  'dwelling1up',
  'dwelling2up',
  'dwelling3up',
  'dwelling4up',
  'dwelling5up',
  'dwelling6up',
];

function scoreObject(state, player, hero, obj, heroPower) {
  if (obj.type === 'resource') return 140;
  if (obj.type === 'chest') return 260;
  if (obj.type === 'artifact') return 360;
  if (obj.type === 'pod') return 900;
  if (obj.type === 'mine' && obj.owner !== player.id) return obj.resource === 'gold' ? 420 : 320;
  if (obj.type === 'watchtower' && obj.owner !== player.id) return 220;
  if (obj.type === 'windmill' && obj.visitedWeek !== state.totalWeeks) return 180;
  if (obj.type === 'shrine' && !(obj.visitedHeroIds || []).includes(hero.id)) return 260;
  if (obj.type === 'fountain') return hero.mana < 10 ? 180 : 0;
  if (obj.type === 'stables' && hero.stablesWeek !== state.totalWeeks) return 160;
  if (obj.type === 'dwelling' && (obj.available || 0) > 0 && hero.army.length < 5) return 230;
  if (obj.type === 'obelisk' && !(obj.visitedPlayers || []).includes(player.id)) return 280;
  if (obj.type === 'monster') {
    const def = getCreatureDef(obj.unitId);
    const monPow = obj.qty * (def ? (def.hp + (def.minDmg + def.maxDmg) * 2 + def.atk + def.def) : 20);
    if (heroPower >= monPow * 1.1) return 210;
    return 0;
  }
  if (obj.type === 'castle' && obj.owner !== player.id) {
    const c = state.map.castles.find(x => x.id === obj.id);
    const garPow = c ? computeArmyPower(c.garrison || []) : 0;
    if (heroPower >= garPow * 1.08) return 520;
    return 0;
  }
  return 0;
}

export function runAiPlayerTurn(state, playerId, { allowHumanInterrupt = true } = {}) {
  const player = state.players[playerId];
  if (!player || !player.alive) return { actions: [], humanDefendEncounter: null };

  const actions = [];
  updateFog(state, playerId);

  // 1. Castle management phase
  const myCastles = getPlayerCastles(state, playerId);
  for (const castle of myCastles) {
    if (!castle.builtToday) {
      for (const bId of BUILD_PRIORITY) {
        if (bId === 'tavern' && getPlayerHeroes(state, playerId).length >= 2) continue;
        const res = buildBuilding(state, castle, bId);
        if (res.ok) {
          actions.push({ type: 'build', castleId: castle.id, buildingId: bId });
          break;
        }
      }
    }

    const visitor = getVisitingHero(state, castle);
    const targetType = visitor ? 'hero' : 'garrison';
    for (let tier = 6; tier >= 1; tier--) {
      const maxRec = getMaxRecruitable(state, castle, tier, targetType);
      if (maxRec > 0) {
        const rec = recruitUnits(state, castle, tier, maxRec, targetType);
        if (rec.ok) actions.push({ type: 'recruit', castleId: castle.id, tier, qty: maxRec });
      }
    }

    // Upgrade existing troops when upgraded dwellings are available
    if (visitor) {
      for (let i = 0; i < visitor.army.length; i++) {
        const up = upgradeStackInCastle(state, castle, visitor.army, i);
        if (up.ok) actions.push({ type: 'upgrade', castleId: castle.id, unitId: visitor.army[i].unitId });
      }
    }
    for (let i = 0; i < castle.garrison.length; i++) {
      const up = upgradeStackInCastle(state, castle, castle.garrison, i);
      if (up.ok) actions.push({ type: 'upgrade', castleId: castle.id, unitId: castle.garrison[i].unitId });
    }

    // Consolidate garrison troops into visiting hero
    if (visitor && castle.garrison.length > 0) {
      for (let i = castle.garrison.length - 1; i >= 0; i--) {
        transferStack(castle.garrison, i, visitor.army, false);
      }
    }

    // Hire extra hero if needed
    const pHeroes = getPlayerHeroes(state, playerId);
    const wantHero = pHeroes.length === 0 || (pHeroes.length < 2 && state.totalWeeks >= 2 && player.resources.gold >= 3500);
    if (wantHero && !visitor && castle.buildings.includes('tavern') && (castle.tavernHeroes || []).length > 0) {
      const hired = hireTavernHero(state, castle, castle.tavernHeroes[0]);
      if (hired.ok) actions.push({ type: 'hire', heroId: hired.hero.id });
    }
  }

  // 2. Hero exploration & combat phase
  const heroes = getPlayerHeroes(state, playerId);
  for (const hero of heroes) {
    if (!hero.alive) continue;
    const aggMult = state.difficulty === 'hard' ? 0.96 : (state.difficulty === 'easy' ? 1.25 : 1.08);
    let budget = 6;
    while (budget-- > 0 && hero.alive && hero.movePoints >= 100) {
      const heroPower = computeArmyPower(hero.army) * (1 + hero.attack * 0.08 + hero.defense * 0.05);
      const candidates = [];

      // Honest fog-aware object scoring (no map-hacking through Fog of War!)
      for (const obj of state.map.objects) {
        if (!isTileExplored(state, playerId, obj.x, obj.y)) continue;
        const val = scoreObject(state, player, hero, obj, heroPower);
        if (val <= 0) continue;
        const dist = Math.hypot(obj.x - hero.x, obj.y - hero.y);
        candidates.push({ x: obj.x, y: obj.y, val, dist });
      }

      // Roaming enemy heroes must be currently visible
      for (const other of state.heroes) {
        if (!other.alive || other.owner === playerId) continue;
        if (!isTileVisible(state, playerId, other.x, other.y)) continue;
        const otherPow = computeArmyPower(other.army) * (1 + other.attack * 0.08 + other.defense * 0.05);
        if (heroPower >= otherPow * aggMult) {
          candidates.push({
            x: other.x, y: other.y,
            val: 440,
            dist: Math.hypot(other.x - hero.x, other.y - hero.y),
          });
        }
      }

      // Add frontier fog-exploration tiles so AI scouts honestly
      if (candidates.length < 3) {
        const w = state.map.width;
        const h = state.map.height;
        const step = 2;
        for (let ty = 1; ty < h - 1; ty += step) {
          for (let tx = 1; tx < w - 1; tx += step) {
            if (!isTileExplored(state, playerId, tx, ty)) continue;
            const hasFogNeighbor =
              !isTileExplored(state, playerId, tx + 1, ty) ||
              !isTileExplored(state, playerId, tx - 1, ty) ||
              !isTileExplored(state, playerId, tx, ty + 1) ||
              !isTileExplored(state, playerId, tx, ty - 1);
            if (!hasFogNeighbor) continue;
            candidates.push({
              x: tx, y: ty,
              val: 95,
              dist: Math.hypot(tx - hero.x, ty - hero.y),
            });
          }
        }
      }

      if (candidates.length === 0) break;
      candidates.sort((a, b) => a.dist - b.dist);

      // Evaluate A* path for the 8 closest candidates
      let bestPlan = null;
      for (const cand of candidates.slice(0, 8)) {
        const path = findPath(state, hero, cand.x, cand.y);
        if (!path.reachable || path.steps.length === 0) continue;
        const score = cand.val / (path.steps.length + 1);
        if (!bestPlan || score > bestPlan.score) {
          bestPlan = { path: path.steps, score };
        }
      }
      if (!bestPlan) break;

      hero.pendingPath = bestPlan.path;
      const exec = executeHeroPath(state, hero.id, true);
      if (exec.movedSteps.length === 0) break;
      actions.push({ type: 'move', heroId: hero.id, steps: exec.movedSteps.length });

      const inter = exec.interaction;
      if (!inter) continue;

      if (inter.type === 'chest') {
        const choice = player.resources.gold < 2500 ? 'gold' : 'xp';
        resolveChestChoice(state, hero.id, inter.objectId, choice);
      } else if (inter.type === 'encounter') {
        let defenderHero = null;
        let defenderCastle = null;
        let defenderArmy = null;
        let defOwner = -1;

        if (inter.targetType === 'monster') {
          defenderArmy = [{ unitId: inter.unitId, qty: inter.qty, upgraded: false }];
        } else if (inter.targetType === 'enemyHero') {
          defenderHero = state.heroes.find(h => h.id === inter.targetHeroId && h.alive) || null;
          defOwner = defenderHero ? defenderHero.owner : -1;
        } else if (inter.targetType === 'castle') {
          defenderCastle = state.map.castles.find(c => c.id === inter.castleId) || null;
          if (defenderCastle) {
            defOwner = defenderCastle.owner;
            const gateHero = getHeroAt(state, defenderCastle.entranceX, defenderCastle.entranceY);
            if (gateHero && gateHero.owner === defOwner) defenderHero = gateHero;
          }
        }

        // Let human fight defensively on the hex grid!
        if (allowHumanInterrupt && defOwner >= 0 && state.players[defOwner] && !state.players[defOwner].isAI) {
          return {
            actions,
            humanDefendEncounter: {
              attackerHero: hero,
              defenderHero,
              defenderCastle,
              defenderArmy,
              context: inter,
            },
          };
        }

        const cmb = createCombatState({
          gameState: state,
          attackerHero: hero,
          defenderHero,
          defenderCastle,
          defenderArmy,
          terrainId: state.map.tiles[hero.y]?.[hero.x] || 'grass',
          seed: (state.seed || 1337) + state.totalDays * 31 + hero.x * 7 + hero.y,
        });
        let simSteps = 0;
        while (cmb.status === 'active' && simSteps < 400) {
          stepCombatAi(cmb);
          simSteps++;
        }
        applyCombatOutcomeToGame(state, cmb, inter);
        actions.push({ type: 'combat', status: cmb.status });
      }
    }
  }

  updateFog(state, playerId);
  return { actions, humanDefendEncounter: null };
}
