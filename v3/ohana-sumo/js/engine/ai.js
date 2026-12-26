const DIFF_CFG = {
  easy:        { thinkCd: 0.34, noise: 60, dashProb: 0.009, dodgeProb: 0.08, specialProb: 0.025, shoveRange: 72, edgeSafe: 0.66 },
  normal:      { thinkCd: 0.18, noise: 32, dashProb: 0.017, dodgeProb: 0.28, specialProb: 0.075, shoveRange: 84, edgeSafe: 0.72 },
  grandmaster: { thinkCd: 0.09, noise: 10, dashProb: 0.026, dodgeProb: 0.58, specialProb: 0.180, shoveRange: 92, edgeSafe: 0.78 },
};

export function createAiState() {
  return {
    thinkTimer: 0,
    noiseX: 0,
    noiseY: 0,
    chargeHold: 0,
    chargeTarget: 0.55,
    snackCooldown: 5.5 + Math.random() * 4,
  };
}

export function computeAiInput(ai, opp, state, dt) {
  const cfg = DIFF_CFG[state.difficulty] || DIFF_CFG.normal;
  const mem = ai.ai;
  mem.thinkTimer -= dt;

  if (mem.thinkTimer <= 0) {
    mem.thinkTimer = cfg.thinkCd * (0.8 + Math.random() * 0.4);
    mem.noiseX = (Math.random() - 0.5) * 2 * cfg.noise;
    mem.noiseY = (Math.random() - 0.5) * 2 * cfg.noise;
  }

  // Reuben's iconic telegraphed sandwich break (only when safe away from edge & opponent)
  if (ai.id === 'reuben' && !ai.dashing && !ai.charging && ai.staggerT <= 0) {
    if (ai.snackT > 0) {
      return { mx: 0, my: 0, actionHeld: false, dodgePressed: false };
    }
    mem.snackCooldown -= dt;
    const distCheck = Math.hypot(opp.x - ai.x, opp.y - ai.y);
    if (mem.snackCooldown <= 0 && Math.hypot(ai.x, ai.y) < state.effR * 0.6 && distCheck > 125 && state.hazardTelegraph <= 0) {
      ai.snackT = 0.85;
      mem.snackCooldown = 9.0 + Math.random() * 6;
      return { mx: 0, my: 0, actionHeld: false, dodgePressed: false };
    }
  }

  const toOppX = opp.x - ai.x;
  const toOppY = opp.y - ai.y;
  const distOpp = Math.hypot(toOppX, toOppY) || 0.001;
  const ux = toOppX / distOpp;
  const uy = toOppY / distOpp;
  const aiR = Math.hypot(ai.x, ai.y);
  const oppR = Math.hypot(opp.x, opp.y) || 0.001;

  // Dodge incoming charged dash OR imminent hazard blast!
  let dodgePressed = false;
  if (opp.dashing && distOpp < 155 && ai.dodgeCd <= 0 && Math.random() < cfg.dodgeProb * dt * 12) {
    dodgePressed = true;
  } else if (
    state.hazardTelegraph > 0 &&
    state.hazardTelegraph < 0.2 &&
    ai.dodgeCd <= 0 &&
    state.difficulty !== 'easy'
  ) {
    const ht = state.arena.hazardType;
    if (
      (ht === 'pulse' && aiR < 150) ||
      (ht === 'geyser' && Math.hypot(ai.x - state.hazardX, ai.y - state.hazardY) < 125) ||
      (ht === 'wave' && aiR > state.effR * 0.52)
    ) {
      dodgePressed = true;
    }
  }

  // Center-line flanking: drive opp outward from (0,0)
  const aimX = opp.x + (opp.x / oppR) * Math.min(34, oppR * 0.14) + mem.noiseX;
  const aimY = opp.y + (opp.y / oppR) * Math.min(34, oppR * 0.14) + mem.noiseY;
  let mx = aimX - ai.x;
  let my = aimY - ai.y;
  const mLen = Math.hypot(mx, my) || 1;
  mx /= mLen;
  my /= mLen;

  // Grab nearby power-up if safe
  if (state.powerup && aiR < state.effR * 0.78) {
    const pd = Math.hypot(state.powerup.x - ai.x, state.powerup.y - ai.y);
    if (pd < distOpp * 0.85 && pd < 170) {
      mx = (state.powerup.x - ai.x) / (pd || 1);
      my = (state.powerup.y - ai.y) / (pd || 1);
    }
  }

  // Evade telegraphed arena hazards
  if (state.hazardTelegraph > 0 && state.arena.hazardType) {
    const ht = state.arena.hazardType;
    if (ht === 'vents' && state.arena.ventPositions) {
      for (const v of state.arena.ventPositions) {
        const dx = ai.x - v.x;
        const dy = ai.y - v.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < 130) {
          mx += (dx / d) * 1.35;
          my += (dy / d) * 1.35;
        }
      }
    } else if (ht === 'geyser') {
      const dx = ai.x - state.hazardX;
      const dy = ai.y - state.hazardY;
      const d = Math.hypot(dx, dy) || 1;
      if (d < 138) {
        mx += (dx / d) * 1.35;
        my += (dy / d) * 1.35;
      }
    } else if (ht === 'wave') {
      mx -= Math.cos(state.hazardAngle) * 0.85;
      my -= Math.sin(state.hazardAngle) * 0.85;
    } else if (ht === 'pulse' && aiR < 90 && aiR > 4) {
      // Step slightly away from the core without approaching the rope
      mx += (ai.x / aiR) * 0.55;
      my += (ai.y / aiR) * 0.55;
    }
    const hLen = Math.hypot(mx, my) || 1;
    mx /= hLen;
    my /= hLen;
  }

  // Edge safety recovery vector
  if (aiR > state.effR * cfg.edgeSafe) {
    const backX = -ai.x / (aiR || 1);
    const backY = -ai.y / (aiR || 1);
    const blend = Math.min(0.9, (aiR / state.effR - cfg.edgeSafe) * 3.1);
    mx = mx * (1 - blend) + backX * blend;
    my = my * (1 - blend) + backY * blend;
  }

  // Inward-safe sidestep perpendicular selection when dodging
  if (dodgePressed) {
    const refSpd = Math.hypot(opp.vx, opp.vy);
    const rx = refSpd > 25 ? opp.vx / refSpd : ux;
    const ry = refSpd > 25 ? opp.vy / refSpd : uy;
    const n1x = -ry;
    const n1y = rx;
    const n2x = ry;
    const n2y = -rx;
    const r1 = Math.hypot(ai.x + n1x * 95, ai.y + n1y * 95);
    const r2 = Math.hypot(ai.x + n2x * 95, ai.y + n2y * 95);
    mx = r1 <= r2 ? n1x : n2x;
    my = r1 <= r2 ? n1y : n2y;
  }

  // Trigger Signature Kiai Special when charged & opponent is within blast radius!
  let specialPressed = false;
  if (
    (ai.kiai || 0) >= 100 &&
    !ai.dashing &&
    ai.staggerT <= 0 &&
    distOpp < 148 &&
    Math.random() < cfg.specialProb * (dt * 60)
  ) {
    specialPressed = true;
    mem.chargeHold = 0;
  }

  // Check if a forward dash from here would overshoot dangerously near/off the rope!
  const predDashX = ai.x + ux * 175;
  const predDashY = ai.y + uy * 175;
  const dashSafe = Math.hypot(predDashX, predDashY) < state.effR * 0.88 || distOpp < 86;

  // Action: hold to charge dash, abort if trajectory becomes unsafe, or tap shove in clinch
  let actionHeld = false;
  if (mem.chargeHold > 0) {
    mem.chargeHold -= dt;
    // Abort dash charge early if opponent sidestepped near the edge so AI never self-rings-out!
    const alignDot = ai.charging ? (ai.chargeDirX * ux + ai.chargeDirY * uy) : 1;
    if (!dashSafe || (alignDot < 0.45 && aiR > state.effR * 0.55)) {
      mem.chargeHold = 0;
      actionHeld = false;
    } else {
      actionHeld = mem.chargeHold > 0;
    }
  } else if (distOpp < cfg.shoveRange && ai.shoveCd <= 0 && !ai.dashing) {
    const finalLen = Math.hypot(mx, my) || 1;
    return {
      mx: mx / finalLen,
      my: my / finalLen,
      actionHeld: false,
      shovePressed: true,
      dodgePressed,
      specialPressed,
    };
  } else if (
    dashSafe &&
    ai.dashCd <= 0 &&
    !ai.dashing &&
    ai.staggerT <= 0 &&
    distOpp < 210 &&
    distOpp > 68 &&
    aiR < state.effR * 0.72 &&
    (opp.staggerT > 0 || Math.random() < cfg.dashProb * (dt * 60))
  ) {
    mem.chargeTarget = 0.35 + Math.random() * 0.45;
    mem.chargeHold = mem.chargeTarget;
    actionHeld = true;
  }

  const finalLen = Math.hypot(mx, my) || 1;
  return {
    mx: mx / finalLen,
    my: my / finalLen,
    actionHeld,
    dodgePressed,
    specialPressed,
  };
}
