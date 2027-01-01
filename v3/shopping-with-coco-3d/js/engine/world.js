import { clamp, createRng, expLerp, expTrackLinear } from '../../../shared/engine.js';
import { getShopperDef, LEVELS } from '../data/levels.js';
import { CATEGORIES, getProduct, PRODUCTS } from '../data/products.js';
import {
  buildBranchingLevel,
  buildLevelGraph,
  ENTRY_Z,
  GRAB_AHEAD,
  NEAR_MARGIN,
  TURN_WINDOW,
} from './corridors.js';
import { CAM_BACK, CAM_HEIGHT } from '../render/camera.js';

export const TURN_TRANSITION_DUR = 0.34;
export const CHECKOUT_SCAN_DUR = 0.92;
export const LANE_X = 68;

function pickSweepTargets(count, waveSeed = 1) {
  const pool = PRODUCTS.map((p) => p.id);
  const rng = createRng((waveSeed * 9973 + 17) >>> 0);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  return pool.slice(0, Math.min(count, pool.length));
}

export class SupermarketWorld {
  constructor({
    levelIdx = 0,
    totalScore = 0,
    shopper = 'grandpa',
    gameMode = 'campaign',
    onEvent = null,
    langT = (k) => k,
  } = {}) {
    this.gameMode = gameMode === 'sweep' ? 'sweep' : 'campaign';
    this.sweepWave = 1;
    this.wavesCleared = 0;
    this.shopper = shopper;
    this.shopperDef = getShopperDef(shopper);
    this.onEvent = onEvent;
    this.t = langT;

    if (this.gameMode === 'sweep') {
      this.levelIdx = 9;
      const targets = pickSweepTargets(4, 1);
      this.level = {
        ...LEVELS[9],
        id: 1,
        store: 'lidl',
        maxBranches: 3,
        timer: 75,
        targetItems: targets,
      };
      this.graph = buildBranchingLevel(targets, 3);
    } else {
      this.levelIdx = Math.max(0, Math.min(LEVELS.length - 1, levelIdx));
      this.level = LEVELS[this.levelIdx];
      this.graph = buildLevelGraph(this.levelIdx);
    }

    this.score = totalScore;
    this.levelStartScore = totalScore;
    this.streak = 0;
    this.maxStreak = 0;
    this.mistakes = 0;
    this.timeBonus = 0;
    this.starsEarned = 0;

    const baseTimer = this.level.timer;
    this.maxTimer = baseTimer > 0 ? baseTimer + (this.shopperDef.extraClock || 0) : 0;
    this.levelTimer = this.maxTimer;
    this.lastWarnSec = 999;

    this.player = {
      x: 0,
      targetX: 0,
      lane: 0, // -1 (left), 0 (center), +1 (right)
      z: 0,
      corridorId: this.graph.start,
      speed: this.shopperDef.speed || 138,
      sprintMult: this.shopperDef.sprintMult || 1.56,
      stamina: 100,
      staminaCd: 0,
      sprinting: false,
      turboTimer: 0,
      slipTimer: 0,
      slipCd: 0,
      walkPhase: 0,
      cart: [],
    };

    this.camera = { x: 0, y: CAM_HEIGHT, z: -CAM_BACK };
    this.turnTransition = null;
    this.flyingItems = [];
    this.particles = [];
    this.popups = [];
    this.feedback = { text: '', isWarning: false, timer: 0 };
    this.pingedProductId = null;
    this.pingTimer = 0;
    this.checkoutCooldown = 0;
    this.checkoutScan = null;
    this.status = 'play'; // 'play' | 'scanning' | 'level_clear' | 'game_over' | 'victory'
    this.elapsed = 0;

    this.promoKeySet = this._pickPromoSlots();
    this.floorItems = this._buildFloorItems();
  }

  _emit(type, payload) {
    if (this.onEvent) this.onEvent(type, payload);
  }

  _pickPromoSlots() {
    const set = new Set();
    const targets = this.level.targetItems;
    const allMatching = [];
    Object.values(this.graph.corridors).forEach((cor) => {
      cor.products.forEach((p) => {
        if (targets.includes(p.id)) allMatching.push(p);
      });
    });
    const maxPromos = Math.min(this.shopperDef.maxPromos || 2, targets.length);
    const usedIds = new Set();
    for (let i = 0; i < allMatching.length && set.size < maxPromos; i++) {
      const idx = (i * 5 + this.levelIdx * 3) % allMatching.length;
      const slot = allMatching[idx];
      if (!usedIds.has(slot.id)) {
        usedIds.add(slot.id);
        set.add(slot.key);
      }
    }
    return set;
  }

  _buildFloorItems() {
    const map = {};
    Object.values(this.graph.corridors).forEach((cor, cIdx) => {
      const list = [];
      // Espresso Turbo & Golden Coupon tokens on corridors from L2+
      if (this.levelIdx >= 1 || this.gameMode === 'sweep') {
        const midZ = Math.min(cor.length - 170, Math.max(240, Math.round(cor.length * 0.46)));
        list.push({
          id: `${cor.id}-pu`,
          kind: cIdx % 2 === 0 ? 'coffee' : 'coupon',
          x: cIdx % 2 === 0 ? -LANE_X * 0.85 : LANE_X * 0.85,
          z: midZ,
          r: 44,
          collected: false,
        });
      }
      // Shimmering 3D wet-floor puddles on L4+ (placed in side lanes so center or opposite lane avoids them!)
      if (this.levelIdx >= 3 || this.gameMode === 'sweep') {
        const spillZ = Math.min(cor.length - 210, Math.max(310, Math.round(cor.length * 0.66)));
        list.push({
          id: `${cor.id}-spill`,
          kind: 'spill',
          x: cIdx % 2 === 0 ? LANE_X * 0.82 : -LANE_X * 0.82,
          z: spillZ,
          r: 46,
        });
      }
      map[cor.id] = list;
    });
    return map;
  }

  currentCorridor() {
    return this.graph.corridors[this.player.corridorId];
  }

  currentFloorItems() {
    return this.floorItems[this.player.corridorId] || [];
  }

  turnWindow() {
    return TURN_WINDOW * (this.shopperDef.turnWindowMult || 1.0);
  }

  grabReach() {
    return GRAB_AHEAD * (this.shopperDef.grabReachMult || 1.0);
  }

  getActiveJunction(dir) {
    const cor = this.currentCorridor();
    if (!cor) return null;
    const win = this.turnWindow();
    let best = null;
    let bestDist = Infinity;
    for (const j of cor.junctions) {
      if (j.dir !== dir) continue;
      const d = Math.abs(this.player.z - j.z);
      if (d < win && d < bestDist) {
        best = j;
        bestDist = d;
      }
    }
    return best;
  }

  /**
   * Checks whether a corridor (or doorway destination) contains any still-needed list item,
   * or the Checkout when all items have been collected.
   */
  corridorHasObjective(corridorId) {
    const cor = this.graph.corridors[corridorId];
    if (!cor) return false;
    if (this.hasAllItems()) return Boolean(cor.hasCheckout);
    return cor.products.some(
      (p) => this.level.targetItems.includes(p.id) && !this.player.cart.includes(p.id),
    );
  }

  /**
   * Finds which corridor stocks `productId` and flashes a helpful 3D GPS banner.
   */
  pingProduct(productId) {
    if (!productId || this.player.cart.includes(productId)) return null;
    this.pingedProductId = productId;
    this.pingTimer = 4.0;
    const prod = getProduct(productId);
    const cat = prod ? CATEGORIES[prod.category] : null;
    const aisleLabel = cat ? `${cat.icon} ${this.t(cat.labelKey)}` : productId.toUpperCase();

    // Check if it's in the current corridor or behind a spine junction
    const cur = this.currentCorridor();
    if (cur && cur.products.some((p) => p.id === productId)) {
      this.showFeedback(this.t('paperPing', { aisle: aisleLabel }), false, 2.2);
      return cur.id;
    }
    for (const [cid, cor] of Object.entries(this.graph.corridors)) {
      if (cor.products.some((p) => p.id === productId)) {
        const jFromSpine = this.graph.corridors.S?.junctions?.find((j) => j.to === cid);
        if (jFromSpine) {
          const key = jFromSpine.dir === 'L' ? 'gpsTurnLeft' : 'gpsTurnRight';
          this.showFeedback(this.t(key, { aisle: aisleLabel }), false, 2.4);
        } else {
          this.showFeedback(this.t('paperPing', { aisle: aisleLabel }), false, 2.2);
        }
        return cid;
      }
    }
    return null;
  }

  attemptTurn(dir) {
    if (this.status !== 'play' || this.turnTransition) return null;
    const junction = this.getActiveJunction(dir);
    if (!junction) return null;
    if (!this.graph.corridors[junction.to]) return null;

    this.player.corridorId = junction.to;
    this.player.z = junction.landingZ != null ? junction.landingZ : ENTRY_Z;
    this.player.x = 0;
    this.player.targetX = 0;
    this.player.lane = 0;
    this.camera.x = 0;
    this.camera.z = this.player.z - CAM_BACK;
    this.camera.y = CAM_HEIGHT;
    this.turnTransition = { dir, t: 0 };
    this._emit('turn', { dir, to: junction.to });
    return junction;
  }

  /**
   * If inside a doorway turn window, turns into that corridor; otherwise shifts 3D cart lane (-1, 0, +1)!
   */
  steerOrTurn(dir) {
    if (this.status !== 'play' || this.turnTransition) return null;
    const j = this.getActiveJunction(dir);
    if (j) return { type: 'turn', junction: this.attemptTurn(dir) };
    const delta = dir === 'L' ? -1 : 1;
    const nextLane = clamp(this.player.lane + delta, -1, 1);
    if (nextLane !== this.player.lane) {
      this.player.lane = nextLane;
      this.player.targetX = nextLane * LANE_X;
      this._emit('laneShift', { lane: nextLane });
      return { type: 'lane', lane: nextLane };
    }
    return null;
  }

  showFeedback(text, isWarning = false, dur = 2.0) {
    this.feedback = { text, isWarning, timer: dur };
  }

  addBurst(x, y, colors, count = 12) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 50 + Math.random() * 160;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 40,
        t: 0,
        life: 0.45 + Math.random() * 0.25,
        r: 2.5 + Math.random() * 3.5,
        color: colors[i % colors.length],
      });
    }
  }

  addPopup(x, y, text, color = '#4ade80') {
    this.popups.push({ x, y, text, color, t: 0, life: 0.95 });
  }

  /**
   * Smart Space / Grab targeting: prioritizes reachable Promo Required items first,
   * then reachable On-List items, never accidentally grabbing a wrong shelf tier when a needed item is in reach!
   */
  findBestReachableSlot() {
    const cor = this.currentCorridor();
    if (!cor) return null;
    const reach = this.grabReach();
    const reachable = cor.products.filter((entry) => {
      const aheadZ = entry.z - this.player.z;
      return aheadZ > NEAR_MARGIN && aheadZ < reach;
    });
    if (reachable.length === 0) return null;

    const scoreSlot = (entry) => {
      const needed = this.level.targetItems.includes(entry.id) && !this.player.cart.includes(entry.id);
      const promo = needed && this.promoKeySet.has(entry.key);
      const already = this.player.cart.includes(entry.id);
      const aheadZ = entry.z - this.player.z;
      const laneMatch = (this.player.lane < 0 && entry.side === 'L') || (this.player.lane > 0 && entry.side === 'R') ? 35 : 0;
      if (promo) return 2000 - aheadZ + laneMatch;
      if (needed) return 1000 - aheadZ + laneMatch;
      if (already) return -500 - aheadZ;
      return -200 - aheadZ + laneMatch;
    };

    let best = reachable[0];
    let bestScore = scoreSlot(best);
    for (let i = 1; i < reachable.length; i++) {
      const sc = scoreSlot(reachable[i]);
      if (sc > bestScore) {
        bestScore = sc;
        best = reachable[i];
      }
    }
    return best;
  }

  grabProduct(entry, screenX = 0, screenY = 0) {
    if (this.status !== 'play' || !entry) return { outcome: 'ignored' };
    const prod = getProduct(entry.id);
    if (!prod) return { outcome: 'ignored' };

    const isRequired = this.level.targetItems.includes(entry.id);
    const alreadyHave = this.player.cart.includes(entry.id);

    if (alreadyHave) {
      this.showFeedback(this.t('alreadyInCart'), false, 1.4);
      return { outcome: 'duplicate' };
    }

    // Nudge cart visually toward grabbed shelf side
    if (screenX > 0) {
      this.player.lane = entry.side === 'L' ? -1 : 1;
      this.player.targetX = this.player.lane * (LANE_X * 0.55);
    }

    if (isRequired) {
      this.player.cart.push(entry.id);
      if (this.pingedProductId === entry.id) {
        this.pingedProductId = null;
        this.pingTimer = 0;
      }
      this.streak++;
      if (this.streak > this.maxStreak) this.maxStreak = this.streak;
      const isPromo = this.promoKeySet.has(entry.key);
      const basePts = 150 + Math.min(150, (this.streak - 1) * 25);
      const promoBonus = this.shopperDef.promoExtraPts || 150;
      const promoSec = this.shopperDef.promoExtraSec || 5;
      const pts = isPromo ? basePts + promoBonus : basePts;
      this.score += pts;
      if (isPromo && this.maxTimer > 0) {
        this.levelTimer += promoSec;
      }

      this.flyingItems.push({
        icon: prod.icon,
        sx: screenX,
        sy: screenY,
        t: 0,
        dur: 0.44,
        size: 30,
      });
      this.addBurst(screenX, screenY, isPromo ? ['#facc15', '#fef08a', '#4ade80'] : ['#4ade80', '#ffffff', '#38bdf8'], isPromo ? 18 : 10);
      this.addPopup(screenX, screenY - 18, isPromo ? `+${pts} 🏷️` : `+${pts}`, isPromo ? '#facc15' : '#4ade80');
      this.showFeedback(
        isPromo ? this.t('promoAdded', { pts, sec: promoSec }) : this.t('itemAdded', { pts }),
        false,
        1.8,
      );
      this._emit(isPromo ? 'promo' : 'pop', { streak: this.streak, pts });
      return { outcome: isPromo ? 'promo' : 'added', pts };
    }

    this.mistakes++;
    this.streak = 0;
    this.score = Math.max(0, this.score - 50);
    this.addBurst(screenX, screenY, ['#fb7185', '#ef4444'], 8);
    this.addPopup(screenX, screenY - 18, '-50', '#fb7185');
    this.showFeedback(this.t('notOnList'), true, 1.8);
    this._emit('wrong', {});
    return { outcome: 'wrong' };
  }

  hasAllItems() {
    return this.level.targetItems.every((id) => this.player.cart.includes(id));
  }

  missingCount() {
    return this.level.targetItems.filter((id) => !this.player.cart.includes(id)).length;
  }

  computeStars() {
    const timeOk = this.maxTimer <= 0 || this.levelTimer >= this.maxTimer * 0.25;
    if (this.mistakes === 0 && timeOk) return 3;
    if (this.mistakes <= 2) return 2;
    return 1;
  }

  triggerCheckout() {
    if (this.status !== 'play') return false;
    if (!this.hasAllItems()) {
      if (this.checkoutCooldown <= 0) {
        this.showFeedback(this.t('scanIncomplete', { n: this.missingCount() }), true, 2.0);
        this._emit('wrong', {});
        this.checkoutCooldown = 2.2;
      }
      return false;
    }

    this.status = 'scanning';
    this.checkoutScan = {
      items: this.player.cart.slice(),
      scanned: 0,
      t: 0,
      dur: this.gameMode === 'sweep' ? 0.55 : (this.shopperDef.scanDur || CHECKOUT_SCAN_DUR),
    };
    this._emit('scanBeep', { idx: 0 });
    return true;
  }

  _advanceSweepWave() {
    const cleared = this.sweepWave;
    const wavePts = 400 + cleared * 120 + (this.mistakes === 0 ? 150 : 0);
    this.score += wavePts;
    this.wavesCleared = cleared;
    this.sweepWave += 1;
    this.levelTimer += 20;
    this.mistakes = 0;

    const nextCount = Math.min(10, 3 + this.sweepWave);
    const nextTargets = pickSweepTargets(nextCount, this.sweepWave);
    const nextBranches = Math.min(5, 2 + Math.floor(this.sweepWave / 2));
    this.level = {
      ...this.level,
      id: this.sweepWave,
      store: this.sweepWave % 2 === 1 ? 'lidl' : 'kaufland',
      maxBranches: nextBranches,
      targetItems: nextTargets,
    };
    this.graph = buildBranchingLevel(nextTargets, nextBranches);
    this.player.corridorId = this.graph.start;
    this.player.z = 0;
    this.player.x = 0;
    this.player.targetX = 0;
    this.player.lane = 0;
    this.player.cart = [];
    this.camera.x = 0;
    this.camera.z = -CAM_BACK;
    this.promoKeySet = this._pickPromoSlots();
    this.floorItems = this._buildFloorItems();
    this.checkoutScan = null;
    this.status = 'play';
    this.showFeedback(this.t('sweepWaveClear', { n: cleared, pts: wavePts }), false, 2.5);
    this._emit('sweepWaveClear', { wave: cleared, pts: wavePts });
  }

  _stepFloorItems() {
    const list = this.currentFloorItems();
    for (const item of list) {
      if (item.collected) continue;
      const dz = Math.abs(this.player.z - item.z);
      const dx = Math.abs(this.player.x - item.x);
      if (dz < 36 && dx < item.r) {
        if (item.kind === 'spill') {
          if (this.player.slipCd <= 0) {
            this.player.slipTimer = this.shopperDef.slipDur || 0.7;
            this.player.slipCd = 1.6;
            this.showFeedback(this.t('slipWarning'), true, 1.6);
            this._emit('slip', {});
          }
        } else if (item.kind === 'coffee') {
          item.collected = true;
          this.player.stamina = 100;
          this.player.turboTimer = 5.0;
          this.score += 100;
          this.showFeedback(this.t('coffeeGrabbed'), false, 2.0);
          this._emit('powerup', { kind: 'coffee' });
        } else if (item.kind === 'coupon') {
          item.collected = true;
          this.score += 150;
          if (this.maxTimer > 0) this.levelTimer += 5;
          this.showFeedback(this.t('couponGrabbed'), false, 2.0);
          this._emit('powerup', { kind: 'coupon' });
        }
      }
    }
  }

  step(dt, input = {}) {
    const safeDt = Math.min(0.05, Math.max(0, dt));
    this.elapsed += safeDt;

    if (this.feedback.timer > 0) this.feedback.timer = Math.max(0, this.feedback.timer - safeDt);
    if (this.pingTimer > 0) {
      this.pingTimer = Math.max(0, this.pingTimer - safeDt);
      if (this.pingTimer === 0) this.pingedProductId = null;
    }
    if (this.checkoutCooldown > 0) this.checkoutCooldown = Math.max(0, this.checkoutCooldown - safeDt);

    for (let i = this.flyingItems.length - 1; i >= 0; i--) {
      this.flyingItems[i].t += safeDt;
      if (this.flyingItems[i].t >= this.flyingItems[i].dur) this.flyingItems.splice(i, 1);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * safeDt;
      p.y += p.vy * safeDt;
      p.vy += 320 * safeDt;
      p.t += safeDt;
      if (p.t >= p.life) this.particles.splice(i, 1);
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      this.popups[i].t += safeDt;
      if (this.popups[i].t >= this.popups[i].life) this.popups.splice(i, 1);
    }

    if (this.turnTransition) {
      this.turnTransition.t += safeDt;
      if (this.turnTransition.t >= TURN_TRANSITION_DUR) this.turnTransition = null;
    }

    if (this.status === 'scanning' && this.checkoutScan) {
      this.checkoutScan.t += safeDt;
      const frac = Math.min(1, this.checkoutScan.t / this.checkoutScan.dur);
      const nextScanned = Math.floor(frac * this.checkoutScan.items.length);
      if (nextScanned > this.checkoutScan.scanned) {
        this.checkoutScan.scanned = nextScanned;
        this._emit('scanBeep', { idx: nextScanned });
      }
      if (this.checkoutScan.t >= this.checkoutScan.dur) {
        if (this.gameMode === 'sweep') {
          this._advanceSweepWave();
          return;
        }
        this.timeBonus = this.maxTimer > 0 ? Math.floor(this.levelTimer * 10) : 0;
        const cleanBonus = this.mistakes === 0 ? (this.shopperDef.cleanBonus || 100) : 0;
        this.score += 500 + this.timeBonus + cleanBonus;
        this.starsEarned = this.computeStars();
        this.status = this.levelIdx + 1 < LEVELS.length ? 'level_clear' : 'victory';
        this._emit('fanfare', { status: this.status, stars: this.starsEarned });
      }
      return;
    }

    if (this.status !== 'play') return;

    if (this.maxTimer > 0) {
      this.levelTimer -= safeDt;
      const sec = Math.ceil(this.levelTimer);
      if (sec <= 10 && sec > 0 && sec < this.lastWarnSec) {
        this.lastWarnSec = sec;
        this._emit('timerWarn', { sec });
      }
      if (this.levelTimer <= 0) {
        this.levelTimer = 0;
        this.status = 'game_over';
        this._emit('gameOver', {});
        return;
      }
    }

    const p = this.player;
    p.turboTimer = Math.max(0, p.turboTimer - safeDt);
    p.slipTimer = Math.max(0, p.slipTimer - safeDt);
    p.slipCd = Math.max(0, p.slipCd - safeDt);

    const cor = this.currentCorridor();
    const moveDir = input.moveDir || 0;
    const turbo = p.turboTimer > 0;
    const wantsSprint = (Boolean(input.sprint) || turbo) && moveDir !== 0;
    const canSprint = turbo || p.stamina > 5 || (p.sprinting && p.stamina > 0.5);
    p.sprinting = wantsSprint && canSprint;

    if (p.sprinting && !turbo) {
      p.stamina = Math.max(0, p.stamina - (this.shopperDef.staminaDrain || 28) * safeDt);
      p.staminaCd = 0.32;
    } else if (turbo) {
      p.stamina = 100;
    } else if (p.staminaCd > 0) {
      p.staminaCd = Math.max(0, p.staminaCd - safeDt);
    } else {
      p.stamina = Math.min(100, p.stamina + 24 * safeDt);
    }

    const slipFactor = p.slipTimer > 0 ? 0.56 : 1.0;
    const sprintMult = turbo ? Math.max(1.88, p.sprintMult * 1.1) : (p.sprinting ? p.sprintMult : 1.0);
    const spd = p.speed * sprintMult * slipFactor;
    const prevZ = p.z;
    const prevX = p.x;
    if (moveDir !== 0) {
      p.z = Math.max(0, Math.min(cor.length, p.z + moveDir * spd * safeDt));
      p.walkPhase += safeDt * (p.sprinting ? 12.5 : 8.5);
      this._stepFloorItems();
    }

    // Exact dt-invariant lateral lane & 3D follow-camera integration (60Hz === 120Hz!)
    p.x = expLerp(p.x, p.targetX, 11.5, safeDt);
    this.camera.x = expTrackLinear(this.camera.x, prevX * 0.72, p.x * 0.72, 10.5, safeDt);
    this.camera.z = expTrackLinear(this.camera.z, prevZ - CAM_BACK, p.z - CAM_BACK, 10.5, safeDt);
    this.camera.y = CAM_HEIGHT;

    if (cor.hasCheckout && Math.abs(p.z - cor.checkoutZ) < 75) {
      this.triggerCheckout();
    }
  }
}
