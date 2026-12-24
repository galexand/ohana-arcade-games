import { LEVELS } from '../data/levels.js';
import { getProduct } from '../data/products.js';
import { ENTRY_Z, TURN_WINDOW, buildLevelGraph } from './corridors.js';
import { CAM_BACK, CAM_HEIGHT, CAM_EASE } from '../render/camera.js';

export const TURN_TRANSITION_DUR = 0.36;
export const CHECKOUT_SCAN_DUR = 0.92;

export class SupermarketWorld {
  constructor({ levelIdx = 0, totalScore = 0, shopper = 'grandpa', onEvent = null, langT = (k) => k } = {}) {
    this.levelIdx = Math.max(0, Math.min(LEVELS.length - 1, levelIdx));
    this.level = LEVELS[this.levelIdx];
    this.graph = buildLevelGraph(this.levelIdx);
    this.shopper = shopper;
    this.onEvent = onEvent;
    this.t = langT;

    this.score = totalScore;
    this.levelStartScore = totalScore;
    this.streak = 0;
    this.maxStreak = 0;
    this.mistakes = 0;
    this.timeBonus = 0;
    this.starsEarned = 0;

    this.levelTimer = this.level.timer;
    this.maxTimer = this.level.timer;
    this.lastWarnSec = 999;

    this.player = {
      x: 0,
      z: 0,
      corridorId: this.graph.start,
      speed: 132,
      sprintMult: 1.55,
      walkPhase: 0,
      cart: [],
    };

    this.camera = { x: 0, y: CAM_HEIGHT, z: -CAM_BACK };
    this.turnTransition = null;
    this.flyingItems = [];
    this.particles = [];
    this.popups = [];
    this.feedback = { text: '', isWarning: false, timer: 0 };
    this.checkoutCooldown = 0;
    this.checkoutScan = null;
    this.status = 'play'; // 'play' | 'scanning' | 'level_clear' | 'game_over' | 'victory'
    this.elapsed = 0;

    this.promoKeySet = this._pickPromoSlots();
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
    const maxPromos = Math.min(2, targets.length);
    const usedIds = new Set();
    for (let i = 0; i < allMatching.length && set.size < maxPromos; i++) {
      // Deterministic spread across corridor
      const idx = (i * 5 + this.levelIdx * 3) % allMatching.length;
      const slot = allMatching[idx];
      if (!usedIds.has(slot.id)) {
        usedIds.add(slot.id);
        set.add(slot.key);
      }
    }
    return set;
  }

  currentCorridor() {
    return this.graph.corridors[this.player.corridorId];
  }

  getActiveJunction(dir) {
    const cor = this.currentCorridor();
    if (!cor) return null;
    let best = null;
    let bestDist = Infinity;
    for (const j of cor.junctions) {
      if (j.dir !== dir) continue;
      const d = Math.abs(this.player.z - j.z);
      if (d < TURN_WINDOW && d < bestDist) {
        best = j;
        bestDist = d;
      }
    }
    return best;
  }

  attemptTurn(dir) {
    if (this.status !== 'play' || this.turnTransition) return null;
    const junction = this.getActiveJunction(dir);
    if (!junction) return null;
    if (!this.graph.corridors[junction.to]) return null;

    this.player.corridorId = junction.to;
    this.player.z = junction.landingZ != null ? junction.landingZ : ENTRY_Z;
    this.player.x = 0;
    this.camera.x = 0;
    this.camera.z = this.player.z - CAM_BACK;
    this.camera.y = CAM_HEIGHT;
    this.turnTransition = { dir, t: 0 };
    this._emit('turn', { dir, to: junction.to });
    return junction;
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

    if (isRequired) {
      this.player.cart.push(entry.id);
      this.streak++;
      if (this.streak > this.maxStreak) this.maxStreak = this.streak;
      const isPromo = this.promoKeySet.has(entry.key);
      const basePts = 150 + Math.min(150, (this.streak - 1) * 25);
      const pts = isPromo ? basePts + 150 : basePts;
      this.score += pts;
      if (isPromo && this.maxTimer > 0) {
        this.levelTimer += 5;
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
      this.showFeedback(isPromo ? this.t('promoAdded', { pts }) : this.t('itemAdded', { pts }), false, 1.8);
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
      dur: CHECKOUT_SCAN_DUR,
    };
    this._emit('scanBeep', { idx: 0 });
    return true;
  }

  step(dt, input = {}) {
    const safeDt = Math.min(0.05, Math.max(0, dt));
    this.elapsed += safeDt;

    if (this.feedback.timer > 0) this.feedback.timer = Math.max(0, this.feedback.timer - safeDt);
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
        this.timeBonus = this.maxTimer > 0 ? Math.floor(this.levelTimer * 10) : 0;
        this.score += 500 + this.timeBonus;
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

    const cor = this.currentCorridor();
    const moveDir = input.moveDir || 0;
    const spd = this.player.speed * (input.sprint ? this.player.sprintMult : 1);
    if (moveDir !== 0) {
      this.player.z = Math.max(0, Math.min(cor.length, this.player.z + moveDir * spd * safeDt));
      this.player.walkPhase += safeDt * (input.sprint ? 12 : 8.5);
    }

    this.camera.x += (this.player.x - this.camera.x) * CAM_EASE;
    this.camera.z += ((this.player.z - CAM_BACK) - this.camera.z) * CAM_EASE;
    this.camera.y = CAM_HEIGHT;

    if (cor.hasCheckout && Math.abs(this.player.z - cor.checkoutZ) < 75) {
      this.triggerCheckout();
    }
  }
}
