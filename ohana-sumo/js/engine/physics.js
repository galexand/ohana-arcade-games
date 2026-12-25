export function getWeightMult(f) {
  return f.megaTimer > 0 ? 1.55 : 1.0;
}

export function getEffMass(f) {
  return f.mass * getWeightMult(f);
}

/**
 * Resolves fighter-vs-fighter collision with:
 *  - Dodge i-frames pass-through
 *  - Head-on Dash Clash (hit-stop + symmetric recoil + golden shockwave)
 *  - Mass-weighted impulse transfer along contact normal
 */
export function resolveFighterCollision(a, b, state) {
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
    a.dashWhiffT = 0;
    b.dashWhiffT = 0;
    state.hitStop = Math.max(state.hitStop, 0.11);
    state.shakeT = Math.max(state.shakeT, 0.35);
    state.shakeMag = Math.max(state.shakeMag, 14);
    state.events.push({ type: 'clash', x: midX, y: midY });
    return { colliding: true, clash: true, intensity: 1.0 };
  }

  // Elastic + shove impulse transfer weighted by fighter mass & comeback bonus
  const comeA = (state.wins.p1 === 0 && state.wins.p2 === 1 && a.slot === 'p1') || (state.wins.p2 === 0 && state.wins.p1 === 1 && a.slot === 'p2') ? 1.1 : 1.0;
  const comeB = (state.wins.p1 === 0 && state.wins.p2 === 1 && b.slot === 'p1') || (state.wins.p2 === 0 && state.wins.p1 === 1 && b.slot === 'p2') ? 1.1 : 1.0;

  if (closingSpeed > 0) {
    const restitution = (a.dashing || b.dashing) ? 0.85 : 0.42;
    const j = ((1 + restitution) * closingSpeed) / invSum;
    a.vx -= nx * j * invA * (b.dashing ? 1.25 * comeB : 1.0);
    a.vy -= ny * j * invA * (b.dashing ? 1.25 * comeB : 1.0);
    b.vx += nx * j * invB * (a.dashing ? 1.25 * comeA : 1.0);
    b.vy += ny * j * invB * (a.dashing ? 1.25 * comeA : 1.0);
  }

  // Extra sustained push during clinch
  const pushA = Math.max(0, velAN) * 0.24 * comeA * getWeightMult(a);
  const pushB = Math.max(0, velBN) * 0.24 * comeB * getWeightMult(b);
  b.vx += nx * (pushA / mB);
  b.vy += ny * (pushA / mB);
  a.vx -= nx * (pushB / mA);
  a.vy -= ny * (pushB / mA);

  if (a.dashing) a.dashHit = true;
  if (b.dashing) b.dashHit = true;

  a.pushing = velAN > 25;
  b.pushing = velBN > 25;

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
 * Fast close-range palm shove.
 */
export function applyShove(attacker, defender, state) {
  if (attacker.shoveCd > 0 || attacker.staggerT > 0 || attacker.dashing) return false;
  attacker.shoveCd = 0.48;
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

  const power = (260 * attacker.shovePower * getWeightMult(attacker)) / getEffMass(defender);
  defender.vx += nx * power;
  defender.vy += ny * power;
  defender.staggerT = Math.max(defender.staggerT, 0.14);
  state.hitStop = Math.max(state.hitStop, 0.035);
  state.shakeT = Math.max(state.shakeT, 0.16);
  state.shakeMag = Math.max(state.shakeMag, 6);
  state.events.push({
    type: 'shoveHit',
    x: (attacker.x + defender.x) * 0.5,
    y: (attacker.y + defender.y) * 0.5,
  });
  return true;
}

/**
 * Ring-out check in normalized coordinates (center 0,0).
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
    const m1 = d1 - lim1;
    const m2 = d2 - lim2;
    if (Math.abs(m1 - m2) < 1.5) return 'draw';
    return m1 > m2 ? 'p1' : 'p2';
  }
  if (out1) return 'p1';
  if (out2) return 'p2';
  return null;
}
