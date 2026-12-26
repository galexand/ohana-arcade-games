import { expLerp, lerpAngle, resolveCircleAABB } from '../../../shared/engine.js';
import { generateShoppingList, getLevel, LEVELS } from '../data/levels.js';
import { getProduct, getShopper } from '../data/products.js';
import { cellToWorld, createNavGrid, findNearestAccessPoint, findPath, isCellWalkable } from './pathfinding.js';
import { createNpcs, stepNpcs } from './ai.js';

export { resolveCircleAABB };
export const PLAYER_RADIUS = 22;
export const INTERACT_DIST = 64;
export const STREAK_WINDOW = 14;
export const PROMO_BONUS_SCORE = 300;
export const PROMO_BONUS_TIME = 6;
export const CHECKOUT_SCAN_STEP = 0.36;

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

export function pickNextPromo(state, rng = Math.random, announce = false) {
  const status = getCartStatus(state);
  if (status.missingIds.length === 0) {
    state.promo = null;
    return null;
  }
  const sh = getShopper(state.shopper);
  const pool = state.promo && status.missingIds.length > 1
    ? status.missingIds.filter((id) => id !== state.promo.productId)
    : status.missingIds;
  const productId = pool[Math.floor(rng() * pool.length)];
  const shelf = state.level.shelves.find((s) => s.stock.includes(productId));
  const dur = (state.level.promoDuration || 18) + (sh.promoDurBonus || 0);
  state.promo = {
    productId,
    shelfId: shelf ? shelf.id : null,
    timer: dur,
    duration: dur,
  };
  if (announce) {
    state.events.push({ type: 'newPromo', productId, shelfId: state.promo.shelfId });
  }
  return state.promo;
}

export function spawnFloorPickups(state, rng = Math.random) {
  state.pickups = [];
  if (state.level.level < 2 && state.gameMode !== 'sweep') return state.pickups;

  const grid = state.navGrid;
  const candidates = [];
  for (let r = 2; r < grid.rows - 2; r++) {
    for (let c = 2; c < grid.cols - 2; c++) {
      if (!isCellWalkable(grid, c, r)) continue;
      const pt = cellToWorld(grid, c, r);
      if (Math.hypot(pt.x - state.player.x, pt.y - state.player.y) < 150) continue;
      if (distanceToBox(pt.x, pt.y, state.level.checkout) < 95) continue;
      const nearSpill = state.level.spills.some((sp) => Math.hypot(pt.x - sp.x, pt.y - sp.y) < sp.r + 36);
      if (nearSpill) continue;
      candidates.push(pt);
    }
  }
  if (candidates.length === 0) return state.pickups;

  const kinds = state.level.level >= 4 || state.gameMode === 'sweep'
    ? ['coffee', 'coupon']
    : ['coffee'];

  for (let i = 0; i < kinds.length && candidates.length > 0; i++) {
    const idx = Math.floor(rng() * candidates.length);
    const [pt] = candidates.splice(idx, 1);
    // Keep pickups well separated
    for (let j = candidates.length - 1; j >= 0; j--) {
      if (Math.hypot(candidates[j].x - pt.x, candidates[j].y - pt.y) < 180) {
        candidates.splice(j, 1);
      }
    }
    state.pickups.push({
      id: `pu-${i}-${Math.round(pt.x)}`,
      kind: kinds[i],
      x: pt.x,
      y: pt.y,
      r: 20,
    });
  }
  return state.pickups;
}

export function createWorld(levelNum, options = {}) {
  const gameMode = options.gameMode === 'sweep' ? 'sweep' : 'campaign';
  const baseLevel = gameMode === 'sweep'
    ? { ...LEVELS[9], level: 10, itemCount: 3, timeLimit: 75, promoDuration: 16 }
    : (typeof levelNum === 'object' ? levelNum : getLevel(levelNum));

  const shopperId = options.shopper || 'bunicul';
  const sh = getShopper(shopperId);
  const rng = options.rng || Math.random;
  const navGrid = createNavGrid(baseLevel, 24);
  const requiredList = options.requiredList
    ? [...options.requiredList]
    : generateShoppingList(baseLevel, rng);

  const initialTime = baseLevel.timeLimit !== null
    ? baseLevel.timeLimit + (sh.extraClockSec || 0)
    : null;

  const state = {
    gameMode, // 'campaign' | 'sweep'
    sweepWave: 1,
    wavesCleared: 0,
    level: baseLevel,
    navGrid,
    mode: options.mode || 'playing',
    shopper: shopperId,
    time: 0,
    timeLeft: initialTime,
    lastWholeSec: initialTime !== null ? Math.ceil(initialTime) : null,
    score: options.carryScore || 0,
    levelItemsScore: 0,
    promoBonus: 0,
    streakBonus: 0,
    cleanBonus: 0,
    timeBonus: 0,
    streak: 0,
    streakTimer: 0,
    maxStreak: 0,
    slipsCount: 0,
    bumpsCount: 0,
    requiredList,
    cart: [],
    activeShelfId: null,
    nearbyShelfId: null,
    nearCheckout: false,
    gpsShelfId: null,
    autoPath: [],
    pendingTarget: null, // { type: 'shelf', id } | { type: 'checkout' } | { type: 'point' }
    moveGoal: null, // { x, y }
    player: {
      x: baseLevel.spawn.x,
      y: baseLevel.spawn.y,
      vx: 0,
      vy: 0,
      r: PLAYER_RADIUS,
      facingAngle: Math.PI * 0.5,
      walkPhase: 0,
      wheelPhase: 0,
      stamina: 100,
      staminaCooldown: 0,
      sprinting: false,
      turboTimer: 0,
      slipTimer: 0,
      slipCooldown: 0,
      bumpCooldown: 0,
      wobble: 0,
    },
    npcs: createNpcs(baseLevel, navGrid, rng),
    pickups: [],
    promo: null,
    particles: [],
    callouts: [],
    checkoutSeq: null,
    lastResult: null,
    screenShake: 0,
    events: [],
  };

  pickNextPromo(state, rng, false);
  spawnFloorPickups(state, rng);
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
  const sh = getShopper(state.shopper);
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
      state.streak = Math.min(5, state.streak + 1);
    } else {
      state.streak = 1;
    }
    state.streakTimer = sh.streakWindow || STREAK_WINDOW;
    if (state.streak > state.maxStreak) state.maxStreak = state.streak;

    const sBonus = state.streak > 1 ? (state.streak - 1) * 60 : 0;
    state.streakBonus += sBonus;
    state.levelItemsScore += pts;
    state.score += pts + sBonus;

    let promoAward = 0;
    if (state.promo && state.promo.productId === productId) {
      wasPromo = true;
      promoAward = Math.round(PROMO_BONUS_SCORE * (sh.promoScoreMult || 1));
      state.promoBonus += promoAward;
      state.score += promoAward;
      if (state.timeLeft !== null) {
        timeAdded = PROMO_BONUS_TIME + (sh.promoExtraTime || 0);
        state.timeLeft += timeAdded;
      }
      spawnParticles(state, state.player.x, state.player.y, 48, '#facc15', 18, 175);
      spawnCallout(state, state.player.x, state.player.y, 76, `PROMO +${promoAward}`, '#facc15');
      pickNextPromo(state, options.rng || Math.random, false);
    } else {
      spawnParticles(state, state.player.x, state.player.y, 42, '#4ade80', 10, 125);
      spawnCallout(state, state.player.x, state.player.y, 68, `+${pts + sBonus}`, '#4ade80');
      if (sBonus > 0) {
        state.events.push({ type: 'streak', streak: state.streak });
      }
    }

    // Clear GPS highlight if shelf has no more missing items
    if (state.gpsShelfId) {
      const gpsShelf = state.level.shelves.find((s) => s.id === state.gpsShelfId);
      const stillNeedsShelf = gpsShelf && state.requiredList.some(
        (id) => gpsShelf.stock.includes(id) && !state.cart.includes(id),
      );
      if (!stillNeedsShelf) state.gpsShelfId = null;
    }

    state.events.push({
      type: wasPromo ? 'promoGrab' : 'grab',
      productId,
      pts: pts + sBonus + promoAward,
      timeAdded,
      streak: state.streak,
    });
  } else {
    state.events.push({ type: 'grabExtra', productId });
    spawnParticles(state, state.player.x, state.player.y, 38, '#94a3b8', 6, 80);
  }

  return { ok: true, isNeeded, wasPromo, pts, timeAdded };
}

export function grabAllNeededFromShelf(state, shelfId) {
  const shelf = state.level.shelves.find((s) => s.id === shelfId);
  if (!shelf) return [];
  const grabbed = [];
  for (const id of shelf.stock) {
    if (state.requiredList.includes(id) && !state.cart.includes(id)) {
      const res = addItemToCart(state, id);
      if (res.ok) grabbed.push(id);
    }
  }
  return grabbed;
}

export function navigateToProduct(state, productId) {
  if (!productId || state.cart.includes(productId)) return null;
  // Prefer the active promo shelf if it stocks this product, otherwise first shelf with it
  const promoShelf = state.promo && state.promo.productId === productId
    ? state.level.shelves.find((s) => s.id === state.promo.shelfId)
    : null;
  const shelf = promoShelf || state.level.shelves.find((s) => s.stock.includes(productId));
  if (!shelf) return null;
  state.gpsShelfId = shelf.id;
  setShelfTarget(state, shelf);
  return shelf;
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
  state.gpsShelfId = null;
  state.autoPath = path;
  state.moveGoal = path[path.length - 1];
  state.pendingTarget = { type: 'point' };
  return true;
}

export function setShelfTarget(state, shelf) {
  state.gpsShelfId = shelf.id;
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
  state.gpsShelfId = null;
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
  const sh = getShopper(state.shopper);
  state.mode = 'checkout';
  state.autoPath = [];
  state.moveGoal = null;
  state.pendingTarget = null;
  state.gpsShelfId = null;
  state.player.vx = 0;
  state.player.vy = 0;
  state.checkoutSeq = {
    items: [...state.cart],
    scannedCount: 0,
    runningTotal: 0,
    timer: 0,
    stepDuration: state.gameMode === 'sweep' ? 0.18 : (sh.scanStep || CHECKOUT_SCAN_STEP),
    beltOffset: 0,
  };
  return true;
}

function finishCheckout(state) {
  const status = getCartStatus(state);
  const sh = getShopper(state.shopper);

  // Endless Supermarket Sweep mode: award wave bonus + 18s extension & roll straight into next wave!
  if (state.gameMode === 'sweep') {
    const waveCleared = state.sweepWave;
    const exactBonus = status.extraIds.length === 0 ? 150 : Math.max(-150, -50 * status.extraIds.length);
    const waveBonus = 250 + waveCleared * 100 + Math.max(0, exactBonus);
    state.score += waveBonus;
    state.wavesCleared = waveCleared;
    state.sweepWave += 1;
    state.timeLeft = (state.timeLeft || 0) + 18;
    state.cart = [];
    const nextCount = Math.min(8, 2 + state.sweepWave);
    state.level = { ...state.level, itemCount: nextCount };
    state.requiredList = generateShoppingList(state.level);
    state.checkoutSeq = null;
    state.mode = 'playing';
    pickNextPromo(state, Math.random, false);
    spawnFloorPickups(state, Math.random);
    spawnParticles(state, state.player.x, state.player.y, 54, '#facc15', 22, 190);
    spawnCallout(state, state.player.x, state.player.y, 82, `WAVE ${waveCleared} +18s!`, '#fde047');
    state.events.push({ type: 'sweepWaveClear', wave: waveCleared, bonus: waveBonus });
    return;
  }

  const seq = state.checkoutSeq;
  const receiptLei = getReceiptTotal(state);
  const timeBonus = state.timeLeft !== null ? Math.round(Math.max(0, state.timeLeft) * 10) : 200;

  let cleanBonus = 0;
  if (status.extraIds.length === 0) {
    cleanBonus += 200 + (sh.id === 'bunicul' ? 120 : 0);
  } else {
    cleanBonus -= status.extraIds.length * 50;
  }
  if (state.slipsCount === 0 && state.bumpsCount === 0) {
    cleanBonus += 150;
  }

  state.timeBonus = timeBonus;
  state.cleanBonus = cleanBonus;
  state.score = Math.max(0, state.score + timeBonus + cleanBonus);
  const levelScore = Math.max(0, state.levelItemsScore + state.promoBonus + state.streakBonus + timeBonus + cleanBonus);
  const stars = computeStars(state.level, levelScore);

  state.lastResult = {
    level: state.level.level,
    stars,
    levelScore,
    totalScore: state.score,
    itemsScore: state.levelItemsScore,
    promoBonus: state.promoBonus,
    streakBonus: state.streakBonus,
    cleanBonus,
    timeBonus,
    receiptLei,
    scannedItems: seq ? seq.items.length : state.cart.length,
    maxStreak: state.maxStreak,
  };
  state.mode = 'levelComplete';
  state.checkoutSeq = null;
  state.events.push({ type: 'levelComplete', result: state.lastResult });
}

function stepPickups(state) {
  if (!state.pickups || state.pickups.length === 0) return;
  const p = state.player;
  for (let i = state.pickups.length - 1; i >= 0; i--) {
    const pu = state.pickups[i];
    if (Math.hypot(p.x - pu.x, p.y - pu.y) <= p.r + pu.r) {
      state.pickups.splice(i, 1);
      if (pu.kind === 'coffee') {
        p.stamina = 100;
        p.staminaCooldown = 0;
        p.turboTimer = 5.0;
        state.score += 100;
        state.levelItemsScore += 100;
        spawnParticles(state, pu.x, pu.y, 28, '#f59e0b', 16, 160);
        spawnCallout(state, p.x, p.y, 72, '☕ TURBO!', '#fde047');
      } else {
        state.score += 150;
        state.promoBonus += 150;
        if (state.timeLeft !== null) state.timeLeft += 5;
        if (state.streak > 0) {
          state.streakTimer = getShopper(state.shopper).streakWindow || STREAK_WINDOW;
        }
        spawnParticles(state, pu.x, pu.y, 28, '#fde047', 16, 165);
        spawnCallout(state, p.x, p.y, 72, '🎟️ +150 & +5s!', '#fde047');
      }
      state.events.push({ type: 'floorPickup', kind: pu.kind });
    }
  }
}

export function stepWorld(state, input = {}, dt = 1 / 60) {
  const clampedDt = Math.min(0.05, Math.max(0, dt));
  state.time += clampedDt;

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
    seq.beltOffset += clampedDt * 95;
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
    if (seq.scannedCount >= seq.items.length && seq.timer >= 0.42) {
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
      pickNextPromo(state, Math.random, true);
    }
  }

  // Streak decay
  if (state.streakTimer > 0) {
    state.streakTimer = Math.max(0, state.streakTimer - clampedDt);
    if (state.streakTimer === 0) state.streak = 0;
  }

  const sh = getShopper(state.shopper);
  const p = state.player;
  p.slipCooldown = Math.max(0, p.slipCooldown - clampedDt);
  p.bumpCooldown = Math.max(0, p.bumpCooldown - clampedDt);
  p.slipTimer = Math.max(0, p.slipTimer - clampedDt);
  p.turboTimer = Math.max(0, (p.turboTimer || 0) - clampedDt);
  p.wobble = Math.max(0, p.wobble - clampedDt * 2.5);

  // Input direction (world space)
  let ix = Number(input.mx || 0);
  let iy = Number(input.my || 0);
  const mag = Math.hypot(ix, iy);
  if (mag > 0.01) {
    ix /= Math.max(1, mag);
    iy /= Math.max(1, mag);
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

  // Sprint & stamina (Espresso Turbo grants infinite zero-drain sprint!)
  const hasMove = Math.hypot(ix, iy) > 0.1;
  const turboActive = p.turboTimer > 0;
  const wantsSprint = (Boolean(input.sprint) || turboActive) && hasMove;
  const canSprint = turboActive || p.stamina > 6 || (p.sprinting && p.stamina > 0.5);
  const wasSprinting = p.sprinting;
  p.sprinting = wantsSprint && canSprint;

  if (p.sprinting && !turboActive) {
    p.stamina = Math.max(0, p.stamina - (sh.staminaDrain || 34) * clampedDt);
    p.staminaCooldown = 0.35;
    if (!wasSprinting) state.events.push({ type: 'sprint' });
  } else if (turboActive) {
    p.stamina = 100;
  } else if (p.staminaCooldown > 0) {
    p.staminaCooldown -= clampedDt;
  } else {
    p.stamina = Math.min(100, p.stamina + 24 * clampedDt);
  }

  // Wet floor spill check
  for (const sp of state.level.spills) {
    const d = Math.hypot(p.x - sp.x, p.y - sp.y);
    if (d < sp.r + p.r * 0.45 && p.slipCooldown <= 0) {
      p.slipTimer = 0.65 * (sh.slipMult || 1.0);
      p.slipCooldown = 1.15;
      p.wobble = 1.0;
      state.slipsCount += 1;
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

  // True target-velocity cart drive (fixes v2 terminal-velocity drag bug so full top speed is reached!)
  const walkSpd = sh.walkSpeed || 252;
  const sprintSpd = turboActive ? Math.max(465, (sh.sprintSpeed || 395) * 1.12) : (sh.sprintSpeed || 395);
  const maxSpeed = p.sprinting ? sprintSpd : walkSpd;

  if (p.slipTimer > 0) {
    if (Math.hypot(ix, iy) > 0.01) {
      p.vx += ix * 350 * clampedDt;
      p.vy += iy * 350 * clampedDt;
    }
    const slipDrag = Math.exp(-1.35 * clampedDt);
    p.vx *= slipDrag;
    p.vy *= slipDrag;
  } else if (Math.hypot(ix, iy) > 0.01) {
    p.vx = expLerp(p.vx, ix * maxSpeed, 11.5, clampedDt);
    p.vy = expLerp(p.vy, iy * maxSpeed, 11.5, clampedDt);
  } else {
    const stopDrag = Math.exp(-9.5 * clampedDt);
    p.vx *= stopDrag;
    p.vy *= stopDrag;
  }

  const spd = Math.hypot(p.vx, p.vy);
  const hardMax = p.slipTimer > 0 ? maxSpeed * 1.15 : maxSpeed;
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
      const vn = p.vx * res.nx + p.vy * res.ny;
      if (vn < 0) {
        p.vx -= vn * res.nx;
        p.vy -= vn * res.ny;
      }
    }
  }

  // Smooth dt-invariant facing angle, walk & caster wheel animation
  const finalSpd = Math.hypot(p.vx, p.vy);
  if (finalSpd > 14) {
    p.facingAngle = lerpAngle(p.facingAngle, Math.atan2(p.vy, p.vx), 12, clampedDt);
    p.walkPhase += clampedDt * (finalSpd * 0.048);
    p.wheelPhase += clampedDt * (finalSpd * 0.09);
  }

  stepPickups(state);
  stepNpcs(state, clampedDt);
  updateProximity(state);
}
