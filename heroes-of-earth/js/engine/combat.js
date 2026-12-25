// Full 11x9 tactical hex combat engine: initiative queue, melee/ranged/flying,
// creature traits, 19 combat spells, morale/luck, castle sieges, flee/surrender & tactical AI.

import { getCreatureDef } from '../data/factions.js';
import { getSpellDef } from '../data/spells.js';
import { SKILLS } from '../data/skills.js';
import { createRng } from './rng.js';
import {
  HEX_COLS,
  HEX_ROWS,
  hexKey,
  hexDistance,
  getHexNeighbors,
  getHexArea,
  getHexBehind,
  getHexReachable,
} from './hex.js';
import {
  getHeroEffectiveStats,
  getHeroMorale,
  getHeroLuck,
  getSkillLevel,
} from './state.js';
import { getCastleFortLevel } from './castle.js';
import { grantHeroXp, updateFog } from './adventure.js';

const SPAWN_ROWS = [1, 3, 4, 6, 7];

function hasTrait(stack, trait) {
  return Array.isArray(stack.def.traits) && stack.def.traits.includes(trait);
}

function buildSiegeData(castle) {
  const fortLevel = getCastleFortLevel(castle);
  if (fortLevel <= 0) return null;

  const segments = [
    { id: 't0', col: 7, row: 0, type: 'tower', hp: 9999, maxHp: 9999, indestructible: true },
    { id: 'w1', col: 7, row: 1, type: 'wall',  hp: 160 + fortLevel * 75, maxHp: 160 + fortLevel * 75, indestructible: false },
    { id: 'w2', col: 7, row: 2, type: 'wall',  hp: 160 + fortLevel * 75, maxHp: 160 + fortLevel * 75, indestructible: false },
    { id: 't3', col: 7, row: 3, type: 'tower', hp: 9999, maxHp: 9999, indestructible: true },
    { id: 'g4', col: 7, row: 4, type: 'gate',  hp: 200 + fortLevel * 100, maxHp: 200 + fortLevel * 100, indestructible: false },
    { id: 't5', col: 7, row: 5, type: 'tower', hp: 9999, maxHp: 9999, indestructible: true },
    { id: 'w6', col: 7, row: 6, type: 'wall',  hp: 160 + fortLevel * 75, maxHp: 160 + fortLevel * 75, indestructible: false },
    { id: 'w7', col: 7, row: 7, type: 'wall',  hp: 160 + fortLevel * 75, maxHp: 160 + fortLevel * 75, indestructible: false },
    { id: 't8', col: 7, row: 8, type: 'tower', hp: 9999, maxHp: 9999, indestructible: true },
  ];

  const turrets = [];
  if (fortLevel >= 2) turrets.push({ id: 'keepTurret', col: 9, row: 4, minDmg: 18, maxDmg: 28 });
  if (fortLevel >= 3) {
    turrets.push({ id: 'northTurret', col: 7, row: 0, minDmg: 12, maxDmg: 18 });
    turrets.push({ id: 'southTurret', col: 7, row: 8, minDmg: 12, maxDmg: 18 });
  }

  return {
    fortLevel,
    segments,
    moatCol: fortLevel >= 2 ? 6 : -1,
    turrets,
    hasCatapult: true,
    catapultCol: 0,
    catapultRow: 4,
    defenderMoraleBonus: castle.buildings.includes('tavern') ? 2 : 0,
  };
}

function makeStack(id, side, raw, col, row, slotIndex) {
  const def = getCreatureDef(raw.unitId, Boolean(raw.upgraded));
  return {
    id,
    side,
    slotIndex,
    unitId: raw.unitId,
    upgraded: Boolean(raw.upgraded),
    def,
    qty: raw.qty,
    startQty: raw.qty,
    hpTop: def.hp,
    col,
    row,
    ammo: def.ranged ? (def.ammo || 0) : 0,
    acted: false,
    waited: false,
    retaliated: false,
    defending: false,
    moraleBonusUsed: false,
    buffs: {
      bless: 0,
      curse: 0,
      haste: 0,
      slow: 0,
      shield: 0,
      steelSkin: 0,
      precision: 0,
      blind: 0,
      weaken: 0,
    },
  };
}

export function createCombatState({
  gameState = null,
  attackerHero,
  defenderHero = null,
  defenderCastle = null,
  defenderArmy = null,
  terrainId = 'grass',
  seed = 1337,
}) {
  const rng = createRng(seed);
  const siege = defenderCastle ? buildSiegeData(defenderCastle) : null;

  const stacks = [];
  let seq = 1;

  // Attacker stacks on col 0
  const atkList = attackerHero ? attackerHero.army : [];
  atkList.forEach((raw, idx) => {
    if (!raw || raw.qty <= 0) return;
    const row = SPAWN_ROWS[idx % SPAWN_ROWS.length];
    stacks.push(makeStack(`stk_${seq++}`, 'attacker', raw, 0, row, idx));
  });

  // Defender stacks on col 10 (or combined garrison + visiting hero for siege)
  let defList = [];
  if (defenderHero) {
    defList = defenderHero.army.slice(0, 5);
  } else if (defenderCastle) {
    defList = (defenderCastle.garrison || []).slice(0, 5);
    if (defList.length === 0) {
      // Minimal militia if castle completely unguarded
      defList = [];
    }
  } else if (Array.isArray(defenderArmy)) {
    defList = defenderArmy.slice(0, 5);
  }

  defList.forEach((raw, idx) => {
    if (!raw || raw.qty <= 0) return;
    const row = SPAWN_ROWS[idx % SPAWN_ROWS.length];
    stacks.push(makeStack(`stk_${seq++}`, 'defender', raw, 10, row, idx));
  });

  // Open-field obstacles (cols 2..8)
  const obstacles = [];
  if (!siege) {
    const count = rng.int(4, 6);
    const used = new Set();
    for (let i = 0; i < count * 5 && obstacles.length < count; i++) {
      const col = rng.int(2, 8);
      const row = rng.int(1, 7);
      const k = hexKey(col, row);
      if (used.has(k)) continue;
      used.add(k);
      obstacles.push({ col, row, kind: terrainId === 'volcanic' ? 'boulder' : (terrainId === 'sand' ? 'palm' : 'rock') });
    }
  }

  const defOwner = defenderHero ? defenderHero.owner : (defenderCastle ? defenderCastle.owner : -1);

  const combat = {
    seed,
    rngState: seed >>> 0,
    terrainId,
    round: 1,
    status: 'active',
    attackerHero,
    defenderHero,
    defenderCastle,
    siege,
    obstacles,
    stacks,
    turnQueue: [],
    attackerCastThisRound: false,
    defenderCastThisRound: false,
    autoBattle: false,
    attackerIsAI: gameState && attackerHero ? Boolean(gameState.players[attackerHero.owner]?.isAI) : false,
    defenderIsAI: defOwner < 0 || Boolean(gameState?.players[defOwner]?.isAI),
    events: [],
    log: [],
    xpEarned: 0,
  };

  checkCombatEnd(combat);
  if (combat.status === 'active') {
    rebuildTurnQueue(combat);
  }
  return combat;
}

function nextRand(combat) {
  combat.rngState = (combat.rngState + 0x6d2b79f5) >>> 0;
  let t = Math.imul(combat.rngState ^ (combat.rngState >>> 15), 1 | combat.rngState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function randInt(combat, min, max) {
  return Math.floor(nextRand(combat) * (max - min + 1)) + min;
}

export function getHeroForSide(combat, side) {
  return side === 'attacker' ? combat.attackerHero : combat.defenderHero;
}

export function getStackById(combat, id) {
  return combat.stacks.find(s => s.id === id) || null;
}

export function getLivingStacks(combat, side = null) {
  return combat.stacks.filter(s => s.qty > 0 && (!side || s.side === side));
}

export function getStackAtHex(combat, col, row) {
  return combat.stacks.find(s => s.qty > 0 && s.col === col && s.row === row) || null;
}

export function getIntactSiegeSegmentAt(combat, col, row) {
  if (!combat.siege) return null;
  return combat.siege.segments.find(seg => seg.col === col && seg.row === row && seg.hp > 0) || null;
}

export function isHexObstacle(combat, col, row) {
  return combat.obstacles.some(o => o.col === col && o.row === row);
}

export function getEffectiveSpeed(stack) {
  let spd = stack.def.speed;
  if (stack.buffs.haste > 0) spd += 2;
  if (stack.buffs.slow > 0) spd -= 2;
  return Math.max(1, spd);
}

export function getEffectiveAttack(combat, stack) {
  const hero = getHeroForSide(combat, stack.side);
  const heroAtk = hero ? getHeroEffectiveStats(hero).attack : 0;
  let atk = stack.def.atk + heroAtk;
  if (stack.def.ranged && stack.buffs.precision > 0) atk += 3;
  if (stack.buffs.weaken > 0) atk = Math.max(0, atk - 2);
  return atk;
}

export function getEffectiveDefense(combat, stack) {
  const hero = getHeroForSide(combat, stack.side);
  const heroDef = hero ? getHeroEffectiveStats(hero).defense : 0;
  let def = stack.def.def + heroDef;
  if (stack.buffs.steelSkin > 0) def += 5;
  if (stack.defending) def = Math.round(def * 1.2);
  return def;
}

export function rebuildTurnQueue(combat) {
  const eligible = combat.stacks.filter(s => s.qty > 0 && !s.acted && s.buffs.blind <= 0);
  const normal = eligible.filter(s => !s.waited).sort((a, b) => {
    const diff = getEffectiveSpeed(b) - getEffectiveSpeed(a);
    if (diff !== 0) return diff;
    if (a.side !== b.side) return a.side === 'attacker' ? -1 : 1;
    return a.slotIndex - b.slotIndex;
  });
  const waited = eligible.filter(s => s.waited).sort((a, b) => {
    const diff = getEffectiveSpeed(a) - getEffectiveSpeed(b);
    if (diff !== 0) return diff;
    return a.slotIndex - b.slotIndex;
  });
  combat.turnQueue = [...normal, ...waited].map(s => s.id);
}

export function getActiveStack(combat) {
  if (combat.status !== 'active') return null;
  if (combat.turnQueue.length === 0) rebuildTurnQueue(combat);
  while (combat.turnQueue.length > 0) {
    const st = getStackById(combat, combat.turnQueue[0]);
    if (st && st.qty > 0 && !st.acted && st.buffs.blind <= 0) return st;
    combat.turnQueue.shift();
  }
  return null;
}

export function isHexPassableForStack(combat, stack, col, row) {
  if (isHexObstacle(combat, col, row)) return false;
  const seg = getIntactSiegeSegmentAt(combat, col, row);
  if (seg) {
    // Only indestructible walls/towers & unbroken walls block passage; defenders can also walk through unbroken gate
    if (seg.type === 'gate' && stack.side === 'defender') return true;
    return false;
  }
  return true;
}

export function isHexLandingBlocked(combat, stack, col, row) {
  if (isHexObstacle(combat, col, row)) return true;
  if (getIntactSiegeSegmentAt(combat, col, row)) return true;
  const occ = getStackAtHex(combat, col, row);
  if (occ && occ.id !== stack.id) return true;
  return false;
}

export function getStackReachable(combat, stack) {
  const speed = getEffectiveSpeed(stack);
  return getHexReachable(
    { col: stack.col, row: stack.row },
    speed,
    (c, r) => isHexPassableForStack(combat, stack, c, r),
    (c, r) => isHexLandingBlocked(combat, stack, c, r),
    Boolean(stack.def.flying)
  );
}

export function isAdjacentToEnemy(combat, stack) {
  return getHexNeighbors(stack.col, stack.row).some(nb => {
    const st = getStackAtHex(combat, nb.col, nb.row);
    return st && st.side !== stack.side;
  });
}

export function canStackShoot(combat, stack) {
  if (!stack || !stack.def.ranged || stack.ammo <= 0) return false;
  if (isAdjacentToEnemy(combat, stack)) return false;
  return true;
}

export function getMeleeTargetsFromHex(combat, stack, col, row) {
  const out = [];
  for (const nb of getHexNeighbors(col, row)) {
    const st = getStackAtHex(combat, nb.col, nb.row);
    if (st && st.side !== stack.side) out.push(st);
  }
  return out;
}

export function findAttackApproachHex(combat, stack, target) {
  const nbs = getHexNeighbors(target.col, target.row);
  // Already adjacent?
  if (nbs.some(n => n.col === stack.col && n.row === stack.row)) {
    return { col: stack.col, row: stack.row, dist: 0 };
  }
  const reach = getStackReachable(combat, stack);
  let best = null;
  for (const nb of nbs) {
    const entry = reach.get(hexKey(nb.col, nb.row));
    if (entry && (!best || entry.dist < best.dist)) best = entry;
  }
  return best;
}

function pushEvent(combat, ev) {
  combat.events.push({ ...ev, time: 0 });
  if (combat.events.length > 40) combat.events.shift();
}

function pushLog(combat, key, params = {}) {
  combat.log.unshift({ key, params, round: combat.round });
  if (combat.log.length > 30) combat.log.pop();
}

export function computeDamage(combat, attacker, defender, opts = {}) {
  const isRanged = Boolean(opts.isRanged);
  const isMeleePenalty = Boolean(!isRanged && attacker.def.ranged && !hasTrait(attacker, 'noMeleePenalty'));
  const fixedRoll = opts.fixedRoll ?? null;

  let base = attacker.def.minDmg;
  if (attacker.buffs.bless > 0) base = attacker.def.maxDmg;
  else if (attacker.buffs.curse > 0) base = attacker.def.minDmg;
  else if (fixedRoll !== null) base = attacker.def.minDmg + (attacker.def.maxDmg - attacker.def.minDmg) * fixedRoll;
  else base = attacker.def.minDmg + nextRand(combat) * (attacker.def.maxDmg - attacker.def.minDmg);

  let dmg = base * attacker.qty;

  // Attack / Defense differential (HOMM2-style curve)
  let atk = getEffectiveAttack(combat, attacker);
  let def = getEffectiveDefense(combat, defender);
  if (hasTrait(attacker, 'armorPierce')) def = Math.floor(def * 0.5);
  else if (hasTrait(attacker, 'armorCrush')) def = Math.max(0, def - 4);

  const diff = atk - def;
  let mod = 1.0;
  if (diff >= 0) mod = Math.min(4.0, 1 + diff * 0.05);
  else mod = Math.max(0.3, 1 + diff * 0.025);
  dmg *= mod;

  // Archery bonus
  const atkHero = getHeroForSide(combat, attacker.side);
  if (isRanged && atkHero) {
    const archLvl = getSkillLevel(atkHero, 'archery');
    if (archLvl > 0) dmg *= (1 + SKILLS.archery.values[archLvl - 1]);
  }

  // Ranged distance penalty (>5 hexes unless noRangePenalty)
  if (isRanged && !hasTrait(attacker, 'noRangePenalty') && hexDistance(attacker, defender) > 5) {
    dmg *= 0.5;
  }
  if (isMeleePenalty) dmg *= 0.5;
  if (defender.buffs.shield > 0) dmg *= 0.75;
  if (hasTrait(attacker, 'charge') && (opts.moveDist || 0) > 0) {
    dmg *= (1 + Math.min(0.4, (opts.moveDist || 0) * 0.08));
  }

  // Luck check (unless deterministic test skips luck)
  let luckTag = null;
  if (!opts.skipLuck && atkHero) {
    const luck = getHeroLuck(atkHero);
    if (luck > 0 && nextRand(combat) < Math.min(0.3, luck * 0.08)) {
      dmg *= 2.0;
      luckTag = 'goodLuck';
    } else if (luck < 0 && nextRand(combat) < Math.min(0.25, Math.abs(luck) * 0.08)) {
      dmg *= 0.5;
      luckTag = 'badLuck';
    }
  }

  return { damage: Math.max(1, Math.round(dmg)), luckTag };
}

export function applyDamageToStack(stack, rawDamage) {
  if (stack.qty <= 0 || rawDamage <= 0) return { damage: 0, killed: 0, died: false };
  const totalHp = (stack.qty - 1) * stack.def.hp + stack.hpTop;
  const remaining = Math.max(0, totalHp - rawDamage);
  const oldQty = stack.qty;

  if (remaining <= 0) {
    stack.qty = 0;
    stack.hpTop = 0;
  } else {
    stack.qty = Math.ceil(remaining / stack.def.hp);
    const mod = remaining % stack.def.hp;
    stack.hpTop = mod === 0 ? stack.def.hp : mod;
  }

  // Any damage wakes a blinded stack
  if (stack.buffs.blind > 0) stack.buffs.blind = 0;

  return {
    damage: rawDamage,
    killed: oldQty - stack.qty,
    died: stack.qty === 0,
  };
}

export function checkCombatEnd(combat) {
  if (combat.status !== 'active') return combat.status;
  const atkAlive = getLivingStacks(combat, 'attacker').length;
  const defAlive = getLivingStacks(combat, 'defender').length;
  if (defAlive === 0) {
    combat.status = 'attackerWin';
    // XP = sum of enemy starting HP value
    let xp = 0;
    for (const s of combat.stacks) {
      if (s.side === 'defender') xp += s.startQty * s.def.hp;
    }
    combat.xpEarned = Math.max(200, Math.round(xp * 1.1));
    pushLog(combat, (combat.attackerIsAI && !combat.defenderIsAI) ? 'logDefenderLost' : 'logAttackerWin');
  } else if (atkAlive === 0) {
    combat.status = 'defenderWin';
    let xp = 0;
    for (const s of combat.stacks) {
      if (s.side === 'attacker') xp += s.startQty * s.def.hp;
    }
    combat.xpEarned = Math.max(200, Math.round(xp * 1.1));
    pushLog(combat, (!combat.defenderIsAI && combat.attackerIsAI) ? 'logDefenderWon' : 'logDefenderWin');
  }
  return combat.status;
}

function finishStackTurn(combat, stack, opts = {}) {
  stack.acted = true;
  stack.waited = false;
  if (combat.turnQueue[0] === stack.id) combat.turnQueue.shift();

  checkCombatEnd(combat);
  if (combat.status !== 'active') return;

  // Morale bonus chance (at most once per round per stack)
  if (!opts.skipMorale && !stack.moraleBonusUsed && stack.qty > 0 && !stack.defending) {
    const hero = getHeroForSide(combat, stack.side);
    let morale = hero ? getHeroMorale(hero) : 0;
    if (stack.side === 'defender' && combat.siege) morale += combat.siege.defenderMoraleBonus;
    if (morale > 0 && nextRand(combat) < Math.min(0.25, morale * 0.06)) {
      stack.moraleBonusUsed = true;
      stack.acted = false;
      combat.turnQueue.unshift(stack.id);
      pushEvent(combat, { type: 'floatText', col: stack.col, row: stack.row, text: '★ MORALE!', color: '#fde047' });
      pushLog(combat, 'logHighMorale', { unit: stack.def.id });
      return;
    }
  }

  advanceTurn(combat);
}

function applySiegeRoundActions(combat) {
  if (!combat.siege) return;

  // Attacker Catapult targets Gate first, then breachable walls
  const atkAlive = getLivingStacks(combat, 'attacker');
  if (combat.siege.hasCatapult && atkAlive.length > 0) {
    const ballLvl = combat.attackerHero ? getSkillLevel(combat.attackerHero, 'ballistics') : 0;
    const shots = ballLvl >= 3 ? 2 : 1;
    for (let i = 0; i < shots; i++) {
      const targetSeg =
        combat.siege.segments.find(s => s.type === 'gate' && s.hp > 0) ||
        combat.siege.segments.find(s => s.type === 'wall' && s.hp > 0);
      if (!targetSeg) break;
      const dmg = randInt(combat, 65 + ballLvl * 20, 110 + ballLvl * 30);
      targetSeg.hp = Math.max(0, targetSeg.hp - dmg);
      pushEvent(combat, {
        type: 'projectile',
        fromCol: combat.siege.catapultCol, fromRow: combat.siege.catapultRow,
        toCol: targetSeg.col, toRow: targetSeg.row, color: '#f97316',
      });
      pushEvent(combat, { type: 'floatText', col: targetSeg.col, row: targetSeg.row, text: `-${dmg}`, color: '#fb923c' });
      if (targetSeg.hp === 0) pushLog(combat, 'logWallBreached');
    }
  }

  // Defender Arrow Turrets fire at random living attacker stack
  const defAlive = getLivingStacks(combat, 'defender');
  if (defAlive.length > 0) {
    for (const turret of combat.siege.turrets) {
      const targets = getLivingStacks(combat, 'attacker');
      if (targets.length === 0) break;
      const tgt = targets[randInt(combat, 0, targets.length - 1)];
      const dmg = randInt(combat, turret.minDmg, turret.maxDmg);
      applyDamageToStack(tgt, dmg);
      pushEvent(combat, {
        type: 'projectile',
        fromCol: turret.col, fromRow: turret.row,
        toCol: tgt.col, toRow: tgt.row, color: '#fde047',
      });
      pushEvent(combat, { type: 'floatText', col: tgt.col, row: tgt.row, text: `-${dmg}`, color: '#f87171' });
    }
  }
  checkCombatEnd(combat);
}

export function advanceTurn(combat) {
  if (combat.status !== 'active') return null;
  if (combat.turnQueue.length > 0) {
    const next = getActiveStack(combat);
    if (next) return next;
  }

  // Check if any non-blinded living stack still needs to act this round
  const pending = combat.stacks.filter(s => s.qty > 0 && !s.acted && s.buffs.blind <= 0);
  if (pending.length > 0) {
    rebuildTurnQueue(combat);
    return getActiveStack(combat);
  }

  // Start new round!
  combat.round += 1;
  combat.attackerCastThisRound = false;
  combat.defenderCastThisRound = false;

  for (const s of combat.stacks) {
    if (s.qty <= 0) continue;
    s.acted = false;
    s.waited = false;
    s.retaliated = false;
    s.defending = false;
    s.moraleBonusUsed = false;
    for (const k of Object.keys(s.buffs)) {
      if (s.buffs[k] > 0) s.buffs[k] -= 1;
    }
  }

  applySiegeRoundActions(combat);
  if (combat.status !== 'active') return null;

  rebuildTurnQueue(combat);
  const nxt = getActiveStack(combat);
  if (!nxt) {
    // Safety if every remaining stack is blinded — wake blinded stacks so combat never stalls
    for (const s of combat.stacks) {
      if (s.qty > 0) s.buffs.blind = 0;
    }
    rebuildTurnQueue(combat);
    return getActiveStack(combat);
  }
  return nxt;
}

export function performMove(combat, stack, col, row, opts = {}) {
  const reach = getStackReachable(combat, stack);
  const entry = reach.get(hexKey(col, row));
  if (!entry) return { ok: false, reason: 'unreachable' };

  stack.col = col;
  stack.row = row;

  // Moat hazard for non-flying walkers
  if (combat.siege && combat.siege.moatCol === col && !stack.def.flying) {
    const res = applyDamageToStack(stack, 35);
    pushEvent(combat, { type: 'floatText', col, row, text: `-${res.damage}`, color: '#38bdf8' });
    pushLog(combat, 'logMoatHit', { unit: stack.def.id, dmg: res.damage });
  }

  if (!opts.keepTurn) finishStackTurn(combat, stack, opts);
  return { ok: true, dist: entry.dist };
}

export function performMeleeAttack(combat, stack, targetId, moveHex = null, opts = {}) {
  const target = getStackById(combat, targetId);
  if (!target || target.qty <= 0 || target.side === stack.side) return { ok: false, reason: 'invalidTarget' };

  let moveDist = 0;
  if (moveHex && (moveHex.col !== stack.col || moveHex.row !== stack.row)) {
    const mv = performMove(combat, stack, moveHex.col, moveHex.row, { keepTurn: true });
    if (!mv.ok) return mv;
    moveDist = mv.dist;
    if (stack.qty <= 0) {
      finishStackTurn(combat, stack, opts);
      return { ok: true, diedInMoat: true };
    }
  } else if (hexDistance(stack, target) > 1) {
    const approach = findAttackApproachHex(combat, stack, target);
    if (!approach) return { ok: false, reason: 'unreachable' };
    if (approach.dist > 0) {
      const mv = performMove(combat, stack, approach.col, approach.row, { keepTurn: true });
      if (!mv.ok) return mv;
      moveDist = mv.dist;
      if (stack.qty <= 0) {
        finishStackTurn(combat, stack, opts);
        return { ok: true, diedInMoat: true };
      }
    }
  }

  const strikes = hasTrait(stack, 'doubleStrike') ? 2 : 1;
  let totalDmg = 0;
  let totalKilled = 0;

  for (let i = 0; i < strikes; i++) {
    if (target.qty <= 0 || stack.qty <= 0) break;
    const hit = computeDamage(combat, stack, target, { isRanged: false, moveDist, skipLuck: opts.skipLuck, fixedRoll: opts.fixedRoll });
    const res = applyDamageToStack(target, hit.damage);
    totalDmg += res.damage;
    totalKilled += res.killed;

    pushEvent(combat, {
      type: 'floatText',
      col: target.col, row: target.row,
      text: `${hit.luckTag === 'goodLuck' ? '★ ' : ''}-${res.damage}`,
      color: hit.luckTag === 'goodLuck' ? '#fde047' : '#f87171',
    });

    // Flame breath splashes 1 hex behind target
    if (hasTrait(stack, 'flameBreath')) {
      const behind = getHexBehind(stack, target);
      if (behind) {
        const splashTarget = getStackAtHex(combat, behind.col, behind.row);
        if (splashTarget && splashTarget.id !== stack.id) {
          const spDmg = Math.max(1, Math.round(hit.damage * 0.6));
          applyDamageToStack(splashTarget, spDmg);
          pushEvent(combat, { type: 'floatText', col: splashTarget.col, row: splashTarget.row, text: `-${spDmg}`, color: '#fb923c' });
        }
      }
    }

    // On-hit traits
    if (target.qty > 0) {
      if (hasTrait(stack, 'weaken')) target.buffs.weaken = 2;
      if (hasTrait(stack, 'slowOnHit')) target.buffs.slow = 2;
      if (hasTrait(stack, 'curseOnHit') && !hasTrait(target, 'curseImmune') && !hasTrait(target, 'mindImmune')) {
        target.buffs.curse = 2;
      }
    }

    // Single retaliation after first strike
    if (
      i === 0 &&
      target.qty > 0 &&
      !target.retaliated &&
      target.buffs.blind <= 0 &&
      !hasTrait(stack, 'noRetaliation')
    ) {
      target.retaliated = true;
      const ret = computeDamage(combat, target, stack, { isRanged: false, skipLuck: opts.skipLuck, fixedRoll: opts.fixedRoll });
      const retRes = applyDamageToStack(stack, ret.damage);
      pushEvent(combat, { type: 'floatText', col: stack.col, row: stack.row, text: `-${retRes.damage}`, color: '#fca5a5' });

      if (hasTrait(target, 'shockCounter') && target.qty > 0) {
        const shDmg = Math.max(1, Math.round(ret.damage * 0.25));
        applyDamageToStack(target, shDmg);
        pushEvent(combat, { type: 'floatText', col: target.col, row: target.row, text: `⚡-${shDmg}`, color: '#fde047' });
      }
    }
  }

  pushLog(combat, 'logAttack', { atk: stack.def.id, def: target.def.id, dmg: totalDmg, killed: totalKilled });
  if (!opts.keepTurn) finishStackTurn(combat, stack, opts);
  return { ok: true, damage: totalDmg, killed: totalKilled };
}

export function performRangedAttack(combat, stack, targetId, opts = {}) {
  if (!canStackShoot(combat, stack)) return { ok: false, reason: 'cannotShoot' };
  const target = getStackById(combat, targetId);
  if (!target || target.qty <= 0 || target.side === stack.side) return { ok: false, reason: 'invalidTarget' };

  const shots = hasTrait(stack, 'doubleShot') && stack.ammo >= 2 ? 2 : 1;
  let totalDmg = 0;
  let totalKilled = 0;

  for (let i = 0; i < shots; i++) {
    if (target.qty <= 0 || stack.ammo <= 0) break;
    stack.ammo -= 1;
    const hit = computeDamage(combat, stack, target, { isRanged: true, skipLuck: opts.skipLuck, fixedRoll: opts.fixedRoll });
    const res = applyDamageToStack(target, hit.damage);
    totalDmg += res.damage;
    totalKilled += res.killed;
    pushEvent(combat, {
      type: 'projectile',
      fromCol: stack.col, fromRow: stack.row,
      toCol: target.col, toRow: target.row, color: '#38bdf8',
    });
    pushEvent(combat, {
      type: 'floatText',
      col: target.col, row: target.row,
      text: `${hit.luckTag === 'goodLuck' ? '★ ' : ''}-${res.damage}`,
      color: hit.luckTag === 'goodLuck' ? '#fde047' : '#f87171',
    });
  }

  pushLog(combat, 'logShoot', { atk: stack.def.id, def: target.def.id, dmg: totalDmg, killed: totalKilled });
  if (!opts.keepTurn) finishStackTurn(combat, stack, opts);
  return { ok: true, damage: totalDmg, killed: totalKilled };
}

export function performWait(combat, stack) {
  if (stack.waited) return { ok: false, reason: 'alreadyWaited' };
  stack.waited = true;
  combat.turnQueue.shift();
  rebuildTurnQueue(combat);
  pushLog(combat, 'logWait', { unit: stack.def.id });
  return { ok: true };
}

export function performDefend(combat, stack) {
  stack.defending = true;
  pushEvent(combat, { type: 'floatText', col: stack.col, row: stack.row, text: '🛡 +20%', color: '#7dd3fc' });
  pushLog(combat, 'logDefend', { unit: stack.def.id });
  finishStackTurn(combat, stack, { skipMorale: true });
  return { ok: true };
}

// ============ MAGIC (ALL 19 COMBAT SPELLS) ============
export function canCastCombatSpell(combat, side, spellId) {
  const hero = getHeroForSide(combat, side);
  const spell = getSpellDef(spellId);
  if (!hero || !spell || spell.school !== 'combat') return { ok: false, reason: 'invalidSpell' };
  if (!hero.spells.includes(spellId)) return { ok: false, reason: 'unknownSpell' };
  const castFlag = side === 'attacker' ? combat.attackerCastThisRound : combat.defenderCastThisRound;
  if (castFlag) return { ok: false, reason: 'alreadyCast' };
  if (hero.mana < spell.mana) return { ok: false, reason: 'noMana' };
  return { ok: true, spell };
}

function getSpellPowerDamage(hero, spell) {
  const pwr = getHeroEffectiveStats(hero).spellPower;
  const sorcLvl = getSkillLevel(hero, 'sorcery');
  const mult = 1 + (sorcLvl > 0 ? SKILLS.sorcery.values[sorcLvl - 1] : 0);
  return Math.max(1, Math.round((spell.basePower + pwr * spell.powerScale) * mult));
}

export function castCombatSpell(combat, side, spellId, target = null) {
  const check = canCastCombatSpell(combat, side, spellId);
  if (!check.ok) return check;
  const { spell } = check;
  const hero = getHeroForSide(combat, side);
  const pwr = Math.max(1, getHeroEffectiveStats(hero).spellPower);
  const dur = 2 + Math.floor(pwr / 2);

  hero.mana -= spell.mana;
  if (side === 'attacker') combat.attackerCastThisRound = true;
  else combat.defenderCastThisRound = true;

  const enemySide = side === 'attacker' ? 'defender' : 'attacker';
  let affected = 0;

  if (spell.effect === 'damage') {
    const tgt = target && target.id ? getStackById(combat, target.id) : null;
    if (!tgt || tgt.qty <= 0) return { ok: false, reason: 'noTarget' };
    const dmg = getSpellPowerDamage(hero, spell);
    applyDamageToStack(tgt, dmg);
    pushEvent(combat, { type: 'burst', col: tgt.col, row: tgt.row, color: '#38bdf8' });
    pushEvent(combat, { type: 'floatText', col: tgt.col, row: tgt.row, text: `-${dmg}`, color: '#38bdf8' });
    affected = 1;
  } else if (spell.effect === 'aoeDamage') {
    const center = target && typeof target.col === 'number' ? target : { col: 5, row: 4 };
    const area = getHexArea(center, 1);
    const dmg = getSpellPowerDamage(hero, spell);
    for (const h of area) {
      pushEvent(combat, { type: 'burst', col: h.col, row: h.row, color: '#f97316' });
      const st = getStackAtHex(combat, h.col, h.row);
      if (st) {
        applyDamageToStack(st, dmg);
        pushEvent(combat, { type: 'floatText', col: st.col, row: st.row, text: `-${dmg}`, color: '#fb923c' });
        affected++;
      }
    }
  } else if (spell.effect === 'chainDamage') {
    const primary = target && target.id ? getStackById(combat, target.id) : null;
    if (!primary || primary.qty <= 0) return { ok: false, reason: 'noTarget' };
    let dmg = getSpellPowerDamage(hero, spell);
    const hitIds = new Set();
    let cur = primary;
    for (let bounce = 0; bounce < 4 && cur; bounce++) {
      hitIds.add(cur.id);
      applyDamageToStack(cur, Math.max(1, Math.round(dmg)));
      pushEvent(combat, { type: 'burst', col: cur.col, row: cur.row, color: '#fde047' });
      pushEvent(combat, { type: 'floatText', col: cur.col, row: cur.row, text: `-${Math.round(dmg)}`, color: '#fde047' });
      affected++;
      dmg *= 0.6;
      // Jump to nearest unhit living stack (either side, prefers enemies)
      const candidates = getLivingStacks(combat).filter(s => !hitIds.has(s.id));
      candidates.sort((a, b) => hexDistance(cur, a) - hexDistance(cur, b));
      cur = candidates[0] || null;
    }
  } else if (spell.effect === 'globalDamage') {
    const dmg = getSpellPowerDamage(hero, spell);
    for (const st of getLivingStacks(combat)) {
      applyDamageToStack(st, dmg);
      pushEvent(combat, { type: 'burst', col: st.col, row: st.row, color: '#ef4444' });
      pushEvent(combat, { type: 'floatText', col: st.col, row: st.row, text: `-${dmg}`, color: '#f87171' });
      affected++;
    }
  } else if (spell.effect === 'maxDamage') {
    const tgt = target && target.id ? getStackById(combat, target.id) : null;
    if (tgt) { tgt.buffs.bless = dur; affected = 1; }
  } else if (spell.effect === 'minDamage') {
    const tgt = target && target.id ? getStackById(combat, target.id) : null;
    if (tgt && !hasTrait(tgt, 'curseImmune') && !hasTrait(tgt, 'mindImmune')) { tgt.buffs.curse = dur; affected = 1; }
  } else if (spell.effect === 'speedUp') {
    const list = spell.target === 'allAllies' ? getLivingStacks(combat, side) : (target?.id ? [getStackById(combat, target.id)] : []);
    for (const st of list) { if (st) { st.buffs.haste = dur; st.buffs.slow = 0; affected++; } }
  } else if (spell.effect === 'speedDown') {
    const list = spell.target === 'allEnemies' ? getLivingStacks(combat, enemySide) : (target?.id ? [getStackById(combat, target.id)] : []);
    for (const st of list) { if (st) { st.buffs.slow = dur; st.buffs.haste = 0; affected++; } }
  } else if (spell.effect === 'defenseUp') {
    const tgt = target && target.id ? getStackById(combat, target.id) : null;
    if (tgt) { tgt.buffs.shield = dur; affected = 1; }
  } else if (spell.effect === 'flatDefUp') {
    const tgt = target && target.id ? getStackById(combat, target.id) : null;
    if (tgt) { tgt.buffs.steelSkin = dur; affected = 1; }
  } else if (spell.effect === 'rangedAtkUp') {
    const tgt = target && target.id ? getStackById(combat, target.id) : null;
    if (tgt) { tgt.buffs.precision = dur; affected = 1; }
  } else if (spell.effect === 'blind') {
    const tgt = target && target.id ? getStackById(combat, target.id) : null;
    if (tgt && !hasTrait(tgt, 'mindImmune')) {
      tgt.buffs.blind = 2 + Math.floor(pwr / 3);
      pushEvent(combat, { type: 'floatText', col: tgt.col, row: tgt.row, text: 'BLIND', color: '#c084fc' });
      affected = 1;
    }
  } else if (spell.effect === 'healCleanse') {
    const tgt = target && target.id ? getStackById(combat, target.id) : null;
    if (tgt) {
      const heal = getSpellPowerDamage(hero, spell);
      tgt.hpTop = Math.min(tgt.def.hp, tgt.hpTop + heal);
      tgt.buffs.curse = 0; tgt.buffs.slow = 0; tgt.buffs.blind = 0; tgt.buffs.weaken = 0;
      pushEvent(combat, { type: 'floatText', col: tgt.col, row: tgt.row, text: `+${heal}`, color: '#4ade80' });
      affected = 1;
    }
  } else if (spell.effect === 'dispel') {
    const tgt = target && target.id ? getStackById(combat, target.id) : null;
    if (tgt) {
      for (const k of Object.keys(tgt.buffs)) tgt.buffs[k] = 0;
      affected = 1;
    }
  } else if (spell.effect === 'resurrect') {
    const tgt = target && target.id ? getStackById(combat, target.id) : null;
    if (tgt && tgt.qty < tgt.startQty) {
      const healHp = getSpellPowerDamage(hero, spell);
      const curTotal = Math.max(0, (tgt.qty - 1) * tgt.def.hp + tgt.hpTop);
      const maxTotal = tgt.startQty * tgt.def.hp;
      const nextTotal = Math.min(maxTotal, curTotal + healHp);
      tgt.qty = Math.ceil(nextTotal / tgt.def.hp);
      const mod = nextTotal % tgt.def.hp;
      tgt.hpTop = mod === 0 ? tgt.def.hp : mod;
      pushEvent(combat, { type: 'floatText', col: tgt.col, row: tgt.row, text: `+${healHp} HP`, color: '#fde68a' });
      affected = 1;
    }
  }

  pushLog(combat, 'logSpell', { spell: spell.id });
  checkCombatEnd(combat);
  return { ok: true, spellId: spell.id, affected };
}

// ============ FLEE & SURRENDER ============
export function getSurrenderCost(combat) {
  let armyVal = 0;
  for (const s of getLivingStacks(combat, 'attacker')) {
    armyVal += s.qty * (s.def.cost?.gold || 50);
  }
  const dipLvl = combat.attackerHero ? getSkillLevel(combat.attackerHero, 'diplomacy') : 0;
  const discount = dipLvl > 0 ? SKILLS.diplomacy.values[dipLvl - 1] : 0;
  return Math.max(100, Math.round(armyVal * 0.5 * (1 - discount)));
}

export function performFlee(combat) {
  combat.status = 'fled';
  pushLog(combat, 'logFled');
  return { ok: true };
}

export function performSurrender(combat, gameState) {
  const cost = getSurrenderCost(combat);
  const player = gameState && combat.attackerHero ? gameState.players[combat.attackerHero.owner] : null;
  if (!player || player.resources.gold < cost) return { ok: false, reason: 'cannotAfford', cost };
  player.resources.gold -= cost;
  combat.status = 'surrendered';
  pushLog(combat, 'logSurrendered');
  return { ok: true, cost };
}

// ============ TACTICAL COMBAT AI ============
export function chooseCombatAiAction(combat, stack) {
  const enemies = getLivingStacks(combat, stack.side === 'attacker' ? 'defender' : 'attacker');
  if (enemies.length === 0) return { type: 'defend' };

  // 1. Ranged shooters fire at highest-value target
  if (canStackShoot(combat, stack)) {
    const target = [...enemies].sort((a, b) => (b.def.tier * b.qty) - (a.def.tier * a.qty))[0];
    return { type: 'shoot', targetId: target.id };
  }

  // 2. Melee strike if any enemy is within reach
  let bestAttack = null;
  for (const e of enemies) {
    const approach = findAttackApproachHex(combat, stack, e);
    if (approach) {
      const score = (e.def.ranged ? 1.3 : 1.0) * (e.def.tier * 10 - approach.dist);
      if (!bestAttack || score > bestAttack.score) {
        bestAttack = { type: 'melee', targetId: e.id, moveHex: approach, score };
      }
    }
  }
  if (bestAttack) return bestAttack;

  // 3. Otherwise advance closer to the nearest enemy (or breachable gate in siege)
  const reach = getStackReachable(combat, stack);
  if (reach.size === 0) return { type: 'defend' };

  let goal = enemies[0];
  let bestGoalDist = hexDistance(stack, goal);
  for (const e of enemies) {
    const d = hexDistance(stack, e);
    if (d < bestGoalDist) { bestGoalDist = d; goal = e; }
  }
  // If walker attacker in siege and wall intact, aim for gate (col 6, row 4)
  if (combat.siege && stack.side === 'attacker' && !stack.def.flying) {
    const gate = combat.siege.segments.find(s => s.type === 'gate' && s.hp > 0);
    if (gate) goal = { col: gate.col - 1, row: gate.row };
  }

  let bestMove = null;
  let bestD = hexDistance(stack, goal);
  for (const entry of reach.values()) {
    const d = hexDistance(entry, goal);
    if (d < bestD) { bestD = d; bestMove = { col: entry.col, row: entry.row }; }
  }
  if (bestMove) return { type: 'move', col: bestMove.col, row: bestMove.row };
  return { type: 'defend' };
}

export function stepCombatAi(combat) {
  const stack = getActiveStack(combat);
  if (!stack) return null;
  const act = chooseCombatAiAction(combat, stack);
  if (act.type === 'shoot') return { act, res: performRangedAttack(combat, stack, act.targetId) };
  if (act.type === 'melee') return { act, res: performMeleeAttack(combat, stack, act.targetId, act.moveHex) };
  if (act.type === 'move') return { act, res: performMove(combat, stack, act.col, act.row) };
  return { act, res: performDefend(combat, stack) };
}

// ============ APPLY OUTCOME TO WORLD STATE ============
function syncArmyFromCombat(stacks, targetList) {
  if (!Array.isArray(targetList)) return;
  const surviving = stacks.filter(s => s.qty > 0).map(s => ({ unitId: s.unitId, qty: s.qty, upgraded: s.upgraded }));
  targetList.length = 0;
  for (const item of surviving.slice(0, 5)) targetList.push(item);
}

export function applyCombatOutcomeToGame(gameState, combat, context = {}) {
  const atk = combat.attackerHero;
  const def = combat.defenderHero;

  if (combat.status === 'attackerWin') {
    if (atk) {
      syncArmyFromCombat(combat.stacks.filter(s => s.side === 'attacker'), atk.army);
      grantHeroXp(gameState, atk, combat.xpEarned);
    }
    if (context.targetType === 'monster' && context.objectId) {
      const idx = gameState.map.objects.findIndex(o => o.id === context.objectId);
      if (idx !== -1) {
        const obj = gameState.map.objects[idx];
        if (atk) { atk.x = obj.x; atk.y = obj.y; }
        gameState.map.objects.splice(idx, 1);
      }
    } else if (context.targetType === 'enemyHero' && def) {
      def.alive = false;
      def.army = [];
      if (atk) { atk.x = def.x; atk.y = def.y; }
    } else if (context.targetType === 'castle' && combat.defenderCastle) {
      const castle = combat.defenderCastle;
      castle.owner = atk.owner;
      castle.garrison = [];
      const mapObj = gameState.map.objects.find(o => o.id === castle.id);
      if (mapObj) mapObj.owner = atk.owner;
      if (def) { def.alive = false; def.army = []; }
    }
    if (atk) updateFog(gameState, atk.owner);
  } else if (combat.status === 'defenderWin') {
    if (atk) { atk.alive = false; atk.army = []; }
    if (def) {
      syncArmyFromCombat(combat.stacks.filter(s => s.side === 'defender'), def.army);
      grantHeroXp(gameState, def, combat.xpEarned);
    } else if (combat.defenderCastle) {
      syncArmyFromCombat(combat.stacks.filter(s => s.side === 'defender'), combat.defenderCastle.garrison);
    }
  } else if (combat.status === 'fled') {
    if (atk) { atk.alive = false; atk.army = []; }
    if (def) { syncArmyFromCombat(combat.stacks.filter(s => s.side === 'defender'), def.army); }
  } else if (combat.status === 'surrendered') {
    if (atk) { syncArmyFromCombat(combat.stacks.filter(s => s.side === 'attacker'), atk.army); }
    if (def) { syncArmyFromCombat(combat.stacks.filter(s => s.side === 'defender'), def.army); }
  }
}
