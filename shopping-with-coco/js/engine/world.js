import { generateShoppingList, getLevel } from '../data/levels.js';
import { getProduct } from '../data/products.js';
import { createNavGrid, findNearestAccessPoint, findPath } from './pathfinding.js';
import { createNpcs, stepNpcs } from './ai.js';

export const PLAYER_RADIUS = 22;
export const INTERACT_DIST = 64;
export const STREAK_WINDOW = 14;
export const PROMO_BONUS_SCORE = 300;
export const PROMO_BONUS_TIME = 6;
export const CHECKOUT_SCAN_STEP = 0.36;

/**
 * Resolves a circle (x, y, r) against an axis-aligned box { x, y, w, h }.
 * Returns { x, y, hit, nx, ny }.
 */
export function resolveCircleAABB(cx, cy, r, box) {
  const closestX = Math.max(box.x, Math.min(cx, box.x + box.w));
  const closestY = Math.max(box.y, Math.min(cy, box.y + box.h));
  const dx = cx - closestX;
  const dy = cy - closestY;
  const distSq = dx * dx + dy * dy;

  if (distSq >= r * r) {
    return { x: cx, y: cy, hit: false, nx: 0, ny: 0 };
  }

  if (distSq > 0.0001) {
    const dist = Math.sqrt(distSq);
    const nx = dx / dist;
    const ny = dy / dist;
    const push = r - dist;
    return { x: cx + nx * push, y: cy + ny * push, hit: true, nx, ny };
  }

  // Center is inside box: push out along nearest edge
  const left = cx - box.x;
  const right = box.x + box.w - cx;
  const top = cy - box.y;
  const bottom = box.y + box.h - cy;
  const minPen = Math.min(left, right, top, bottom);
  if (minPen === left) return { x: box.x - r, y: cy, hit: true, nx: -1, ny: 0 };
  if (minPen === right) return { x: box.x + box.w + r, y: cy, hit: true, nx: 1, ny: 0 };
  if (minPen === top) return { x: cx, y: box.y - r, hit: true, nx: 0, ny: -1 };
  return { x: cx, y: box.y + box.h + r, hit: true, nx: 0, ny: 1 };
}

export function distanceToBox(px, py, box) {
  const cx = Math.max(box.x, Math.min(px, box.x + box.w));
  const cy = Math.max(box.y, Math.min(py, box.y + box.h));
  return Math.hypot(px - cx, py - cy);
}

export function spawnParticles(state, wx, wy, wz, color, count = 12, speed = 130) {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const spd = speed * (0.45 + Math.random() * 0.75);
    state.particles.push({
      x: wx,
      y: wy,
      z: wz,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd,
      vz: 80 + Math.random() * 120,
      color,
      size: 3 + Math.random() * 3.5,
      life: 0.45 + Math.random() * 0.35,
      maxLife: 0.8,
    });
  }
}

export function spawnCallout(state, wx, wy, wz, text, color = '#fbbf24') {
  state.callouts.push({
    x: wx,
    y: wy,
    z: wz,
    text,
    color,
    life: 1.35,
    maxLife: 1.35,
  });
}

export function pickNextPromo(state, rng = Math.random) {
  const status = getCartStatus(state);
  if (status.missingIds.length === 0) {
    state.promo = null;
    return null;
  }
  const pool = state.promo && status.missingIds.length > 1
    ? status.missingIds.filter((id) => id !== state.promo.productId)
    : status.missingIds;
  const productId = pool[Math.floor(rng() * pool.length)];
  const shelf = state.level.shelves.find((s) => s.stock.includes(productId));
  state.promo = {
    productId,
    shelfId: shelf ? shelf.id : null,
    timer: state.level.promoDuration || 18,
    duration: state.level.promoDuration || 18,
  };
  return state.promo;
}

export function createWorld(levelNum, options = {}) {
  const level = typeof levelNum === 'object' ? levelNum : getLevel(levelNum);
  const rng = options.rng || Math.random;
  const navGrid = createNavGrid(level, 24);
  const requiredList = options.requiredList
    ? [...options.requiredList]
    : generateShoppingList(level, rng);

  const state = {
    level,
    navGrid,
    mode: options.mode || 'playing',
    shopper: options.shopper || 'bunicul',
    time: 0,
    timeLeft: level.timeLimit, // null if untimed
    lastWholeSec: level.timeLimit !== null ? Math.ceil(level.timeLimit) : null,
    score: options.carryScore || 0,
    levelItemsScore: 0,
    promoBonus: 0,
    streakBonus: 0,
    timeBonus: 0,
    streak: 0,
    streakTimer: 0,
    maxStreak: 0,
    requiredList,
    cart: [],
    activeShelfId: null,
    nearbyShelfId: null,
    nearCheckout: false,
    autoPath: [],
    pendingTarget: null, // { type: 'shelf', id } | { type: 'checkout' } | { type: 'point' }
    moveGoal: null, // { x, y }
    player: {
      x: level.spawn.x,
      y: level.spawn.y,
      vx: 0,
      vy: 0,
      r: PLAYER_RADIUS,
      facingAngle: Math.PI * 0.5, // facing +y (down into store)
      walkPhase: 0,
      wheelPhase: 0,
      stamina: 100,
      staminaCooldown: 0,
      sprinting: false,
      slipTimer: 0,
      slipCooldown: 0,
      bumpCooldown: 0,
      wobble: 0,
    },
    npcs: createNpcs(level, navGrid, rng),
    promo: null,
    particles: [],
    callouts: [],
    checkoutSeq: null,
    lastResult: null,
    screenShake: 0,
    events: [],
  };

  pickNextPromo(state, rng);
  updateProximity(state);
  return state;
}

export function drainEvents(state) {
  const ev = state.events;
  state.events = [];
  return ev;
}

export function getCartStatus(state) {
  const counts = new Map();
  for (const id of state.cart) {
    counts.set(id, (counts.get(id) || 0) + 1);
  }
  const missingIds = [];
  const neededHave = [];
  for (const req of state.requiredList) {
    const have = counts.get(req) || 0;
    if (have > 0) {
      neededHave.push(req);
      counts.set(req, have - 1);
    } else {
      missingIds.push(req);
    }
  }
  const extraIds = [];
  for (const [id, rem] of counts.entries()) {
    for (let i = 0; i < rem; i++) extraIds.push(id);
  }
  return {
    neededTotal: state.requiredList.length,
    neededHave: neededHave.length,
    missingIds,
    extraIds,
    readyToCheckout: missingIds.length === 0,
  };
}

export function getReceiptTotal(state) {
  let sum = 0;
  for (const id of state.cart) {
    const p = getProduct(id);
    if (p) sum += p.unitPrice;
  }
  return sum;
}

export function computeStars(levelDef, score) {
  const [s1, s2, s3] = levelDef.starThresholds || [500, 900, 1300];
  if (score >= s3) return 3;
  if (score >= s2) return 2;
  if (score >= s1) return 1;
  return 1;
}

export function addItemToCart(state, productId, options = {}) {
  const prod = getProduct(productId);
  if (!prod) return { ok: false, reason: 'unknown' };
  const isNeeded = state.requiredList.includes(productId);
  const alreadyHave = state.cart.includes(productId);

  if (isNeeded && alreadyHave) {
    state.events.push({ type: 'duplicate', productId });
    return { ok: false, reason: 'duplicate' };
  }

  state.cart.push(productId);
  let pts = 0;
  let wasPromo = false;
  let timeAdded = 0;

  if (isNeeded) {
    pts = 150;
    if (state.streakTimer > 0) {
      state.streak = Math.min(4, state.streak + 1);
    } else {
      state.streak = 1;
    }
    state.streakTimer = STREAK_WINDOW;
    if (state.streak > state.maxStreak) state.maxStreak = state.streak;

    const sBonus = state.streak > 1 ? (state.streak - 1) * 60 : 0;
    state.streakBonus += sBonus;
    state.levelItemsScore += pts;
    state.score += pts + sBonus;

    if (state.promo && state.promo.productId === productId) {
      wasPromo = true;
      state.promoBonus += PROMO_BONUS_SCORE;
      state.score += PROMO_BONUS_SCORE;
      if (state.timeLeft !== null) {
        state.timeLeft += PROMO_BONUS_TIME;
        timeAdded = PROMO_BONUS_TIME;
      }
      spawnParticles(state, state.player.x, state.player.y, 48, '#facc15', 18, 175);
      spawnCallout(state, state.player.x, state.player.y, 76, `PROMO +${PROMO_BONUS_SCORE}`, '#facc15');
      pickNextPromo(state, options.rng || Math.random);
    } else {
      spawnParticles(state, state.player.x, state.player.y, 42, '#4ade80', 10, 125);
      spawnCallout(state, state.player.x, state.player.y, 68, `+${pts + sBonus}`, '#4ade80');
      if (sBonus > 0) {
        state.events.push({ type: 'streak', streak: state.streak });
      }
    }

    state.events.push({
      type: wasPromo ? 'promoGrab' : 'grab',
      productId,
      pts: pts + sBonus + (wasPromo ? PROMO_BONUS_SCORE : 0),
      timeAdded,
      streak: state.streak,
    });
  } else {
    state.events.push({ type: 'grabExtra', productId });
    spawnParticles(state, state.player.x, state.player.y, 38, '#94a3b8', 6, 80);
  }

  return { ok: true, isNeeded, wasPromo, pts, timeAdded };
}

export function removeItemFromCart(state, productId) {
  const idx = state.cart.lastIndexOf(productId);
  if (idx === -1) return false;
  state.cart.splice(idx, 1);
  if (state.requiredList.includes(productId)) {
    state.levelItemsScore = Math.max(0, state.levelItemsScore - 150);
    state.score = Math.max(0, state.score - 150);
  }
  state.events.push({ type: 'return', productId });
  return true;
}

export function returnExtraItems(state) {
  const status = getCartStatus(state);
  if (status.extraIds.length === 0) return 0;
  let removed = 0;
  for (const extraId of status.extraIds) {
    const idx = state.cart.lastIndexOf(extraId);
    if (idx !== -1) {
      state.cart.splice(idx, 1);
      removed++;
    }
  }
  if (removed > 0) {
    state.events.push({ type: 'returnedExtras', count: removed });
  }
  return removed;
}

export function setMoveTarget(state, wx, wy) {
  const path = findPath(state.navGrid, state.player.x, state.player.y, wx, wy);
  if (path.length === 0) return false;
  state.autoPath = path;
  state.moveGoal = path[path.length - 1];
  state.pendingTarget = { type: 'point' };
  return true;
}

export function setShelfTarget(state, shelf) {
  if (distanceToBox(state.player.x, state.player.y, shelf) <= INTERACT_DIST + 6) {
    state.autoPath = [];
    state.moveGoal = null;
    state.pendingTarget = null;
    state.events.push({ type: 'openShelf', shelfId: shelf.id });
    return true;
  }
  const access = findNearestAccessPoint(state.navGrid, shelf, state.player.x, state.player.y, 44);
  const path = findPath(state.navGrid, state.player.x, state.player.y, access.x, access.y);
  if (path.length === 0) return false;
  state.autoPath = path;
  state.moveGoal = path[path.length - 1];
  state.pendingTarget = { type: 'shelf', id: shelf.id };
  return true;
}

export function setCheckoutTarget(state) {
  const ck = state.level.checkout;
  if (distanceToBox(state.player.x, state.player.y, ck) <= INTERACT_DIST + 14) {
    state.autoPath = [];
    state.moveGoal = null;
    state.pendingTarget = null;
    state.events.push({ type: 'tryCheckout' });
    return true;
  }
  const access = findNearestAccessPoint(state.navGrid, ck, state.player.x, state.player.y, 46);
  const path = findPath(state.navGrid, state.player.x, state.player.y, access.x, access.y);
  if (path.length === 0) return false;
  state.autoPath = path;
  state.moveGoal = path[path.length - 1];
  state.pendingTarget = { type: 'checkout' };
  return true;
}

export function updateProximity(state) {
  let bestShelf = null;
  let bestDist = INTERACT_DIST;
  for (const s of state.level.shelves) {
    const d = distanceToBox(state.player.x, state.player.y, s);
    if (d <= bestDist) {
      bestDist = d;
      bestShelf = s;
    }
  }
  state.nearbyShelfId = bestShelf ? bestShelf.id : null;
  state.nearCheckout = distanceToBox(state.player.x, state.player.y, state.level.checkout) <= INTERACT_DIST + 12;
}

export function startCheckout(state) {
  const status = getCartStatus(state);
  if (!status.readyToCheckout) {
    state.events.push({ type: 'missingItems', count: status.missingIds.length });
    return false;
  }
  state.mode = 'checkout';
  state.autoPath = [];
  state.moveGoal = null;
  state.pendingTarget = null;
  state.player.vx = 0;
  state.player.vy = 0;
  state.checkoutSeq = {
    items: [...state.cart],
    scannedCount: 0,
    runningTotal: 0,
    timer: 0,
    stepDuration: CHECKOUT_SCAN_STEP,
    beltOffset: 0,
  };
  return true;
}

function finishCheckout(state) {
  const seq = state.checkoutSeq;
  const receiptLei = getReceiptTotal(state);
  const timeBonus = state.timeLeft !== null ? Math.round(Math.max(0, state.timeLeft) * 10) : 200;
  state.timeBonus = timeBonus;
  state.score += timeBonus;
  const levelScore = state.levelItemsScore + state.promoBonus + state.streakBonus + timeBonus;
  const stars = computeStars(state.level, levelScore);

  state.lastResult = {
    level: state.level.level,
    stars,
    levelScore,
    totalScore: state.score,
    itemsScore: state.levelItemsScore,
    promoBonus: state.promoBonus,
    streakBonus: state.streakBonus,
    timeBonus,
    receiptLei,
    scannedItems: seq ? seq.items.length : state.cart.length,
    maxStreak: state.maxStreak,
  };
  state.mode = 'levelComplete';
  state.checkoutSeq = null;
  state.events.push({ type: 'levelComplete', result: state.lastResult });
}

export function stepWorld(state, input = {}, dt = 1 / 60) {
  const clampedDt = Math.min(0.05, Math.max(0, dt));
  state.time += clampedDt;

  // Update particles & floating callouts in active/checkout states
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.x += p.vx * clampedDt;
    p.y += p.vy * clampedDt;
    p.z = Math.max(0, p.z + p.vz * clampedDt);
    p.vz -= 340 * clampedDt;
    p.life -= clampedDt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }
  for (let i = state.callouts.length - 1; i >= 0; i--) {
    const c = state.callouts[i];
    c.z += 38 * clampedDt;
    c.life -= clampedDt;
    if (c.life <= 0) state.callouts.splice(i, 1);
  }
  state.screenShake = Math.max(0, state.screenShake - clampedDt * 24);

  if (state.mode === 'checkout' && state.checkoutSeq) {
    const seq = state.checkoutSeq;
    seq.beltOffset += clampedDt * 90;
    seq.timer += clampedDt;
    if (seq.scannedCount < seq.items.length && seq.timer >= seq.stepDuration) {
      seq.timer -= seq.stepDuration;
      const itemId = seq.items[seq.scannedCount];
      const prod = getProduct(itemId);
      if (prod) seq.runningTotal += prod.unitPrice;
      seq.scannedCount++;
      state.events.push({ type: 'scanBeep', productId: itemId });
      const ck = state.level.checkout;
      spawnParticles(state, ck.x + ck.w * 0.5, ck.y + ck.h * 0.5, 58, '#ef4444', 6, 95);
    }
    if (seq.scannedCount >= seq.items.length && seq.timer >= 0.45) {
      finishCheckout(state);
    }
    return;
  }

  if (state.mode !== 'playing') return;

  // Countdown timer
  if (state.timeLeft !== null) {
    state.timeLeft = Math.max(0, state.timeLeft - clampedDt);
    const whole = Math.ceil(state.timeLeft);
    if (state.lastWholeSec !== whole && whole <= 10 && whole > 0) {
      state.events.push({ type: 'tick', seconds: whole });
    }
    state.lastWholeSec = whole;
    if (state.timeLeft <= 0) {
      state.mode = 'gameOver';
      state.events.push({ type: 'gameOver' });
      return;
    }
  }

  // Promo flash-sale timer
  if (state.promo) {
    state.promo.timer -= clampedDt;
    if (state.promo.timer <= 0) {
      pickNextPromo(state);
    }
  }

  // Streak decay
  if (state.streakTimer > 0) {
    state.streakTimer = Math.max(0, state.streakTimer - clampedDt);
    if (state.streakTimer === 0) state.streak = 0;
  }

  const p = state.player;
  p.slipCooldown = Math.max(0, p.slipCooldown - clampedDt);
  p.bumpCooldown = Math.max(0, p.bumpCooldown - clampedDt);
  p.slipTimer = Math.max(0, p.slipTimer - clampedDt);
  p.wobble = Math.max(0, p.wobble - clampedDt * 2.5);

  // Input direction (world space)
  let ix = Number(input.mx || 0);
  let iy = Number(input.my || 0);
  const mag = Math.hypot(ix, iy);
  if (mag > 0.01) {
    ix /= Math.max(1, mag);
    iy /= Math.max(1, mag);
    // Manual control cancels tap-to-walk autopilot
    if (state.autoPath.length > 0 || state.pendingTarget) {
      state.autoPath = [];
      state.moveGoal = null;
      state.pendingTarget = null;
    }
  } else if (state.autoPath.length > 0) {
    const wp = state.autoPath[0];
    const dx = wp.x - p.x;
    const dy = wp.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 18) {
      state.autoPath.shift();
      if (state.autoPath.length === 0) {
        state.moveGoal = null;
        const pt = state.pendingTarget;
        state.pendingTarget = null;
        if (pt?.type === 'shelf') {
          state.events.push({ type: 'openShelf', shelfId: pt.id });
        } else if (pt?.type === 'checkout') {
          state.events.push({ type: 'tryCheckout' });
        }
      }
    } else {
      ix = dx / d;
      iy = dy / d;
    }
  }

  // Sprint & stamina
  const wantsSprint = Boolean(input.sprint) && Math.hypot(ix, iy) > 0.1;
  const canSprint = p.stamina > 6 || (p.sprinting && p.stamina > 0.5);
  const wasSprinting = p.sprinting;
  p.sprinting = wantsSprint && canSprint;
  if (p.sprinting) {
    p.stamina = Math.max(0, p.stamina - 34 * clampedDt);
    p.staminaCooldown = 0.35;
    if (!wasSprinting) state.events.push({ type: 'sprint' });
  } else if (p.staminaCooldown > 0) {
    p.staminaCooldown -= clampedDt;
  } else {
    p.stamina = Math.min(100, p.stamina + 22 * clampedDt);
  }

  // Wet floor spill check
  for (const sp of state.level.spills) {
    const d = Math.hypot(p.x - sp.x, p.y - sp.y);
    if (d < sp.r + p.r * 0.45 && p.slipCooldown <= 0) {
      p.slipTimer = 0.65;
      p.slipCooldown = 1.15;
      p.wobble = 1.0;
      const curSpd = Math.hypot(p.vx, p.vy);
      if (curSpd > 20) {
        p.vx *= 1.18;
        p.vy *= 1.18;
      }
      spawnParticles(state, sp.x, sp.y, 6, '#38bdf8', 10, 110);
      spawnCallout(state, p.x, p.y, 68, 'SLIP!', '#38bdf8');
      state.events.push({ type: 'slip' });
      break;
    }
  }

  // Cart acceleration + steering inertia + slippery floor damping
  const maxSpeed = p.sprinting ? 385 : 245;
  const accel = p.slipTimer > 0 ? 340 : (p.sprinting ? 1650 : 1180);
  const damping = p.slipTimer > 0 ? 1.35 : 8.5;

  if (Math.hypot(ix, iy) > 0.01) {
    p.vx += ix * accel * clampedDt;
    p.vy += iy * accel * clampedDt;
  }

  const dragFactor = Math.exp(-damping * clampedDt);
  p.vx *= dragFactor;
  p.vy *= dragFactor;

  const spd = Math.hypot(p.vx, p.vy);
  const hardMax = p.slipTimer > 0 ? maxSpeed * 1.12 : maxSpeed;
  if (spd > hardMax) {
    p.vx = (p.vx / spd) * hardMax;
    p.vy = (p.vy / spd) * hardMax;
  } else if (spd < 4 && Math.hypot(ix, iy) < 0.01) {
    p.vx = 0;
    p.vy = 0;
  }

  // Move & collide against bounds, shelves, checkout
  p.x += p.vx * clampedDt;
  p.y += p.vy * clampedDt;

  p.x = Math.max(p.r + 8, Math.min(state.level.width - p.r - 8, p.x));
  p.y = Math.max(p.r + 8, Math.min(state.level.height - p.r - 8, p.y));

  for (const box of [...state.level.shelves, state.level.checkout]) {
    const res = resolveCircleAABB(p.x, p.y, p.r, box);
    if (res.hit) {
      p.x = res.x;
      p.y = res.y;
      // Slide tangentially by removing inward velocity component
      const vn = p.vx * res.nx + p.vy * res.ny;
      if (vn < 0) {
        p.vx -= vn * res.nx;
        p.vy -= vn * res.ny;
      }
    }
  }

  // Update facing angle, walk & caster wheel animation
  const finalSpd = Math.hypot(p.vx, p.vy);
  if (finalSpd > 14) {
    const targetAng = Math.atan2(p.vy, p.vx);
    let diff = targetAng - p.facingAngle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    p.facingAngle += diff * (1 - Math.exp(-12 * clampedDt));
    p.walkPhase += clampedDt * (finalSpd * 0.048);
    p.wheelPhase += clampedDt * (finalSpd * 0.09);
  }

  // Update NPC shoppers & soft bump physics
  stepNpcs(state, clampedDt);

  // Proximity detection
  updateProximity(state);
}
