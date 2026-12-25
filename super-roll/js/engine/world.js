import { cloneLevel, GROUND_Y } from '../data/levels.js';
import {
  AIR_ACCEL,
  BALL_R,
  BUFFER_TIME,
  COYOTE_TIME,
  DOUBLE_JUMP_V,
  GRAVITY,
  GROUND_ACCEL,
  JUMP_V,
  MAX_FALL,
  MAX_SPEED,
  TURBO_SPEED,
  resolvePlatforms,
  updateMovingPlatforms,
} from './physics.js';

export function createWorld(levelIdx = 0, options = {}) {
  const level = cloneLevel(levelIdx);
  const cp0 = level.checkpoints[0];
  return {
    levelIdx,
    level,
    mode: options.mode || 'play', // 'title' | 'play' | 'complete' | 'champion'
    skin: options.skin || 'stitch',
    time: 0,
    runTime: 0,
    ringsHit: 0,
    bonusRings: 0,
    combo: 0,
    comboTimer: 0,
    cam: { x: 0, y: 0 },
    respawnFade: 0,
    stars: 0,
    ball: {
      x: level.startX,
      y: level.startY,
      vx: 0,
      vy: 0,
      angle: 0,
      grounded: false,
      coyoteT: 0,
      bufferT: 0,
      doubleJumpReady: true,
      dashCd: 0,
      turboTimer: 0,
      squash: 0,
      checkpoint: cp0,
      afterimages: [],
    },
    particles: [],
    shockwaves: [],
    callouts: [],
    events: [],
  };
}

export function drainEvents(state) {
  const ev = state.events;
  state.events = [];
  return ev;
}

export function spawnParticles(state, x, y, color, count = 12, speed = 180) {
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / count + Math.random() * 0.5;
    const spd = speed * (0.4 + Math.random() * 0.8);
    state.particles.push({
      x, y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd - 40,
      color,
      size: 3 + Math.random() * 3.5,
      life: 0.45 + Math.random() * 0.35,
      maxLife: 0.8,
    });
  }
}

export function spawnShockwave(state, x, y, color, maxR = 64) {
  state.shockwaves.push({ x, y, r: 10, maxR, color, life: 0.32, maxLife: 0.32 });
}

export function spawnCallout(state, x, y, key, color = '#fde047', vars = null) {
  state.callouts.push({ x, y, key, vars, color, life: 1.0, maxLife: 1.0 });
}

export function triggerJump(state) {
  const b = state.ball;
  if (b.grounded || b.coyoteT > 0) {
    b.vy = -JUMP_V;
    b.grounded = false;
    b.coyoteT = 0;
    b.bufferT = 0;
    b.squash = -0.22;
    state.events.push({ type: 'jump' });
    spawnParticles(state, b.x, b.y + BALL_R, '#e2e8f0', 6, 95);
    return 'jump';
  }
  if (b.doubleJumpReady) {
    b.vy = -DOUBLE_JUMP_V;
    b.doubleJumpReady = false;
    b.squash = -0.2;
    spawnShockwave(state, b.x, b.y + BALL_R * 0.4, '#38bdf8', 54);
    state.events.push({ type: 'doubleJump' });
    return 'doubleJump';
  }
  b.bufferT = BUFFER_TIME;
  return 'buffered';
}

export function triggerDash(state, dir = 0) {
  const b = state.ball;
  if (b.dashCd > 0) return false;
  const d = dir !== 0 ? Math.sign(dir) : (b.vx >= -10 ? 1 : -1);
  b.vx = d * 680;
  b.turboTimer = 0.38;
  b.dashCd = 1.4;
  spawnShockwave(state, b.x, b.y, '#facc15', 56);
  spawnCallout(state, b.x, b.y - 42, 'dashCallout', '#facc15');
  state.events.push({ type: 'dash' });
  return true;
}

export function respawnAtCheckpoint(state) {
  const b = state.ball;
  b.x = b.checkpoint.x;
  b.y = b.checkpoint.y - BALL_R - 2;
  b.vx = 0; b.vy = 0;
  b.grounded = false;
  b.doubleJumpReady = true;
  b.turboTimer = 0;
  state.combo = 0;
  state.respawnFade = 0.6;
  state.events.push({ type: 'fall' });
  spawnCallout(state, b.x, b.y - 48, 'respawnCallout', '#f8fafc');
}

export function stepWorld(state, input = {}, dt = 1 / 60, viewW = 1280, viewH = 720) {
  const cdt = Math.min(0.05, Math.max(0, dt));
  state.time += cdt;

  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.x += p.vx * cdt; p.y += p.vy * cdt; p.vy += 420 * cdt; p.life -= cdt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }
  for (let i = state.shockwaves.length - 1; i >= 0; i--) {
    const sw = state.shockwaves[i];
    sw.life -= cdt;
    sw.r = sw.maxR * (1 - Math.max(0, sw.life / sw.maxLife));
    if (sw.life <= 0) state.shockwaves.splice(i, 1);
  }
  for (let i = state.callouts.length - 1; i >= 0; i--) {
    const c = state.callouts[i];
    c.y -= 42 * cdt; c.life -= cdt;
    if (c.life <= 0) state.callouts.splice(i, 1);
  }
  state.respawnFade = Math.max(0, state.respawnFade - cdt);

  if (state.mode === 'title') {
    updateMovingPlatforms(state.level.platforms, state.time, cdt);
    state.cam.x = (state.time * 48) % Math.max(100, state.level.width - viewW * 0.5);
    state.cam.y = 0;
    return;
  }
  if (state.mode !== 'play') return;

  state.runTime += cdt;
  const b = state.ball;
  b.dashCd = Math.max(0, b.dashCd - cdt);
  b.turboTimer = Math.max(0, b.turboTimer - cdt);
  b.squash += (0 - b.squash) * (1 - Math.exp(-12 * cdt));
  if (state.comboTimer > 0) {
    state.comboTimer = Math.max(0, state.comboTimer - cdt);
    if (state.comboTimer === 0) state.combo = 0;
  }

  for (let i = b.afterimages.length - 1; i >= 0; i--) {
    b.afterimages[i].life -= cdt;
    if (b.afterimages[i].life <= 0) b.afterimages.splice(i, 1);
  }
  if (b.turboTimer > 0 || Math.abs(b.vx) > 520) {
    b.afterimages.push({ x: b.x, y: b.y, life: 0.22, maxLife: 0.22 });
  }

  // Update moving & crumbling platforms before ball resolution
  updateMovingPlatforms(state.level.platforms, state.time, cdt);

  const steer = Math.max(-1, Math.min(1, Number(input.steer || 0)));
  const maxSpd = b.turboTimer > 0 ? TURBO_SPEED : MAX_SPEED;
  const accel = b.grounded ? GROUND_ACCEL : AIR_ACCEL;

  if (Math.abs(steer) > 0.05) {
    b.vx += steer * accel * cdt;
  } else if (b.grounded) {
    b.vx *= Math.exp(-4.8 * cdt);
  } else {
    b.vx *= Math.exp(-0.9 * cdt);
  }
  if (Math.abs(b.vx) > maxSpd) {
    b.vx = Math.sign(b.vx) * (b.vx * Math.sign(b.vx) - (b.vx * Math.sign(b.vx) - maxSpd) * (1 - Math.exp(-4 * cdt)));
  }

  // Variable jump cut on early release
  if (!input.jumpHeld && b.vy < -280) {
    b.vy += GRAVITY * 0.9 * cdt;
  }
  b.vy = Math.min(MAX_FALL, b.vy + GRAVITY * cdt);

  const wasGrounded = b.grounded;
  const prevBottomY = b.y + BALL_R;
  b.grounded = false;
  b.x = Math.max(BALL_R, b.x + b.vx * cdt);
  b.y += b.vy * cdt;
  b.angle += (b.vx * cdt) / BALL_R;

  const col = resolvePlatforms(b, state.level.platforms, prevBottomY, cdt, state.events);
  if (wasGrounded && !b.grounded && b.vy >= 0) b.coyoteT = COYOTE_TIME;
  else b.coyoteT = Math.max(0, b.coyoteT - cdt);

  if (col.landed && b.bufferT > 0) triggerJump(state);
  else b.bufferT = Math.max(0, b.bufferT - cdt);

  // Moving rings & pickup check
  for (const r of state.level.rings) {
    if (r.moving) r.y = r.baseY + Math.sin(state.time * r.speed + r.phase) * r.amp;
    if (r.passed) continue;
    if (Math.hypot(b.x - r.x, b.y - r.y) < r.r + BALL_R * 0.72) {
      r.passed = true;
      state.ringsHit += 1;
      state.combo += 1;
      state.comboTimer = 4.2;
      if (r.gold) {
        state.bonusRings += 1;
        spawnParticles(state, r.x, r.y, '#facc15', 16, 200);
        spawnCallout(state, r.x, r.y - 34, 'goldRingCallout', '#facc15');
        state.events.push({ type: 'goldRing' });
      } else {
        spawnParticles(state, r.x, r.y, '#38bdf8', 12, 160);
        if (state.combo >= 2) spawnCallout(state, r.x, r.y - 32, 'comboCallout', '#fde047', { n: state.combo });
        state.events.push({ type: 'ring', combo: state.combo });
      }
    }
  }

  // Checkpoints
  for (const cp of state.level.checkpoints) {
    if (cp === b.checkpoint) continue;
    if (Math.abs(b.x - cp.x) < 42 && Math.abs(b.y - (cp.y - BALL_R)) < 48) {
      b.checkpoint = cp;
      spawnParticles(state, cp.x, cp.y - 16, '#4ade80', 12, 140);
      spawnCallout(state, cp.x, cp.y - 54, 'checkpointCallout', '#4ade80');
      state.events.push({ type: 'checkpoint' });
    }
  }

  // Fall out -> respawn
  if (b.y > GROUND_Y + 380) respawnAtCheckpoint(state);

  // Goal portal
  if (Math.hypot(b.x - state.level.goal.x, b.y - state.level.goal.y) < 62) {
    let stars = 1;
    if (state.ringsHit >= state.level.ringTotal && state.level.ringTotal > 0) stars += 1;
    if (state.runTime <= state.level.targetTime) stars += 1;
    state.stars = Math.min(3, stars);
    state.mode = state.levelIdx === 19 ? 'champion' : 'complete';
    state.events.push({ type: state.mode, levelNum: state.level.n, stars: state.stars, time: state.runTime });
  }

  // Smooth camera follow with look-ahead
  const targetCamX = Math.max(0, Math.min(Math.max(0, state.level.width - viewW), b.x - viewW * 0.34 + b.vx * 0.14));
  const targetCamY = Math.max(-150, Math.min(130, b.y - viewH * 0.56));
  const lerp = 1 - Math.exp(-8 * cdt);
  state.cam.x += (targetCamX - state.cam.x) * lerp;
  state.cam.y += (targetCamY - state.cam.y) * lerp;
}
