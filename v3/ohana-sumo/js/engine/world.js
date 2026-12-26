import { getArenaDef, RING_R } from '../data/arenas.js';
import { getFighterDef } from '../data/fighters.js';
import { computeAiInput, createAiState } from './ai.js';
import {
  addKiai,
  applyShove,
  checkRingOut,
  classifyKimarite,
  DASH_CHARGE_MAX,
  executeKiaiSpecial,
  getEffMass,
  resolveFighterCollision,
} from './physics.js';

export { DASH_CHARGE_MAX };
export const TAP_SHOVE_THRESHOLD = 0.19; // seconds
const ABS_MAX_SPEED = 920; // safety ceiling preserving full knockback & 485 px/s dodge bursts

function makeFighter(slot, id, x, y, facing, initialKiai = 0) {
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
    shoveCdMax: def.shoveCd || 0.48,
    dodgeCdMax: def.dodgeCd,
    x,
    y,
    prevX: x,
    prevY: y,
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
    hatakikomiTagged: false,
    dashCd: 0,
    shoveCd: 0,
    shoveAnim: 0,
    dodgeCd: 0,
    dodgeIframes: 0,
    staggerT: 0,
    snackT: 0,
    megaTimer: 0,
    turboTimer: 0,
    kiai: initialKiai,
    specialFlashT: 0,
    lastTech: null,
    lastTechT: 0,
    ritualPose: null,
    ritualT: 0,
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
    tideAnnounced: false,
    hitStop: 0,
    slowMoT: 0,
    endT: 0,
    pendingOut: null,
    roundWinner: null,
    matchWinner: null,
    lastKimarite: null,
    isDraw: false,
    shakeT: 0,
    shakeMag: 0,
    wasColliding: false,
    crowdJumpT: 0,
    hazardTimer: arena.hazardInterval ? arena.hazardInterval * 0.7 : 0,
    hazardTelegraph: 0,
    hazardX: 0,
    hazardY: 0,
    hazardAngle: 0,
    powerupTimer: 6.5,
    powerup: null,
    particles: [],
    shockwaves: [],
    callouts: [],
    confetti: [],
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
  state.tideAnnounced = false;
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
  // Underdog starts comeback round with +25 Kiai fighting spirit
  const p1Kiai = state.wins.p1 < state.wins.p2 ? 25 : 0;
  const p2Kiai = state.wins.p2 < state.wins.p1 ? 25 : 0;
  state.p1 = makeFighter('p1', state.p1.id, -RING_R * 0.48, 0, 0, p1Kiai);
  state.p2 = makeFighter('p2', state.p2.id, RING_R * 0.48, 0, Math.PI, p2Kiai);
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

function spawnSaltArc(state, f) {
  const dir = f.slot === 'p1' ? 1 : -1;
  for (let i = 0; i < 14; i++) {
    const ang = (dir > 0 ? -0.55 : Math.PI + 0.55) + (Math.random() - 0.5) * 0.65;
    const spd = 115 + Math.random() * 110;
    state.particles.push({
      x: f.x + dir * f.r * 0.4,
      y: f.y - 6,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 45,
      size: 2.2 + Math.random() * 2.2,
      color: '#f8fafc',
      life: 0.48 + Math.random() * 0.25,
      maxLife: 0.75,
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
  f.specialFlashT = Math.max(0, (f.specialFlashT || 0) - dt);
  if (f.lastTechT > 0) {
    f.lastTechT = Math.max(0, f.lastTechT - dt);
    if (f.lastTechT === 0) f.lastTech = null;
  }

  // Passive Kiai spirit buildup during active bout
  if (state.phase === 'round') {
    addKiai(f, dt * 4.2, state);
  }

  if (f.snackT > 0) {
    f.snackT = Math.max(0, f.snackT - dt);
    if (f.snackT === 0) {
      f.dashCd = Math.max(0, f.dashCd - 0.8);
      addKiai(f, 18, state);
      spawnBurst(state, f.x, f.y, '#4ade80', 8, 90);
    }
  }

  // Ghost trail update
  for (let i = f.ghostTrail.length - 1; i >= 0; i--) {
    f.ghostTrail[i].life -= dt;
    if (f.ghostTrail[i].life <= 0) f.ghostTrail.splice(i, 1);
  }

  // Signature Kiai Special trigger
  if (inp.specialPressed && f.kiai >= 100 && !f.dashing && f.staggerT <= 0) {
    executeKiaiSpecial(f, opp, state);
  }

  // Dodge sidestep (also cancels active dash charge as a feint!)
  if (inp.dodgePressed && f.dodgeCd <= 0 && f.staggerT <= 0 && !f.dashing) {
    f.dodgeCd = f.dodgeCdMax * (f.turboTimer > 0 ? 0.65 : 1);
    f.dodgeIframes = 0.24;
    let dx = inp.mx || 0;
    let dy = inp.my || 0;
    const dl = Math.hypot(dx, dy);
    if (dl < 0.1) {
      // Sidestep perpendicular toward safer side of the ring
      const ox = opp.x - f.x;
      const oy = opp.y - f.y;
      const ol = Math.hypot(ox, oy) || 1;
      const p1x = -oy / ol;
      const p1y = ox / ol;
      const r1 = Math.hypot(f.x + p1x * 80, f.y + p1y * 80);
      const r2 = Math.hypot(f.x - p1x * 80, f.y - p1y * 80);
      dx = r1 <= r2 ? p1x : -p1x;
      dy = r1 <= r2 ? p1y : -p1y;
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
      f.hatakikomiTagged = false;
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
    f.actionWasHeld = Boolean(inp.actionHeld);
    return;
  }

  const held = Boolean(inp.actionHeld);
  // Allow responsive tap-shove even while dashCd > 0 on fresh button press!
  if (held && !f.actionWasHeld && f.dashCd > 0) {
    applyShove(f, opp, state);
  } else if (held && f.dashCd <= 0) {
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
      f.hatakikomiTagged = false;
      f.dashCd = f.turboTimer > 0 ? 0.95 : 1.45;
      state.events.push({ type: 'dash', x: f.x, y: f.y, power });
      spawnBurst(state, f.x, f.y, '#fef08a', 9, 130);
    }
  }
  f.actionWasHeld = held;
}

function integrateFighter(f, opp, inp, arena, effR, dt) {
  f.prevX = f.x;
  f.prevY = f.y;

  const turboMult = f.turboTimer > 0 ? 1.24 : 1.0;
  const accel = f.accel * arena.accelMult * turboMult;
  const walkMaxSpd = f.maxSpeed * turboMult;

  // Cap ONLY self-propelled walk acceleration to walkMaxSpd so knockback & dodge bursts aren't truncated!
  if (!f.dashing && f.staggerT <= 0 && f.snackT <= 0 && f.dodgeIframes <= 0) {
    const moveScale = f.charging ? 0.24 : 1.0;
    let mx = Number(inp.mx || 0);
    let my = Number(inp.my || 0);
    const len = Math.hypot(mx, my);
    if (len > 1) { mx /= len; my /= len; }
    if (len > 0.001) {
      const beforeSpd = Math.hypot(f.vx, f.vy);
      const nextVx = f.vx + mx * accel * moveScale * dt;
      const nextVy = f.vy + my * accel * moveScale * dt;
      const afterSpd = Math.hypot(nextVx, nextVy);
      const walkCap = walkMaxSpd * (f.charging ? 0.55 : 1.0);

      if (beforeSpd <= walkCap) {
        if (afterSpd <= walkCap) {
          f.vx = nextVx;
          f.vy = nextVy;
        } else {
          f.vx = (nextVx / afterSpd) * walkCap;
          f.vy = (nextVy / afterSpd) * walkCap;
        }
      } else if (afterSpd <= beforeSpd) {
        // Player is actively braking / DI-recovering inward against knockback!
        f.vx = nextVx;
        f.vy = nextVy;
      } else {
        // Steer without adding speed above existing knockback magnitude
        f.vx = (nextVx / afterSpd) * beforeSpd;
        f.vy = (nextVy / afterSpd) * beforeSpd;
      }
    }
  }

  // Frame-rate independent damping converted from 60fps friction constant
  const damp = Math.pow(f.dashing ? 0.96 : arena.friction, dt * 60);
  f.vx *= damp;
  f.vy *= damp;

  // Tawara straw-rope heel bracing against gentle nudges right at the ring edge
  const rPos = Math.hypot(f.x, f.y);
  if (!f.dashing && f.staggerT <= 0 && rPos > effR - 12 && rPos < effR + 8 && rPos > 1) {
    const rx = f.x / rPos;
    const ry = f.y / rPos;
    const outV = f.vx * rx + f.vy * ry;
    if (outV > 0 && outV < 185) {
      const bracedOutV = outV * Math.pow(0.76, dt * 60);
      f.vx += rx * (bracedOutV - outV);
      f.vy += ry * (bracedOutV - outV);
    }
  }

  const spd = Math.hypot(f.vx, f.vy);
  if (spd > ABS_MAX_SPEED) {
    f.vx = (f.vx / spd) * ABS_MAX_SPEED;
    f.vy = (f.vy / spd) * ABS_MAX_SPEED;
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
      state.hazardTimer = arena.hazardInterval;
      state.shakeT = Math.max(state.shakeT, 0.28);
      state.shakeMag = Math.max(state.shakeMag, 9);

      if (arena.hazardType === 'vents') {
        state.events.push({ type: 'ventBlast', kind: 'vents' });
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
        state.events.push({ type: 'ventBlast', kind: 'pulse' });
        spawnShockwave(state, 0, 0, '#22d3ee', 200, 0.5);
        for (const f of [state.p1, state.p2]) {
          const d = Math.hypot(f.x, f.y) || 1;
          if (d < 195 && f.dodgeIframes <= 0) {
            const force = 260 / getEffMass(f);
            f.vx += (f.x / d) * force;
            f.vy += (f.y / d) * force;
          }
        }
      } else if (arena.hazardType === 'wave') {
        state.events.push({ type: 'ventBlast', kind: 'wave' });
        const wx = Math.cos(state.hazardAngle);
        const wy = Math.sin(state.hazardAngle);
        spawnShockwave(state, -wx * state.effR * 0.45, -wy * state.effR * 0.45, '#38bdf8', 180, 0.48);
        spawnBurst(state, 0, 0, '#bae6fd', 16, 185);
        for (const f of [state.p1, state.p2]) {
          if (f.dodgeIframes <= 0) {
            const force = 235 / getEffMass(f);
            f.vx += wx * force;
            f.vy += wy * force;
          }
        }
      } else if (arena.hazardType === 'geyser') {
        state.events.push({ type: 'ventBlast', kind: 'geyser' });
        const gx = state.hazardX;
        const gy = state.hazardY;
        spawnShockwave(state, gx, gy, '#7dd3fc', 135, 0.44);
        spawnBurst(state, gx, gy, '#e0f2fe', 16, 200);
        for (const f of [state.p1, state.p2]) {
          const dx = f.x - gx;
          const dy = f.y - gy;
          const d = Math.hypot(dx, dy);
          if (d < 135 && f.dodgeIframes <= 0) {
            const nx = d > 0.01 ? dx / d : 1;
            const ny = d > 0.01 ? dy / d : 0;
            const force = (310 * (1 - d / 155)) / getEffMass(f);
            f.vx += nx * force;
            f.vy += ny * force;
          }
        }
      }
    }
    return;
  }

  state.hazardTimer -= dt;
  if (state.hazardTimer <= 0) {
    state.hazardTelegraph = 1.25;
    if (arena.hazardType === 'wave') {
      // Sweep horizontally or diagonally from ocean side
      state.hazardAngle = (Math.random() < 0.5 ? 0 : Math.PI) + (Math.random() - 0.5) * 0.6;
    } else if (arena.hazardType === 'geyser') {
      const ang = Math.random() * Math.PI * 2;
      const rad = state.effR * (0.15 + Math.random() * 0.38);
      state.hazardX = Math.cos(ang) * rad;
      state.hazardY = Math.sin(ang) * rad;
    }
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
      addKiai(f, 20, state);
      // Reuben's gourmand passive: +25% buff duration!
      const buffDur = f.id === 'reuben' ? 7.5 : 6.0;
      state.events.push({ type: 'pickup', kind, x: px, y: py });
      if (kind === 'mega') {
        f.megaTimer = buffDur;
        spawnBurst(state, px, py, '#facc15', 14, 150);
      } else if (kind === 'turbo') {
        f.turboTimer = buffDur;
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
  const winner = outSlot === 'p1' ? state.p2 : state.p1;
  const winnerSlot = outSlot === 'p1' ? 'p2' : 'p1';
  const d = Math.hypot(loser.x, loser.y) || 1;
  loser.tumbling = true;
  loser.tumbleVX = (loser.x / d) * 180 + loser.vx * 0.25;
  loser.tumbleVY = (loser.y / d) * 180 + loser.vy * 0.25;
  loser.tumbleSpin = (Math.random() < 0.5 ? -1 : 1) * 10;
  state.pendingOut = winnerSlot;
  state.lastKimarite = classifyKimarite(winner, loser, state.effR);
  state.phase = 'slowmo';
  state.slowMoT = 0.68;
  state.shakeT = 0.32;
  state.shakeMag = 14;
  spawnBurst(state, loser.x, loser.y, state.arena.ropeLight, 20, 210);
  state.events.push({ type: 'ringOut', x: loser.x, y: loser.y, kimarite: state.lastKimarite });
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

  if (state.phase === 'matchEnd') {
    // Keep victory confetti & crowd celebration alive behind modal!
    state.crowdJumpT = 1.0;
    return;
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
    integrateFighter(state.p1, state.p2, a1, state.arena, state.effR, clampedDt);
    integrateFighter(state.p2, state.p1, a2, state.arena, state.effR, clampedDt);
    resolveFighterCollision(state.p1, state.p2, state, clampedDt);
    if (checkRingOut(state.p1, state.p2, state.effR)) {
      state.p1 = makeFighter('p1', state.p1.id, -RING_R * 0.45, 0, 0);
      state.p2 = makeFighter('p2', state.p2.id, RING_R * 0.45, 0, Math.PI);
    }
    // Discard events during title demo so SFX never leak
    state.events.length = 0;
    return;
  }

  if (state.phase === 'count') {
    state.countT += clampedDt;
    const stage = Math.floor(state.countT / 0.65);
    const stageFrac = (state.countT % 0.65) / 0.65;
    // Animate traditional 3-beat pre-bout Sumo ritual: Shio-maki (salt), Shiko (stomp), Sonkyo (crouch)
    for (const f of [state.p1, state.p2]) {
      f.ritualPose = stage === 0 ? 'salt' : stage === 1 ? 'shiko' : stage === 2 ? 'crouch' : null;
      f.ritualT = stageFrac;
    }
    if (stage !== state.lastCountStage) {
      state.lastCountStage = stage;
      if (stage === 0) {
        spawnSaltArc(state, state.p1);
        spawnSaltArc(state, state.p2);
        state.events.push({ type: 'salt' });
        state.events.push({ type: 'count', n: 3 });
      } else if (stage === 1) {
        spawnShockwave(state, state.p1.x, state.p1.y, 'rgba(255,255,255,0.45)', 46, 0.28);
        spawnShockwave(state, state.p2.x, state.p2.y, 'rgba(255,255,255,0.45)', 46, 0.28);
        state.events.push({ type: 'count', n: 2 });
      } else if (stage === 2) {
        state.events.push({ type: 'count', n: 1 });
      } else {
        state.events.push({ type: 'hajime' });
      }
    }
    if (state.countT >= 2.35) {
      state.p1.ritualPose = null;
      state.p2.ritualPose = null;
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
        state.events.push({ type: 'matchEnd', winnerSlot, kimarite: state.lastKimarite });
      } else {
        state.phase = 'roundEnd';
        state.endT = 1.55;
        state.events.push({ type: 'roundEnd', winnerSlot, kimarite: state.lastKimarite });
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
    if (!state.tideAnnounced) {
      state.tideAnnounced = true;
      state.events.push({ type: 'tideStart' });
    }
    state.shrinking = true;
    state.effR = Math.max(RING_R * 0.45, state.effR - RING_R * state.arena.shrinkRate * clampedDt);
  }

  const i1 = input1;
  const i2 = state.mode === 'versus'
    ? (input2 || {})
    : computeAiInput(state.p2, state.p1, state, clampedDt);

  updateFighterAction(state.p1, state.p2, i1, state, clampedDt);
  updateFighterAction(state.p2, state.p1, i2, state, clampedDt);
  integrateFighter(state.p1, state.p2, i1, state.arena, state.effR, clampedDt);
  integrateFighter(state.p2, state.p1, i2, state.arena, state.effR, clampedDt);

  const col = resolveFighterCollision(state.p1, state.p2, state, clampedDt);
  state.wasColliding = col.colliding;

  stepHazards(state, clampedDt);
  stepPowerups(state, clampedDt);

  const out = checkRingOut(state.p1, state.p2, state.effR);
  if (out === 'draw') {
    state.isDraw = true;
    state.roundWinner = null;
    state.lastKimarite = null;
    state.phase = 'roundEnd';
    state.endT = 1.55;
    state.events.push({ type: 'draw' });
  } else if (out) {
    triggerRingOut(state, out);
  }
}
