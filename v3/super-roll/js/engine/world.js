import { distToSegmentSq, expTrackLinear } from '../../../shared/engine.js';
import {
  GROUND_Y,
  cloneLevel,
  createEndlessLevel,
  extendEndlessLevel,
  getSkin,
} from '../data/levels.js';
import {
  AIR_ACCEL,
  BALL_R,
  BUFFER_TIME,
  COYOTE_TIME,
  DOUBLE_JUMP_V,
  GRAVITY,
  GROUND_ACCEL,
  JUMP_V,
  MAGNET_ORB_TIME,
  MAX_FALL,
  MAX_SPEED,
  SLAM_V,
  TURBO_SPEED,
  resolvePlatforms,
  updateMovingPlatforms,
} from './physics.js';

export function createWorld(levelIdx = 0, options = {}) {
  const endless = Boolean(options.endless);
  const seed = options.seed ?? 2027;
  const level = endless ? createEndlessLevel(seed) : cloneLevel(levelIdx);
  const cp0 = level.checkpoints[0];
  return {
    levelIdx,
    level,
    endless,
    seed,
    mode: options.mode || 'play', // 'title' | 'play' | 'complete' | 'champion' | 'endlessOver'
    skin: options.skin || 'stitch',
    time: 0,
    runTime: 0,
    score: 0,
    maxX: level.startX,
    distanceM: 0,
    ringsHit: 0,
    bonusRings: 0,
    combo: 0,
    maxCombo: 0,
    comboTimer: 0,
    cam: { x: 0, y: 0, prevTargetX: 0, prevTargetY: 0, initialized: false },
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
      dashMaxCd: 1.4,
      turboTimer: 0,
      slamming: false,
      aeroCurl: false,
      magnetTimer: 0,
      hearts: 3,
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
    const a = (Math.PI * 2 * i) / count + ((i * 1.618) % 0.5);
    const spd = speed * (0.45 + ((i * 0.37) % 0.75));
    state.particles.push({
      x, y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd - 40,
      color,
      size: 3 + (i % 4) * 0.9,
      life: 0.45 + (i % 3) * 0.12,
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
    b.slamming = false;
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
    b.slamming = false;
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
  const sk = getSkin(state.skin);
  const d = dir !== 0 ? Math.sign(dir) : (b.vx >= -10 ? 1 : -1);
  b.vx = d * 680 * (sk.speedMult || 1);
  b.slamming = false;
  b.turboTimer = 0.38;
  const cd = 1.4 * (sk.dashCdMult || 1);
  b.dashMaxCd = cd;
  b.dashCd = cd;
  spawnShockwave(state, b.x, b.y, '#facc15', 56);
  spawnCallout(state, b.x, b.y - 42, 'dashCallout', '#facc15');
  state.events.push({ type: 'dash' });
  return true;
}

export function triggerSlam(state) {
  const b = state.ball;
  if (b.grounded || b.slamming) return false;
  b.slamming = true;
  b.vx *= 0.65;
  b.vy = Math.max(b.vy, SLAM_V);
  b.squash = -0.32;
  spawnShockwave(state, b.x, b.y, '#fb923c', 52);
  spawnCallout(state, b.x, b.y - 36, 'slamCallout', '#fb923c');
  state.events.push({ type: 'slam' });
  return true;
}

function findSafeEndlessPlatform(state, xRef) {
  let best = state.level.platforms[0];
  let bestDist = Infinity;
  for (const p of state.level.platforms) {
    if (p.kind === 'bounce' || p.kind === 'boost') continue;
    const center = p.x + p.w * 0.5;
    const d = Math.abs(center - xRef);
    if (p.x <= xRef + 140 && d < bestDist) {
      best = p;
      bestDist = d;
    }
  }
  return best || state.level.platforms[0];
}

export function respawnAtCheckpoint(state) {
  const b = state.ball;
  state.combo = 0;
  state.events.push({ type: 'fall' });

  if (state.endless) {
    b.hearts -= 1;
    if (b.hearts <= 0) {
      state.mode = 'endlessOver';
      state.events.push({
        type: 'endlessOver',
        score: state.score,
        distanceM: state.distanceM,
        ringsHit: state.ringsHit,
        maxCombo: state.maxCombo,
      });
      return;
    }
    // Restore crumbled tiles & Drone Rescue onto nearest safe platform
    for (const p of state.level.platforms) {
      if (p.kind === 'crumble') {
        p.crumbleState = 'solid';
        p.crumbleTimer = 0;
      }
    }
    const safe = findSafeEndlessPlatform(state, b.x);
    b.x = safe.x + safe.w * 0.5;
    b.y = safe.y + Math.min(0, safe.slopeDy || 0) - BALL_R - 4;
    b.vx = 0; b.vy = 0;
    b.grounded = false;
    b.doubleJumpReady = true;
    b.slamming = false;
    b.turboTimer = 0;
    b.dashCd = 0;
    state.respawnFade = 0.48;
    state.events.push({ type: 'respawn' });
    spawnCallout(state, b.x, b.y - 48, 'droneCallout', '#38bdf8');
    return;
  }

  for (const p of state.level.platforms) {
    if (p.kind === 'crumble') {
      p.crumbleState = 'solid';
      p.crumbleTimer = 0;
    }
  }
  b.x = b.checkpoint.x;
  b.y = b.checkpoint.y - BALL_R - 2;
  b.vx = 0; b.vy = 0;
  b.grounded = false;
  b.doubleJumpReady = true;
  b.slamming = false;
  b.turboTimer = 0;
  state.respawnFade = 0.6;
  spawnCallout(state, b.x, b.y - 48, 'respawnCallout', '#f8fafc');
}

function streamEndlessWorld(state, viewW) {
  if (!state.endless) return;
  const b = state.ball;
  if (state.level.rightEdge - b.x < Math.max(2200, viewW * 2)) {
    extendEndlessLevel(state.level, 10);
  }
  const cullX = state.cam.x - 900;
  if (state.level.platforms.length > 28) {
    state.level.platforms = state.level.platforms.filter((p) => p.x + p.w > cullX);
  }
  if (state.level.rings.length > 36) {
    state.level.rings = state.level.rings.filter((r) => r.x > cullX);
  }
  if (state.level.orbs && state.level.orbs.length > 20) {
    state.level.orbs = state.level.orbs.filter((o) => !o.collected && o.x > cullX);
  }
  if (state.level.bumpers && state.level.bumpers.length > 18) {
    state.level.bumpers = state.level.bumpers.filter((bm) => bm.x > cullX);
  }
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
  if (state.level.bumpers) {
    for (const bm of state.level.bumpers) {
      if (bm.hitFlash > 0) bm.hitFlash = Math.max(0, bm.hitFlash - cdt * 4);
    }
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
  const sk = getSkin(state.skin);

  b.dashCd = Math.max(0, b.dashCd - cdt);
  b.turboTimer = Math.max(0, b.turboTimer - cdt);
  b.magnetTimer = Math.max(0, b.magnetTimer - cdt);
  b.squash += (0 - b.squash) * (1 - Math.exp(-12 * cdt));
  if (state.comboTimer > 0) {
    state.comboTimer = Math.max(0, state.comboTimer - cdt);
    if (state.comboTimer === 0) state.combo = 0;
  }

  for (let i = b.afterimages.length - 1; i >= 0; i--) {
    b.afterimages[i].life -= cdt;
    if (b.afterimages[i].life <= 0) b.afterimages.splice(i, 1);
  }
  if (b.turboTimer > 0 || b.slamming || Math.abs(b.vx) > 520) {
    b.afterimages.push({ x: b.x, y: b.y, life: 0.22, maxLife: 0.22, slam: b.slamming });
  }

  // Update moving & crumbling platforms before ball resolution
  updateMovingPlatforms(state.level.platforms, state.time, cdt);

  const steer = Math.max(-1, Math.min(1, Number(input.steer || 0)));
  const speedMult = sk.speedMult || 1;
  const maxSpd = (b.turboTimer > 0 ? TURBO_SPEED : MAX_SPEED) * speedMult;
  const accel = (b.grounded ? GROUND_ACCEL : AIR_ACCEL) * speedMult;
  b.aeroCurl = Boolean(b.grounded && input.crouchHeld);

  if (Math.abs(steer) > 0.05) {
    b.vx += steer * accel * cdt;
  } else if (b.grounded) {
    b.vx *= Math.exp((b.aeroCurl ? -1.4 : -4.8) * cdt);
  } else {
    b.vx *= Math.exp(-0.9 * cdt);
  }
  if (Math.abs(b.vx) > maxSpd) {
    b.vx = Math.sign(b.vx) * (b.vx * Math.sign(b.vx) - (b.vx * Math.sign(b.vx) - maxSpd) * (1 - Math.exp(-4 * cdt)));
  }

  const effGrav = GRAVITY * (sk.gravMult || 1);
  if (!input.jumpHeld && b.vy < -280) {
    b.vy += effGrav * 0.9 * cdt;
  }
  b.vy = Math.min(b.slamming ? SLAM_V * 1.08 : MAX_FALL, b.vy + effGrav * cdt);

  const wasGrounded = b.grounded;
  const prevX = b.x;
  const prevY = b.y;
  const prevBottomY = b.y + BALL_R;
  b.grounded = false;
  b.x = Math.max(BALL_R, b.x + b.vx * cdt);
  b.y += b.vy * cdt;
  b.angle += (b.vx * cdt) / BALL_R;

  if (b.x > state.maxX) {
    state.maxX = b.x;
    state.distanceM = Math.max(0, Math.round((state.maxX - state.level.startX) / 24));
  }

  const eventsBefore = state.events.length;
  const col = resolvePlatforms(b, state.level.platforms, prevBottomY, cdt, state.events, {
    slopeMult: sk.slopeMult || 1,
    bounceMult: sk.bounceMult || 1,
    aeroCurl: b.aeroCurl,
    jumpHeld: Boolean(input.jumpHeld),
  });

  // Check newly emitted platform impact events for visual juice & score
  for (let i = eventsBefore; i < state.events.length; i++) {
    const ev = state.events[i];
    if (ev.type === 'slamImpact') {
      spawnShockwave(state, ev.x, ev.y, '#fb923c', 78);
      spawnParticles(state, ev.x, ev.y, '#fb923c', 16, 220);
    } else if (ev.type === 'slamVault') {
      state.score += 200;
      spawnShockwave(state, ev.x, ev.y, '#facc15', 86);
      spawnCallout(state, ev.x, ev.y - 44, 'vaultCallout', '#facc15');
    } else if (ev.type === 'boost') {
      spawnCallout(state, ev.x, ev.y - 40, 'boostCallout', '#38bdf8');
    }
  }

  const coyoteWindow = COYOTE_TIME * (sk.coyoteMult || 1);
  if (wasGrounded && !b.grounded && b.vy >= 0) b.coyoteT = coyoteWindow;
  else b.coyoteT = Math.max(0, b.coyoteT - cdt);

  if (col.landed && b.bufferT > 0) triggerJump(state);
  else b.bufferT = Math.max(0, b.bufferT - cdt);

  // Carbon v3: Wing & Magnet Power Orbs
  if (state.level.orbs) {
    for (const o of state.level.orbs) {
      if (o.collected) continue;
      if (Math.hypot(b.x - o.x, b.y - o.y) < BALL_R + o.r + 6) {
        o.collected = true;
        state.score += 150;
        if (o.kind === 'wing') {
          b.doubleJumpReady = true;
          b.dashCd = 0;
          b.slamming = false;
          if (!b.grounded && b.vy > -320) b.vy = -380;
          spawnShockwave(state, o.x, o.y, '#38bdf8', 62);
          spawnParticles(state, o.x, o.y, '#38bdf8', 14, 180);
          spawnCallout(state, o.x, o.y - 34, 'wingCallout', '#38bdf8');
        } else {
          b.magnetTimer = MAGNET_ORB_TIME;
          spawnShockwave(state, o.x, o.y, '#c084fc', 64);
          spawnParticles(state, o.x, o.y, '#c084fc', 14, 180);
          spawnCallout(state, o.x, o.y - 34, 'magnetCallout', '#c084fc');
        }
        state.events.push({ type: 'orb', kind: o.kind });
      }
    }
  }

  // Carbon v3: Jumba Pinball Bumper Orbs
  if (state.level.bumpers) {
    for (const bm of state.level.bumpers) {
      const dx = b.x - bm.x;
      const dy = b.y - bm.y;
      const dist = Math.hypot(dx, dy);
      const minDist = BALL_R + bm.r;
      if (dist < minDist) {
        const nx = dist > 0.001 ? dx / dist : 0;
        const ny = dist > 0.001 ? dy / dist : -1;
        b.x = bm.x + nx * (minDist + 2);
        b.y = bm.y + ny * (minDist + 2);
        const kick = 680 * (sk.bounceMult || 1);
        b.vx = nx * kick * 0.85 + (nx >= -0.2 ? 120 : 0);
        b.vy = Math.min(-340, ny * kick);
        b.grounded = false;
        b.doubleJumpReady = true;
        b.slamming = false;
        b.squash = 0.34;
        bm.hitFlash = 1.0;
        state.score += 150;
        spawnShockwave(state, bm.x, bm.y, '#f472b6', 68);
        spawnParticles(state, bm.x, bm.y, '#f472b6', 14, 210);
        spawnCallout(state, bm.x, bm.y - 36, 'bumperCallout', '#f472b6');
        state.events.push({ type: 'bumper' });
      }
    }
  }

  // Moving rings, Magnetic Pull & Continuous Swept Segment Pickup
  const magnetR = Math.max(sk.ringMagnetR || 0, b.magnetTimer > 0 ? 155 : 0);
  const hitRadius = BALL_R * 0.72 + (sk.ringTolBonus || 0) + (b.slamming ? 14 : 0);

  for (const r of state.level.rings) {
    if (r.moving) r.y = r.baseY + Math.sin(state.time * r.speed + r.phase) * r.amp;
    if (r.passed) continue;

    if (magnetR > 0) {
      const dist = Math.hypot(b.x - r.x, b.y - r.y);
      if (dist < r.r + magnetR) {
        const pull = 1 - Math.exp(-(b.magnetTimer > 0 ? 11 : 6.5) * cdt);
        r.x += (b.x - r.x) * pull;
        r.y += (b.y - r.y) * pull;
      }
    }

    const rHit = r.r + hitRadius;
    const dSq = distToSegmentSq(r.x, r.y, prevX, prevY, b.x, b.y);
    if (dSq < rHit * rHit) {
      r.passed = true;
      state.ringsHit += 1;
      state.combo += 1;
      if (state.combo > state.maxCombo) state.maxCombo = state.combo;
      state.comboTimer = 4.2;
      const pts = (r.gold ? 300 : 100) * state.combo;
      state.score += pts;
      if (r.gold) {
        state.bonusRings += 1;
        spawnParticles(state, r.x, r.y, '#facc15', 16, 200);
        spawnCallout(state, r.x, r.y - 34, 'goldRingCallout', '#facc15');
        state.events.push({ type: 'goldRing', combo: state.combo });
      } else {
        spawnParticles(state, r.x, r.y, '#38bdf8', 12, 160);
        if (state.combo >= 2) spawnCallout(state, r.x, r.y - 32, 'comboCallout', '#fde047', { n: state.combo });
        state.events.push({ type: 'ring', combo: state.combo });
      }
    }
  }

  // Checkpoints (Campaign)
  if (!state.endless) {
    for (const cp of state.level.checkpoints) {
      if (cp === b.checkpoint) continue;
      if (Math.abs(b.x - cp.x) < 42 && Math.abs(b.y - (cp.y - BALL_R)) < 48) {
        b.checkpoint = cp;
        spawnParticles(state, cp.x, cp.y - 16, '#4ade80', 12, 140);
        spawnCallout(state, cp.x, cp.y - 54, 'checkpointCallout', '#4ade80');
        state.events.push({ type: 'checkpoint' });
      }
    }
  }

  // Fall out -> respawn or Drone Rescue
  if (b.y > GROUND_Y + 380) {
    respawnAtCheckpoint(state);
    if (state.mode === 'endlessOver') return;
  }

  // Stream Endless chunks OR check Campaign Goal Portal
  if (state.endless) {
    streamEndlessWorld(state, viewW);
  } else if (state.level.goal && Math.hypot(b.x - state.level.goal.x, b.y - state.level.goal.y) < 62) {
    let stars = 1;
    if (state.ringsHit >= state.level.ringTotal && state.level.ringTotal > 0) stars += 1;
    if (state.runTime <= state.level.targetTime) stars += 1;
    state.stars = Math.min(3, stars);
    state.score += 500 + state.stars * 200;
    state.mode = state.levelIdx === 19 ? 'champion' : 'complete';
    state.events.push({
      type: state.mode,
      levelNum: state.level.n,
      stars: state.stars,
      time: state.runTime,
      score: state.score,
    });
  }

  // Exact analytical moving-target camera tracking (60Hz === 120Hz frame-rate invariant!)
  const maxCamX = Math.max(0, state.level.width - viewW);
  const targetCamX = Math.max(0, Math.min(maxCamX, b.x - viewW * 0.34 + b.vx * 0.14));
  const targetCamY = Math.max(-150, Math.min(130, b.y - viewH * 0.56));
  if (!state.cam.initialized) {
    state.cam.x = targetCamX;
    state.cam.y = targetCamY;
    state.cam.prevTargetX = targetCamX;
    state.cam.prevTargetY = targetCamY;
    state.cam.initialized = true;
  } else {
    state.cam.x = expTrackLinear(state.cam.x, state.cam.prevTargetX, targetCamX, 8, cdt);
    state.cam.y = expTrackLinear(state.cam.y, state.cam.prevTargetY, targetCamY, 8, cdt);
    state.cam.prevTargetX = targetCamX;
    state.cam.prevTargetY = targetCamY;
  }
}
