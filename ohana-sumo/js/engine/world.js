import { getArenaDef, RING_R } from '../data/arenas.js';
import { getFighterDef } from '../data/fighters.js';
import { computeAiInput, createAiState } from './ai.js';
import { applyShove, checkRingOut, getEffMass, resolveFighterCollision } from './physics.js';

export const DASH_CHARGE_MAX = 0.95; // seconds
export const TAP_SHOVE_THRESHOLD = 0.19; // seconds

function makeFighter(slot, id, x, y, facing) {
  const def = getFighterDef(id);
  return {
    slot,
    id: def.id,
    legacyCode: def.legacyCode,
    r: def.radius,
    mass: def.mass,
    accel: def.accel,
    maxSpeed: def.maxSpeed,
    dashPower: def.dashPower,
    shovePower: def.shovePower,
    dodgeCdMax: def.dodgeCd,
    x,
    y,
    vx: 0,
    vy: 0,
    facing,
    pushing: false,
    armT: 0,
    charging: false,
    chargeT: 0,
    chargeDirX: Math.cos(facing),
    chargeDirY: Math.sin(facing),
    actionWasHeld: false,
    dashing: false,
    dashT: 0,
    dashHit: false,
    dashCd: 0,
    shoveCd: 0,
    shoveAnim: 0,
    dodgeCd: 0,
    dodgeIframes: 0,
    staggerT: 0,
    snackT: 0,
    megaTimer: 0,
    turboTimer: 0,
    tumbling: false,
    tumbleAngle: 0,
    tumbleSpin: 0,
    tumbleVX: 0,
    tumbleVY: 0,
    walkPhase: 0,
    ghostTrail: [],
    ai: createAiState(),
  };
}

export function createMatch(options = {}) {
  const mode = options.mode || 'duel';
  const arena = getArenaDef(options.arenaId || 'beach');
  const p1Id = options.p1Id || 'stitch';
  const p2Id = options.p2Id || (p1Id === 'reuben' ? 'stitch' : 'reuben');
  const state = {
    mode, // 'duel' | 'tournament' | 'versus'
    stage: options.stage || 0,
    arena,
    difficulty: options.difficulty || 'normal',
    phase: options.phase || 'count', // 'title' | 'count' | 'round' | 'slowmo' | 'roundEnd' | 'matchEnd'
    time: 0,
    round: 1,
    wins: { p1: 0, p2: 0 },
    roundT: 0,
    countT: 0,
    lastCountStage: -1,
    effR: RING_R,
    shrinking: false,
    hitStop: 0,
    slowMoT: 0,
    endT: 0,
    pendingOut: null,
    roundWinner: null,
    matchWinner: null,
    isDraw: false,
    shakeT: 0,
    shakeMag: 0,
    wasColliding: false,
    crowdJumpT: 0,
    hazardTimer: arena.hazardInterval ? arena.hazardInterval * 0.7 : 0,
    hazardTelegraph: 0,
    powerupTimer: 6.5,
    powerup: null,
    particles: [],
    shockwaves: [],
    callouts: [],
    events: [],
    p1: makeFighter('p1', p1Id, -RING_R * 0.48, 0, 0),
    p2: makeFighter('p2', p2Id, RING_R * 0.48, 0, Math.PI),
  };
  return state;
}

export function resetRound(state) {
  state.phase = 'count';
  state.countT = 0;
  state.lastCountStage = -1;
  state.roundT = 0;
  state.effR = RING_R;
  state.shrinking = false;
  state.hitStop = 0;
  state.slowMoT = 0;
  state.endT = 0;
  state.pendingOut = null;
  state.roundWinner = null;
  state.isDraw = false;
  state.wasColliding = false;
  state.hazardTimer = state.arena.hazardInterval ? state.arena.hazardInterval * 0.7 : 0;
  state.hazardTelegraph = 0;
  state.powerup = null;
  state.powerupTimer = 7.0;
  state.p1 = makeFighter('p1', state.p1.id, -RING_R * 0.48, 0, 0);
  state.p2 = makeFighter('p2', state.p2.id, RING_R * 0.48, 0, Math.PI);
}

export function spawnBurst(state, x, y, color, count = 12, speed = 170) {
  for (let i = 0; i < count; i++) {
    const ang = (Math.PI * 2 * i) / count + Math.random() * 0.5;
    const spd = speed * (0.45 + Math.random() * 0.75);
    state.particles.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      size: 3 + Math.random() * 4,
      color,
      life: 0.35 + Math.random() * 0.35,
      maxLife: 0.7,
    });
  }
}

export function spawnShockwave(state, x, y, color, maxR = 95, dur = 0.38) {
  state.shockwaves.push({ x, y, r: 14, maxR, color, life: dur, maxLife: dur });
}

export function spawnCallout(state, x, y, text, color = '#facc15') {
  state.callouts.push({ x, y, text, color, life: 0.95, maxLife: 0.95 });
}

export function spawnPowerup(state, kind = null, x = null, y = null) {
  const kinds = ['mega', 'turbo', 'sandwich'];
  const k = kind || kinds[Math.floor(Math.random() * kinds.length)];
  const ang = Math.random() * Math.PI * 2;
  const dist = Math.random() * state.effR * 0.52;
  state.powerup = {
    kind: k,
    x: x !== null ? x : Math.cos(ang) * dist,
    y: y !== null ? y : Math.sin(ang) * dist,
    r: 18,
    age: 0,
  };
  return state.powerup;
}

export function drainEvents(state) {
  const out = state.events;
  state.events = [];
  return out;
}

function updateFighterAction(f, opp, inp, state, dt) {
  f.dashCd = Math.max(0, f.dashCd - dt);
  f.shoveCd = Math.max(0, f.shoveCd - dt);
  f.shoveAnim = Math.max(0, f.shoveAnim - dt);
  f.dodgeCd = Math.max(0, f.dodgeCd - dt);
  f.dodgeIframes = Math.max(0, f.dodgeIframes - dt);
  f.megaTimer = Math.max(0, f.megaTimer - dt);
  f.turboTimer = Math.max(0, f.turboTimer - dt);
  if (f.snackT > 0) {
    f.snackT = Math.max(0, f.snackT - dt);
    if (f.snackT === 0) {
      f.dashCd = Math.max(0, f.dashCd - 0.8);
      spawnBurst(state, f.x, f.y, '#4ade80', 8, 90);
    }
  }

  // Ghost trail update
  for (let i = f.ghostTrail.length - 1; i >= 0; i--) {
    f.ghostTrail[i].life -= dt;
    if (f.ghostTrail[i].life <= 0) f.ghostTrail.splice(i, 1);
  }

  // Dodge sidestep
  if (inp.dodgePressed && f.dodgeCd <= 0 && f.staggerT <= 0 && !f.dashing) {
    f.dodgeCd = f.dodgeCdMax * (f.turboTimer > 0 ? 0.65 : 1);
    f.dodgeIframes = 0.24;
    let dx = inp.mx || 0;
    let dy = inp.my || 0;
    const dl = Math.hypot(dx, dy);
    if (dl < 0.1) {
      // Sidestep perpendicular to opponent
      const ox = opp.x - f.x;
      const oy = opp.y - f.y;
      const ol = Math.hypot(ox, oy) || 1;
      dx = -oy / ol;
      dy = ox / ol;
    } else {
      dx /= dl;
      dy /= dl;
    }
    f.vx = dx * 485;
    f.vy = dy * 485;
    f.charging = false;
    f.chargeT = 0;
    state.events.push({ type: 'dodge', x: f.x, y: f.y });
    f.ghostTrail.push({ x: f.x, y: f.y, life: 0.24, maxLife: 0.24 });
  }

  if (f.dodgeIframes > 0 && Math.random() < 0.65) {
    f.ghostTrail.push({ x: f.x, y: f.y, life: 0.18, maxLife: 0.18 });
  }

  if (inp.shovePressed) {
    applyShove(f, opp, state);
  }

  // Active dash state
  if (f.dashing) {
    f.dashT -= dt;
    if (f.dashT <= 0) {
      f.dashing = false;
      if (!f.dashHit) {
        // Whiffed dash -> brief self-stagger!
        f.staggerT = 0.44;
        f.vx *= 0.28;
        f.vy *= 0.28;
        state.events.push({ type: 'whiff', x: f.x, y: f.y });
        spawnBurst(state, f.x, f.y, '#cbd5e1', 8, 95);
      }
    }
    return;
  }

  if (f.staggerT > 0) {
    f.staggerT = Math.max(0, f.staggerT - dt);
    return;
  }

  const held = Boolean(inp.actionHeld);
  if (held && f.dashCd <= 0) {
    f.charging = true;
    const rate = f.turboTimer > 0 ? 1.55 : 1.0;
    f.chargeT = Math.min(DASH_CHARGE_MAX, f.chargeT + dt * rate);
    if (Math.hypot(inp.mx || 0, inp.my || 0) > 0.1) {
      const l = Math.hypot(inp.mx, inp.my);
      f.chargeDirX = inp.mx / l;
      f.chargeDirY = inp.my / l;
    } else {
      const ox = opp.x - f.x;
      const oy = opp.y - f.y;
      const ol = Math.hypot(ox, oy) || 1;
      f.chargeDirX = ox / ol;
      f.chargeDirY = oy / ol;
    }
  } else if (f.charging) {
    // Release! Short tap = fast shove, hold = charged bull-rush dash
    const heldTime = f.chargeT;
    f.charging = false;
    f.chargeT = 0;
    if (heldTime < TAP_SHOVE_THRESHOLD) {
      applyShove(f, opp, state);
    } else {
      const power = Math.min(1, heldTime / DASH_CHARGE_MAX);
      const speed = (410 + power * 290) * f.dashPower * (f.turboTimer > 0 ? 1.15 : 1.0);
      f.vx = f.chargeDirX * speed;
      f.vy = f.chargeDirY * speed;
      f.dashing = true;
      f.dashT = 0.28 + power * 0.1;
      f.dashHit = false;
      f.dashCd = f.turboTimer > 0 ? 0.95 : 1.45;
      state.events.push({ type: 'dash', x: f.x, y: f.y, power });
      spawnBurst(state, f.x, f.y, '#fef08a', 9, 130);
    }
  }
  f.actionWasHeld = held;
}

function integrateFighter(f, opp, inp, arena, dt) {
  const turboMult = f.turboTimer > 0 ? 1.24 : 1.0;
  const accel = f.accel * arena.accelMult * turboMult;
  const maxSpd = f.dashing ? 740 : f.maxSpeed * turboMult;

  if (!f.dashing && f.staggerT <= 0 && f.snackT <= 0) {
    const moveScale = f.charging ? 0.24 : 1.0;
    let mx = Number(inp.mx || 0);
    let my = Number(inp.my || 0);
    const len = Math.hypot(mx, my);
    if (len > 1) { mx /= len; my /= len; }
    f.vx += mx * accel * moveScale * dt;
    f.vy += my * accel * moveScale * dt;
  }

  // Frame-rate independent damping converted from 60fps friction constant
  const damp = Math.pow(f.dashing ? 0.96 : arena.friction, dt * 60);
  f.vx *= damp;
  f.vy *= damp;

  const spd = Math.hypot(f.vx, f.vy);
  if (spd > maxSpd) {
    f.vx = (f.vx / spd) * maxSpd;
    f.vy = (f.vy / spd) * maxSpd;
  }

  f.x += f.vx * dt;
  f.y += f.vy * dt;

  // Always face opponent smoothly unless dashing
  f.facing = f.dashing
    ? Math.atan2(f.vy, f.vx)
    : Math.atan2(opp.y - f.y, opp.x - f.x);

  f.armT += ((f.pushing || f.shoveAnim > 0 ? 1 : 0) - f.armT) * (1 - Math.exp(-16 * dt));
  if (spd > 20) f.walkPhase += dt * spd * 0.04;
}

function stepHazards(state, dt) {
  const arena = state.arena;
  if (!arena.hazardType) return;

  if (state.hazardTelegraph > 0) {
    state.hazardTelegraph -= dt;
    if (state.hazardTelegraph <= 0) {
      // Trigger blast!
      state.hazardTimer = arena.hazardInterval;
      state.events.push({ type: 'ventBlast' });
      state.shakeT = Math.max(state.shakeT, 0.3);
      state.shakeMag = Math.max(state.shakeMag, 10);

      if (arena.hazardType === 'vents') {
        for (const v of arena.ventPositions) {
          spawnShockwave(state, v.x, v.y, '#fb923c', 120, 0.42);
          spawnBurst(state, v.x, v.y, '#f97316', 14, 210);
          for (const f of [state.p1, state.p2]) {
            const dx = f.x - v.x;
            const dy = f.y - v.y;
            const d = Math.hypot(dx, dy);
            if (d < 120 && f.dodgeIframes <= 0) {
              const nx = d > 0.01 ? dx / d : 1;
              const ny = d > 0.01 ? dy / d : 0;
              const force = (340 * (1 - d / 140)) / getEffMass(f);
              f.vx += nx * force;
              f.vy += ny * force;
            }
          }
        }
      } else if (arena.hazardType === 'pulse') {
        spawnShockwave(state, 0, 0, '#22d3ee', 200, 0.5);
        for (const f of [state.p1, state.p2]) {
          const d = Math.hypot(f.x, f.y) || 1;
          if (d < 195 && f.dodgeIframes <= 0) {
            const force = 260 / getEffMass(f);
            f.vx += (f.x / d) * force;
            f.vy += (f.y / d) * force;
          }
        }
      }
    }
    return;
  }

  state.hazardTimer -= dt;
  if (state.hazardTimer <= 0) {
    state.hazardTelegraph = 1.25;
  }
}

function stepPowerups(state, dt) {
  if (!state.powerup) {
    state.powerupTimer -= dt;
    if (state.powerupTimer <= 0) {
      spawnPowerup(state);
      state.powerupTimer = 11.5;
    }
    return;
  }
  state.powerup.age += dt;
  if (state.powerup.age > 12) {
    state.powerup = null;
    return;
  }
  for (const [f, opp] of [[state.p1, state.p2], [state.p2, state.p1]]) {
    const d = Math.hypot(f.x - state.powerup.x, f.y - state.powerup.y);
    if (d < f.r + state.powerup.r) {
      const kind = state.powerup.kind;
      const px = state.powerup.x;
      const py = state.powerup.y;
      state.powerup = null;
      state.events.push({ type: 'pickup', kind, x: px, y: py });
      if (kind === 'mega') {
        f.megaTimer = 6.0;
        spawnBurst(state, px, py, '#facc15', 14, 150);
      } else if (kind === 'turbo') {
        f.turboTimer = 6.0;
        spawnBurst(state, px, py, '#38bdf8', 14, 150);
      } else {
        // Sandwich shockwave!
        f.dashCd = 0;
        f.shoveCd = 0;
        spawnShockwave(state, f.x, f.y, '#4ade80', 145, 0.36);
        const dx = opp.x - f.x;
        const dy = opp.y - f.y;
        const od = Math.hypot(dx, dy) || 1;
        if (od < 165 && opp.dodgeIframes <= 0) {
          const push = 330 / getEffMass(opp);
          opp.vx += (dx / od) * push;
          opp.vy += (dy / od) * push;
        }
      }
      break;
    }
  }
}

function triggerRingOut(state, outSlot) {
  const loser = outSlot === 'p1' ? state.p1 : state.p2;
  const winnerSlot = outSlot === 'p1' ? 'p2' : 'p1';
  const d = Math.hypot(loser.x, loser.y) || 1;
  loser.tumbling = true;
  loser.tumbleVX = (loser.x / d) * 180 + loser.vx * 0.25;
  loser.tumbleVY = (loser.y / d) * 180 + loser.vy * 0.25;
  loser.tumbleSpin = (Math.random() < 0.5 ? -1 : 1) * 10;
  state.pendingOut = winnerSlot;
  state.phase = 'slowmo';
  state.slowMoT = 0.68;
  state.shakeT = 0.32;
  state.shakeMag = 14;
  spawnBurst(state, loser.x, loser.y, state.arena.ropeLight, 20, 210);
  state.events.push({ type: 'ringOut', x: loser.x, y: loser.y });
}

export function stepWorld(state, input1 = {}, input2 = null, dt = 1 / 60) {
  const clampedDt = Math.min(0.05, Math.max(0, dt));
  state.time += clampedDt;
  state.shakeT = Math.max(0, state.shakeT - clampedDt);
  state.crowdJumpT = Math.max(0, state.crowdJumpT - clampedDt);

  // Update visual FX
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.x += p.vx * clampedDt;
    p.y += p.vy * clampedDt;
    p.vx *= Math.exp(-3.2 * clampedDt);
    p.vy *= Math.exp(-3.2 * clampedDt);
    p.life -= clampedDt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }
  for (let i = state.shockwaves.length - 1; i >= 0; i--) {
    const sw = state.shockwaves[i];
    sw.life -= clampedDt;
    sw.r = sw.maxR * (1 - Math.max(0, sw.life / sw.maxLife));
    if (sw.life <= 0) state.shockwaves.splice(i, 1);
  }
  for (let i = state.callouts.length - 1; i >= 0; i--) {
    const c = state.callouts[i];
    c.y -= 38 * clampedDt;
    c.life -= clampedDt;
    if (c.life <= 0) state.callouts.splice(i, 1);
  }

  if (state.hitStop > 0) {
    state.hitStop = Math.max(0, state.hitStop - clampedDt);
    return;
  }

  if (state.phase === 'title') {
    // Live background AI exhibition!
    const a1 = computeAiInput(state.p1, state.p2, state, clampedDt);
    const a2 = computeAiInput(state.p2, state.p1, state, clampedDt);
    updateFighterAction(state.p1, state.p2, a1, state, clampedDt);
    updateFighterAction(state.p2, state.p1, a2, state, clampedDt);
    integrateFighter(state.p1, state.p2, a1, state.arena, clampedDt);
    integrateFighter(state.p2, state.p1, a2, state.arena, clampedDt);
    resolveFighterCollision(state.p1, state.p2, state);
    if (checkRingOut(state.p1, state.p2, state.effR)) {
      state.p1 = makeFighter('p1', state.p1.id, -RING_R * 0.45, 0, 0);
      state.p2 = makeFighter('p2', state.p2.id, RING_R * 0.45, 0, Math.PI);
    }
    return;
  }

  if (state.phase === 'count') {
    state.countT += clampedDt;
    const stage = Math.floor(state.countT / 0.65);
    if (stage !== state.lastCountStage) {
      state.lastCountStage = stage;
      if (stage < 3) state.events.push({ type: 'count', n: 3 - stage });
      else state.events.push({ type: 'hajime' });
    }
    if (state.countT >= 2.35) {
      state.phase = 'round';
    }
    return;
  }

  if (state.phase === 'slowmo') {
    state.slowMoT -= clampedDt;
    const simDt = clampedDt * 0.35;
    for (const f of [state.p1, state.p2]) {
      if (f.tumbling) {
        f.x += f.tumbleVX * simDt;
        f.y += f.tumbleVY * simDt;
        f.tumbleAngle += f.tumbleSpin * simDt;
      }
    }
    if (state.slowMoT <= 0) {
      const winnerSlot = state.pendingOut;
      state.roundWinner = winnerSlot;
      state.wins[winnerSlot] += 1;
      state.crowdJumpT = 1.6;
      state.p1.tumbling = false;
      state.p2.tumbling = false;
      if (state.wins[winnerSlot] >= 2) {
        state.matchWinner = winnerSlot;
        state.phase = 'matchEnd';
        state.events.push({ type: 'matchEnd', winnerSlot });
      } else {
        state.phase = 'roundEnd';
        state.endT = 1.35;
        state.events.push({ type: 'roundEnd', winnerSlot });
      }
    }
    return;
  }

  if (state.phase === 'roundEnd') {
    state.endT -= clampedDt;
    if (state.endT <= 0) {
      if (!state.isDraw) state.round += 1;
      resetRound(state);
    }
    return;
  }

  if (state.phase !== 'round') return;

  state.roundT += clampedDt;
  if (state.roundT >= state.arena.tideStartSec) {
    state.shrinking = true;
    state.effR = Math.max(RING_R * 0.45, state.effR - RING_R * state.arena.shrinkRate * clampedDt);
  }

  const i1 = input1;
  const i2 = state.mode === 'versus'
    ? (input2 || {})
    : computeAiInput(state.p2, state.p1, state, clampedDt);

  updateFighterAction(state.p1, state.p2, i1, state, clampedDt);
  updateFighterAction(state.p2, state.p1, i2, state, clampedDt);
  integrateFighter(state.p1, state.p2, i1, state.arena, clampedDt);
  integrateFighter(state.p2, state.p1, i2, state.arena, clampedDt);

  const col = resolveFighterCollision(state.p1, state.p2, state);
  state.wasColliding = col.colliding;

  stepHazards(state, clampedDt);
  stepPowerups(state, clampedDt);

  const out = checkRingOut(state.p1, state.p2, state.effR);
  if (out === 'draw') {
    state.isDraw = true;
    state.roundWinner = null;
    state.phase = 'roundEnd';
    state.endT = 1.35;
    state.events.push({ type: 'draw' });
  } else if (out) {
    triggerRingOut(state, out);
  }
}
