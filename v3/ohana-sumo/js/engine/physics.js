export const DASH_CHARGE_MAX = 0.95; // seconds

export function getWeightMult(f) {
  return f.megaTimer > 0 ? 1.55 : 1.0;
}

export function getEffMass(f) {
  return f.mass * getWeightMult(f);
}

export function addKiai(f, amount, state = null) {
  if (!f || amount <= 0) return;
  const prev = f.kiai || 0;
  f.kiai = Math.min(100, prev + amount);
  if (prev < 100 && f.kiai >= 100 && state && state.phase === 'round' && state.events) {
    state.events.push({ type: 'kiaiReady', x: f.x, y: f.y, slot: f.slot });
  }
}

/**
 * Resolves fighter-vs-fighter collision with:
 *  - Dodge i-frames pass-through + Hatakikomi slap-down counter reward
 *  - Head-on Dash Clash (hit-stop + symmetric recoil + golden shockwave)
 *  - Asymmetric dash impact transfer (attacker drives forward instead of bouncing back)
 *  - Frame-rate invariant sustained clinch push
 */
export function resolveFighterCollision(a, b, state, dt = 1 / 60) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  let dist = Math.hypot(dx, dy);
  let nx = 1;
  let ny = 0;
  if (dist > 0.001) {
    nx = dx / dist;
    ny = dy / dist;
  } else {
    dist = 0.001;
  }

  const minDist = a.r + b.r;
  if (dist >= minDist) {
    a.pushing = false;
    b.pushing = false;
    return { colliding: false, clash: false };
  }

  // Dodge i-frames let a dodging fighter slip cleanly through an attack
  if (a.dodgeIframes > 0 || b.dodgeIframes > 0) {
    a.pushing = false;
    b.pushing = false;
    // Hatakikomi counter when slipping through an opponent's active dash!
    if (a.dodgeIframes > 0 && b.dashing && !b.hatakikomiTagged) {
      b.hatakikomiTagged = true;
      addKiai(a, 38, state);
      a.lastTech = 'hatakikomi';
      a.lastTechT = 1.8;
      b.vx *= 1.14;
      b.vy *= 1.14;
      if (a.id === 'angel') {
        const bSpd = Math.hypot(b.vx, b.vy) || 1;
        b.vx += (b.vx / bSpd) * 95;
        b.vy += (b.vy / bSpd) * 95;
      }
      state?.events?.push({ type: 'hatakikomi', x: a.x, y: a.y, slot: a.slot });
    } else if (b.dodgeIframes > 0 && a.dashing && !a.hatakikomiTagged) {
      a.hatakikomiTagged = true;
      addKiai(b, 38, state);
      b.lastTech = 'hatakikomi';
      b.lastTechT = 1.8;
      a.vx *= 1.14;
      a.vy *= 1.14;
      if (b.id === 'angel') {
        const aSpd = Math.hypot(a.vx, a.vy) || 1;
        a.vx += (a.vx / aSpd) * 95;
        a.vy += (a.vy / aSpd) * 95;
      }
      state?.events?.push({ type: 'hatakikomi', x: b.x, y: b.y, slot: b.slot });
    }
    return { colliding: false, clash: false, dodged: true };
  }

  const mA = getEffMass(a);
  const mB = getEffMass(b);
  const invA = 1 / mA;
  const invB = 1 / mB;
  const invSum = invA + invB;

  // Separate overlap inversely proportional to mass
  const overlap = minDist - dist;
  a.x -= nx * overlap * (invA / invSum);
  a.y -= ny * overlap * (invA / invSum);
  b.x += nx * overlap * (invB / invSum);
  b.y += ny * overlap * (invB / invSum);

  // Relative velocity along contact normal
  const velAN = a.vx * nx + a.vy * ny;
  const velBN = -(b.vx * nx + b.vy * ny);
  const rvx = b.vx - a.vx;
  const rvy = b.vy - a.vy;
  const closingSpeed = -(rvx * nx + rvy * ny);

  const midX = (a.x + b.x) * 0.5;
  const midY = (a.y + b.y) * 0.5;

  // Head-on Dash Clash!
  if (a.dashing && b.dashing && velAN > 80 && velBN > 80) {
    const recoil = 360;
    a.vx = -nx * recoil;
    a.vy = -ny * recoil;
    b.vx = nx * recoil;
    b.vy = ny * recoil;
    a.dashing = false;
    b.dashing = false;
    a.dashHit = true;
    b.dashHit = true;
    addKiai(a, 35, state);
    addKiai(b, 35, state);
    state.hitStop = Math.max(state.hitStop, 0.11);
    state.shakeT = Math.max(state.shakeT, 0.35);
    state.shakeMag = Math.max(state.shakeMag, 14);
    state.events.push({ type: 'clash', x: midX, y: midY });
    return { colliding: true, clash: true, intensity: 1.0 };
  }

  // Elastic + shove impulse transfer weighted by fighter mass & comeback bonus
  const comeA = (state.wins.p1 === 0 && state.wins.p2 === 1 && a.slot === 'p1') ||
    (state.wins.p2 === 0 && state.wins.p1 === 1 && a.slot === 'p2') ? 1.1 : 1.0;
  const comeB = (state.wins.p1 === 0 && state.wins.p2 === 1 && b.slot === 'p1') ||
    (state.wins.p2 === 0 && state.wins.p1 === 1 && b.slot === 'p2') ? 1.1 : 1.0;

  if (closingSpeed > 0) {
    const oneDashing = Boolean(a.dashing) !== Boolean(b.dashing);
    const restitution = oneDashing ? 0.62 : 0.42;
    const j = ((1 + restitution) * closingSpeed) / invSum;

    // Asymmetric dash follow-through: a single dasher drives through instead of bouncing backward
    const multOnA = b.dashing ? 1.32 * comeB : (a.dashing ? 0.38 : 1.0);
    const multOnB = a.dashing ? 1.32 * comeA : (b.dashing ? 0.38 : 1.0);

    a.vx -= nx * j * invA * multOnA;
    a.vy -= ny * j * invA * multOnA;
    b.vx += nx * j * invB * multOnB;
    b.vy += ny * j * invB * multOnB;

    // Dash impact interrupts non-armored charge & builds Kiai
    if (a.dashing && !a.dashHit) {
      addKiai(a, 26, state);
      addKiai(b, 12, state);
      a.lastTech = 'yorikiri';
      a.lastTechT = 1.6;
      if (b.charging && !(b.id === 'gantu' && b.chargeT >= DASH_CHARGE_MAX * 0.5)) {
        b.charging = false;
        b.chargeT = 0;
      }
    }
    if (b.dashing && !b.dashHit) {
      addKiai(b, 26, state);
      addKiai(a, 12, state);
      b.lastTech = 'yorikiri';
      b.lastTechT = 1.6;
      if (a.charging && !(a.id === 'gantu' && a.chargeT >= DASH_CHARGE_MAX * 0.5)) {
        a.charging = false;
        a.chargeT = 0;
      }
    }
  }

  // Frame-rate invariant sustained clinch push using post-impulse normal velocity
  const dtScale = Math.min(3, Math.max(0.1, dt * 60));
  const postVelAN = a.vx * nx + a.vy * ny;
  const postVelBN = -(b.vx * nx + b.vy * ny);
  const pushA = Math.max(0, postVelAN) * 0.22 * dtScale * comeA * getWeightMult(a);
  const pushB = Math.max(0, postVelBN) * 0.22 * dtScale * comeB * getWeightMult(b);
  b.vx += nx * (pushA / mB);
  b.vy += ny * (pushA / mB);
  a.vx -= nx * (pushB / mA);
  a.vy -= ny * (pushB / mA);

  if (a.dashing) a.dashHit = true;
  if (b.dashing) b.dashHit = true;

  a.pushing = postVelAN > 20 || velAN > 25;
  b.pushing = postVelBN > 20 || velBN > 25;

  const intensity = Math.min(1, closingSpeed / 420);
  if (!state.wasColliding && closingSpeed > 55) {
    if (a.dashing || b.dashing) {
      state.hitStop = Math.max(state.hitStop, 0.055);
      state.shakeT = Math.max(state.shakeT, 0.22);
      state.shakeMag = Math.max(state.shakeMag, 9);
    }
    state.events.push({ type: 'thud', x: midX, y: midY, intensity });
  }

  return { colliding: true, clash: false, intensity };
}

/**
 * Fast close-range Tsuppari palm shove.
 * Interrupts opponent's dash charge (except Gantu's >50% Colossus Super-Armor).
 */
export function applyShove(attacker, defender, state) {
  if (attacker.shoveCd > 0 || attacker.staggerT > 0 || attacker.dashing) return false;
  attacker.shoveCd = attacker.shoveCdMax || (attacker.id === 'stitch' ? 0.34 : 0.48);
  attacker.shoveAnim = 0.22;

  const dx = defender.x - attacker.x;
  const dy = defender.y - attacker.y;
  const dist = Math.hypot(dx, dy);
  const range = attacker.r + defender.r + 38;

  state.events.push({ type: 'shove', x: attacker.x, y: attacker.y, slot: attacker.slot });
  if (dist > range || defender.dodgeIframes > 0) return false;

  const nx = dist > 0.01 ? dx / dist : Math.cos(attacker.facing);
  const ny = dist > 0.01 ? dy / dist : Math.sin(attacker.facing);
  const fdx = Math.cos(attacker.facing);
  const fdy = Math.sin(attacker.facing);
  const dot = nx * fdx + ny * fdy;
  if (dot < 0.2) return false;

  const gantuArmored = defender.id === 'gantu' && defender.charging && defender.chargeT >= DASH_CHARGE_MAX * 0.5;
  const basePower = (268 * attacker.shovePower * getWeightMult(attacker)) / getEffMass(defender);
  const power = gantuArmored ? basePower * 0.52 : basePower;

  defender.vx += nx * power;
  defender.vy += ny * power;
  addKiai(attacker, 22, state);
  addKiai(defender, 10, state);
  attacker.lastTech = 'tsukidashi';
  attacker.lastTechT = 1.5;

  if (gantuArmored) {
    state.hitStop = Math.max(state.hitStop, 0.03);
    state.events.push({ type: 'armorClang', x: defender.x, y: defender.y });
  } else {
    const brokeCharge = defender.charging;
    defender.charging = false;
    defender.chargeT = 0;
    defender.staggerT = Math.max(defender.staggerT, brokeCharge ? 0.22 : 0.14);
    state.hitStop = Math.max(state.hitStop, 0.035);
    state.shakeT = Math.max(state.shakeT, 0.16);
    state.shakeMag = Math.max(state.shakeMag, 6);
    if (brokeCharge) {
      state.events.push({ type: 'chargeBreak', x: defender.x, y: defender.y });
    }
  }

  state.events.push({
    type: 'shoveHit',
    x: (attacker.x + defender.x) * 0.5,
    y: (attacker.y + defender.y) * 0.5,
  });
  return true;
}

/**
 * Signature Kiai Burst Special (requires kiai >= 100).
 */
export function executeKiaiSpecial(attacker, defender, state) {
  if ((attacker.kiai || 0) < 100 || attacker.dashing || attacker.staggerT > 0) return false;
  attacker.kiai = 0;
  attacker.charging = false;
  attacker.chargeT = 0;
  attacker.shoveAnim = 0.34;
  attacker.specialFlashT = 0.48;
  attacker.armT = 1;

  const dx = defender.x - attacker.x;
  const dy = defender.y - attacker.y;
  const dist = Math.hypot(dx, dy) || 0.01;
  const nx = dx / dist;
  const ny = dy / dist;

  state.hitStop = Math.max(state.hitStop, 0.075);
  state.shakeT = Math.max(state.shakeT, 0.32);
  state.shakeMag = Math.max(state.shakeMag, 13);
  state.events.push({ type: 'kiaiSpecial', id: attacker.id, x: attacker.x, y: attacker.y, slot: attacker.slot });

  if (attacker.id === 'stitch') {
    // 4-Arm Tsuppari Cyclone: wide forward plasma palm flurry
    const dot = nx * Math.cos(attacker.facing) + ny * Math.sin(attacker.facing);
    if (defender.dodgeIframes <= 0 && dist <= 152 && (dot > -0.15 || dist < attacker.r + defender.r + 22)) {
      const push = (445 * getWeightMult(attacker)) / getEffMass(defender);
      defender.vx += nx * push;
      defender.vy += ny * push;
      defender.charging = false;
      defender.chargeT = 0;
      defender.staggerT = Math.max(defender.staggerT, 0.28);
      attacker.lastTech = 'tsukidashi';
      attacker.lastTechT = 1.8;
    }
  } else if (attacker.id === 'reuben') {
    // 625 Mustard Slam: instant snack buff + cooldown reset + 170px mustard wave
    attacker.dashCd = 0;
    attacker.shoveCd = 0;
    attacker.megaTimer = Math.max(attacker.megaTimer, 3.2);
    if (defender.dodgeIframes <= 0 && dist <= 170) {
      const push = (410 * getWeightMult(attacker)) / getEffMass(defender);
      defender.vx += nx * push;
      defender.vy += ny * push;
      defender.charging = false;
      defender.chargeT = 0;
      defender.staggerT = Math.max(defender.staggerT, 0.24);
      attacker.lastTech = 'oshidashi';
      attacker.lastTechT = 1.8;
    }
  } else if (attacker.id === 'angel') {
    // Siren Harmonic Wave: 182px rose sonic stagger pulse + refreshed dodge i-frames
    attacker.dodgeCd = 0;
    attacker.dodgeIframes = Math.max(attacker.dodgeIframes, 0.32);
    if (defender.dodgeIframes <= 0 && dist <= 182) {
      const push = (380 * getWeightMult(attacker)) / getEffMass(defender);
      defender.vx += nx * push;
      defender.vy += ny * push;
      defender.charging = false;
      defender.chargeT = 0;
      defender.staggerT = Math.max(defender.staggerT, 0.36);
      attacker.lastTech = 'hatakikomi';
      attacker.lastTechT = 1.8;
    }
  } else {
    // Gantu — Shiko Seismic Quake: 196px Dohyo tremor
    state.shakeMag = Math.max(state.shakeMag, 16);
    if (defender.dodgeIframes <= 0 && dist <= 196) {
      const push = (470 * getWeightMult(attacker)) / getEffMass(defender);
      defender.vx += nx * push;
      defender.vy += ny * push;
      defender.charging = false;
      defender.chargeT = 0;
      defender.staggerT = Math.max(defender.staggerT, 0.30);
      attacker.lastTech = 'yorikiri';
      attacker.lastTechT = 1.8;
    }
  }
  return true;
}

/**
 * Ring-out check in normalized coordinates (center 0,0).
 * Uses continuous boundary-crossing fraction `tCross` when both cross within the same step,
 * so a fast attacker following through after knocking an opponent out wins fairly.
 * Returns 'p1', 'p2', 'draw', or null.
 */
export function checkRingOut(f1, f2, effR) {
  const d1 = Math.hypot(f1.x, f1.y);
  const d2 = Math.hypot(f2.x, f2.y);
  const lim1 = effR + f1.r * 0.85;
  const lim2 = effR + f2.r * 0.85;
  const out1 = d1 > lim1;
  const out2 = d2 > lim2;

  if (out1 && out2) {
    const p1Prev = (typeof f1.prevX === 'number' && typeof f1.prevY === 'number')
      ? Math.hypot(f1.prevX, f1.prevY)
      : d1;
    const p2Prev = (typeof f2.prevX === 'number' && typeof f2.prevY === 'number')
      ? Math.hypot(f2.prevX, f2.prevY)
      : d2;

    if (p1Prev <= lim1 && p2Prev <= lim2 && d1 > p1Prev + 0.001 && d2 > p2Prev + 0.001) {
      const t1 = (lim1 - p1Prev) / (d1 - p1Prev);
      const t2 = (lim2 - p2Prev) / (d2 - p2Prev);
      if (Math.abs(t1 - t2) < 0.04) return 'draw';
      return t1 < t2 ? 'p1' : 'p2';
    }

    const m1 = d1 - lim1;
    const m2 = d2 - lim2;
    if (Math.abs(m1 - m2) < 1.5) return 'draw';
    return m1 > m2 ? 'p1' : 'p2';
  }
  if (out1) return 'p1';
  if (out2) return 'p2';
  return null;
}

/**
 * Classifies the official Sumo Kimarite winning technique for the bout summary.
 */
export function classifyKimarite(winner, loser, effR) {
  const winR = Math.hypot(winner.x, winner.y);
  const dist = Math.hypot(winner.x - loser.x, winner.y - loser.y);
  if (winR > effR * 0.82 && dist < (winner.r + loser.r) * 2.4) {
    return 'utchari';
  }
  if ((winner.lastTech === 'hatakikomi' && winner.lastTechT > 0) ||
      (loser.staggerT > 0.24 && dist > (winner.r + loser.r) * 1.55)) {
    return 'hatakikomi';
  }
  if (winner.lastTech === 'tsukidashi' && winner.lastTechT > 0) {
    return 'tsukidashi';
  }
  if (dist <= (winner.r + loser.r) * 1.95 || winner.dashing || winner.pushing) {
    return 'yorikiri';
  }
  return 'oshidashi';
}
