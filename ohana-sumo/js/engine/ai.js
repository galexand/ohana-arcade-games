const DIFF_CFG = {
  easy:        { thinkCd: 0.34, noise: 62, dashProb: 0.009, dodgeProb: 0.06, shoveRange: 72, edgeSafe: 0.66 },
  normal:      { thinkCd: 0.18, noise: 34, dashProb: 0.017, dodgeProb: 0.24, shoveRange: 84, edgeSafe: 0.72 },
  grandmaster: { thinkCd: 0.09, noise: 12, dashProb: 0.026, dodgeProb: 0.52, shoveRange: 92, edgeSafe: 0.78 },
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

  // Reuben's iconic telegraphed sandwich break
  if (ai.id === 'reuben' && !ai.dashing && !ai.charging && ai.staggerT <= 0) {
    if (ai.snackT > 0) {
      return { mx: 0, my: 0, actionHeld: false, dodgePressed: false };
    }
    mem.snackCooldown -= dt;
    if (mem.snackCooldown <= 0 && Math.hypot(ai.x, ai.y) < state.effR * 0.65) {
      ai.snackT = 0.85;
      mem.snackCooldown = 9.0 + Math.random() * 6;
      return { mx: 0, my: 0, actionHeld: false, dodgePressed: false };
    }
  }

  const distOpp = Math.hypot(opp.x - ai.x, opp.y - ai.y) || 0.001;
  const aiR = Math.hypot(ai.x, ai.y);
  const oppR = Math.hypot(opp.x, opp.y) || 0.001;

  // Dodge incoming charged dash!
  let dodgePressed = false;
  if (opp.dashing && distOpp < 150 && ai.dodgeCd <= 0 && Math.random() < cfg.dodgeProb * dt * 10) {
    dodgePressed = true;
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

  // Edge safety recovery vector
  if (aiR > state.effR * cfg.edgeSafe) {
    const backX = -ai.x / (aiR || 1);
    const backY = -ai.y / (aiR || 1);
    const blend = Math.min(0.88, (aiR / state.effR - cfg.edgeSafe) * 3.0);
    mx = mx * (1 - blend) + backX * blend;
    my = my * (1 - blend) + backY * blend;
  }

  // Sidestep perp when dodging
  if (dodgePressed) {
    const perpX = -(opp.vy || 0) / (Math.hypot(opp.vx, opp.vy) || 1);
    const perpY = (opp.vx || 0) / (Math.hypot(opp.vx, opp.vy) || 1);
    mx = perpX;
    my = perpY;
  }

  // Action: hold to charge dash, or tap shove in clinch
  let actionHeld = false;
  if (mem.chargeHold > 0) {
    mem.chargeHold -= dt;
    actionHeld = mem.chargeHold > 0;
  } else if (distOpp < cfg.shoveRange && ai.shoveCd <= 0 && !ai.dashing) {
    // Quick palm shove
    actionHeld = false;
    return { mx, my, actionHeld: false, shovePressed: true, dodgePressed };
  } else if (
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
  return { mx: mx / finalLen, my: my / finalLen, actionHeld, dodgePressed };
}
