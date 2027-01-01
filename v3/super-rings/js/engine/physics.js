import { getSkinDef } from '../data/skins.js';
import {
  BALL_R,
  GRAVITY,
  JUMP_VY,
  MAX_SPEED,
  buildLevel,
  createEndlessCourse,
  extendEndlessChunk,
} from './levels.js';
import { CAM_BACK, CAM_HEIGHT, CAM_EASE_XZ, CAM_EASE_Y, platformTopAt } from './camera.js';

export const MOVE_EASE = 0.2;
export const AIR_MOVE_EASE = 0.11;
export const COYOTE_FRAMES = 10;
export const JUMP_BUFFER_FRAMES = 10;
export const LAND_TOL = 8;
export const SLOPE_SNAP = 18;
export const FOOT_TOL = 22;
export const SLOPE_ACCEL = 0.36;
export const SLOPE_SIDE_ACCEL = 0.18;
export const BOOST_DECAY = 0.962;
export const DOUBLE_JUMP_VY = 15.8;
export const BOUNCE_VY = 26.2;
export const SPEED_PAD_BOOST = 7.4;

export const DASH_BOOST_VZ = 8.8;
export const DASH_HANG_FRAMES = 10;
export const DASH_COOLDOWN_FRAMES = 72;
export const MAGNET_ORB_FRAMES = 420;

function footprintContains(p, x, z, tol = 0) {
  return x > p.x - p.hx - tol && x < p.x + p.hx + tol && z > p.z - p.hz - tol && z < p.z + p.hz + tol;
}

export class SuperRingsWorld {
  constructor(levelNum = 1, { onEvent = null, langT = (k) => k, mode = 'campaign', skinId = 'classic', seed = 2027 } = {}) {
    this.onEvent = onEvent;
    this.t = langT;
    this.skinId = skinId || 'classic';
    this.skin = getSkinDef(this.skinId);
    this.seed = seed;
    if (mode === 'endless') {
      this.loadEndless(seed);
    } else {
      this.loadLevel(levelNum);
    }
  }

  _emit(type, payload) {
    if (this.onEvent) this.onEvent(type, payload);
  }

  setSkin(skinId) {
    this.skinId = skinId || 'classic';
    this.skin = getSkinDef(this.skinId);
    this.maxHearts = 3 + (this.skin.extraHearts || 0);
    if (this.player) {
      this.player.maxAirJumps = this.skin.airJumps || 1;
      if (this.player.grounded) {
        this.player.airJumpsLeft = this.player.maxAirJumps;
        this.player.doubleJumpReady = this.player.airJumpsLeft > 0;
      }
    }
  }

  _resetWorldState() {
    this.theme = this.level.theme;
    this.status = 'play'; // 'play' | 'complete' | 'champion' | 'endlessOver'
    this.levelT = 0;
    this.timeSec = 0;
    this.respawnT = 0;
    this.flashT = 0;
    this.shakeT = 0;
    this.score = 0;
    this.ringsPassed = 0;
    this.ringCombo = 0;
    this.maxCombo = 0;
    this.starsEarned = 0;
    this.maxZ = 0;
    this.distanceM = 0;
    this.msg = '';
    this.msgT = 0;

    this.maxHearts = 3 + (this.skin.extraHearts || 0);
    const maxAirJumps = this.skin.airJumps || 1;

    this.player = {
      x: 0, y: BALL_R, z: 0,
      vx: 0, vy: 0, vz: 0,
      boostVx: 0, boostVz: 0,
      tumble: 0, tumbleRate: 0,
      hearts: this.maxHearts,
      invuln: 0,
      squash: 0,
      spin: 0,
      grounded: true,
      groundPlatform: this.level.platforms[0],
      framesSinceGrounded: 0,
      jumpBuffer: 0,
      maxAirJumps,
      airJumpsLeft: maxAirJumps,
      doubleJumpReady: true,
      dashCd: 0,
      dashMaxCd: Math.max(20, Math.round(DASH_COOLDOWN_FRAMES * (this.skin.dashCdMult || 1))),
      dashHangT: 0,
      magnetTimer: 0,
      checkpointIdx: 0,
    };

    this.camera = { x: 0, y: BALL_R + CAM_HEIGHT, z: -CAM_BACK };
    this.trail = [];
    this.particles = [];
    this.shockwaves = [];
    this.popups = [];
  }

  loadLevel(levelNum) {
    this.mode = 'campaign';
    this.level = buildLevel(levelNum);
    this._resetWorldState();
  }

  loadEndless(seed = this.seed) {
    this.mode = 'endless';
    this.seed = seed;
    this.level = createEndlessCourse(seed);
    this._resetWorldState();
  }

  _isPlatformSolid(p) {
    return !(p.crumble && p.crumble.state === 'gone');
  }

  _updateMovingAndCrumblingPlatforms() {
    for (const p of this.level.platforms) {
      p.prevX = p.x;
      p.prevZ = p.z;
      p.shakeX = 0;
      if (p.moving) {
        const off = Math.sin(this.levelT * p.moving.spd + p.moving.phase) * p.moving.amp;
        if (p.moving.axis === 'x') p.x = p.moving.baseX + off;
        else p.z = p.moving.baseZ + off;
      }
      if (p.crumble) {
        if (p.crumble.state === 'shaking') {
          p.crumble.timer--;
          p.shakeX = Math.sin(this.levelT * 1.4) * 4.5;
          if (p.crumble.timer <= 0) {
            p.crumble.state = 'gone';
            p.crumble.timer = 180; // 3s regen
            this._emit('crumble', {});
          }
        } else if (p.crumble.state === 'gone') {
          p.crumble.dropY = Math.min(260, p.crumble.dropY + 14);
          p.crumble.timer--;
          if (p.crumble.timer <= 0) {
            p.crumble.state = 'solid';
            p.crumble.dropY = 0;
          }
        }
      }
    }
    // Keep checkpoints anchored to moving platforms in campaign mode
    if (!this.level.endless) {
      for (const c of this.level.checkpoints) {
        const plat = this.level.platforms[c.platformIdx];
        if (plat) {
          c.x = plat.x;
          c.z = plat.z;
          c.h = plat.h;
        }
      }
    }
  }

  _becomeAirborne(vy, consumeAirJump = false) {
    const p = this.player;
    p.vy = vy;
    p.grounded = false;
    p.groundPlatform = null;
    p.framesSinceGrounded = COYOTE_FRAMES + 1;
    p.squash = 1;
    p.tumbleRate = 0.14 + Math.max(0, vy - JUMP_VY) * 0.015;
    if (consumeAirJump) {
      if (p.airJumpsLeft <= 0 && p.doubleJumpReady) p.airJumpsLeft = 1;
      p.airJumpsLeft = Math.max(0, p.airJumpsLeft - 1);
      p.doubleJumpReady = p.airJumpsLeft > 0;
    }
  }

  _tryJump() {
    const p = this.player;
    const canGroundJump = p.grounded || p.framesSinceGrounded <= COYOTE_FRAMES;
    if (canGroundJump) {
      this._becomeAirborne(JUMP_VY, false);
      p.jumpBuffer = 0;
      p.airJumpsLeft = p.maxAirJumps;
      p.doubleJumpReady = p.airJumpsLeft > 0;
      this._emit('jump', {});
      return 'jump';
    }
    if (p.doubleJumpReady || p.airJumpsLeft > 0) {
      const isTriple = p.maxAirJumps >= 2 && p.airJumpsLeft === 1;
      this._becomeAirborne(DOUBLE_JUMP_VY, true);
      p.jumpBuffer = 0;
      const col = isTriple ? '#a78bfa' : '#38bdf8';
      const msgKey = isTriple ? 'tripleJumpMsg' : 'doubleJumpMsg';
      this.shockwaves.push({ x: p.x, y: p.y - BALL_R * 0.5, z: p.z, r: 16, maxR: 68, color: col, life: 22, maxLife: 22 });
      this.popups.push({ x: p.x, y: p.y + 34, z: p.z, text: this.t(msgKey), color: col, life: 36, maxLife: 36 });
      this._emit('doubleJump', { triple: isTriple });
      return isTriple ? 'triple' : 'double';
    }
    p.jumpBuffer = JUMP_BUFFER_FRAMES;
    return 'buffered';
  }

  _tryDash(moveX = 0) {
    const p = this.player;
    if (p.dashCd > 0) return false;
    const cd = Math.max(20, Math.round(DASH_COOLDOWN_FRAMES * (this.skin.dashCdMult || 1)));
    p.dashMaxCd = cd;
    p.dashCd = cd;
    p.dashHangT = DASH_HANG_FRAMES;
    p.boostVz = Math.max(p.boostVz, DASH_BOOST_VZ * (this.skin.speedMult || 1));
    p.boostVx += moveX * 2.4;
    if (!p.grounded && p.vy < 1.5) {
      p.vy = 1.5;
    }
    p.tumbleRate = Math.max(p.tumbleRate, 0.24);
    this.addBurst(p.x, p.y, p.z - 8, '#fde047', 14);
    this.shockwaves.push({ x: p.x, y: p.y, z: p.z, r: 16, maxR: 74, color: '#fde047', life: 18, maxLife: 18 });
    this.popups.push({ x: p.x, y: p.y + 32, z: p.z, text: this.t('airDashMsg'), color: '#fde047', life: 32, maxLife: 32 });
    this._emit('dash', {});
    return true;
  }

  /**
   * True raycast drop-shadow: finds highest solid platform directly beneath (x, y, z).
   */
  findShadowSurface(x, y, z) {
    let bestH = null;
    for (const p of this.level.platforms) {
      if (!this._isPlatformSolid(p)) continue;
      if (!footprintContains(p, x, z, 8)) continue;
      const top = platformTopAt(p, x, z);
      if (top <= y + 6 && (bestH === null || top > bestH)) {
        bestH = top;
      }
    }
    return bestH;
  }

  addBurst(wx, wy, wz, color, count = 14) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 1.6 + Math.random() * 4.5;
      this.particles.push({
        x: wx, y: wy, z: wz,
        vx: Math.cos(a) * spd,
        vy: 1.5 + Math.random() * 4.2,
        vz: Math.sin(a) * spd,
        life: 24 + Math.random() * 18,
        maxLife: 42,
        color,
      });
    }
  }

  _findSafeEndlessPlatform(zRef) {
    let best = this.level.platforms[0];
    let bestDist = Infinity;
    for (const plat of this.level.platforms) {
      if (plat.kind === 'launch' || plat.kind === 'bounce') continue;
      const d = Math.abs(plat.z - zRef);
      if (plat.z <= zRef + 120 && d < bestDist) {
        best = plat;
        bestDist = d;
      }
    }
    return best || this.level.platforms[0];
  }

  loseHeartAndRespawn() {
    const p = this.player;
    p.hearts--;
    this.ringCombo = 0;
    this.flashT = 10;
    this.shakeT = 14;
    this._emit('fall', {});

    if (this.mode === 'endless' && p.hearts <= 0) {
      this.status = 'endlessOver';
      this._emit('endlessOver', {
        score: this.score,
        distanceM: this.distanceM,
        ringsPassed: this.ringsPassed,
        maxCombo: this.maxCombo,
      });
      return;
    }

    if (p.hearts <= 0) p.hearts = this.maxHearts; // kid-friendly refill in campaign
    this.respawnT = 32;
    p.invuln = 64;

    // Restore all crumbled platforms so respawn path is always fresh
    for (const plat of this.level.platforms) {
      if (plat.crumble) {
        plat.crumble.state = 'solid';
        plat.crumble.timer = 0;
        plat.crumble.dropY = 0;
      }
    }

    let plat;
    if (this.mode === 'endless') {
      plat = this._findSafeEndlessPlatform(p.z);
    } else {
      const cp = this.level.checkpoints[p.checkpointIdx] || this.level.checkpoints[0];
      plat = this.level.platforms[cp.platformIdx] || this.level.platforms[0];
    }

    p.x = plat.x;
    p.z = plat.z;
    p.y = plat.h + BALL_R;
    p.vx = 0; p.vy = 0; p.vz = 0;
    p.boostVx = 0; p.boostVz = 0;
    p.tumble = 0; p.tumbleRate = 0;
    p.grounded = true;
    p.groundPlatform = plat;
    p.framesSinceGrounded = 0;
    p.airJumpsLeft = p.maxAirJumps;
    p.doubleJumpReady = true;
    p.dashCd = 0;
    p.dashHangT = 0;
    this.trail = [];
    this.snapCamera();
    this.msg = this.t(this.mode === 'endless' ? 'droneRescue' : 'respawning');
    this.msgT = 75;
    this._emit('respawn', {});
  }

  snapCamera() {
    this.camera.x = this.player.x;
    this.camera.z = this.player.z - CAM_BACK;
    this.camera.y = this.player.y + CAM_HEIGHT;
  }

  _updateEffects() {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.z += pt.vz;
      pt.vy -= 0.14;
      pt.life--;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life--;
      const frac = 1 - sw.life / sw.maxLife;
      sw.r = 14 + (sw.maxR - 14) * frac;
      if (sw.life <= 0) this.shockwaves.splice(i, 1);
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.life--;
      pop.y += 1.4;
      if (pop.life <= 0) this.popups.splice(i, 1);
    }
  }

  _streamEndlessCourse() {
    if (!this.level.endless) return;
    const p = this.player;
    const lastPlat = this.level.platforms[this.level.platforms.length - 1];
    if (lastPlat && lastPlat.z - p.z < 2600) {
      extendEndlessChunk(this.level, 10);
      this.theme = this.level.theme;
    }
    const cullZ = this.camera.z - 800;
    if (this.level.platforms.length > 26) {
      this.level.platforms = this.level.platforms.filter(
        (plat) => plat === p.groundPlatform || plat.z + plat.hz > cullZ,
      );
    }
    if (this.level.rings.length > 36) {
      this.level.rings = this.level.rings.filter((r) => r.z > cullZ);
    }
    if (this.level.orbs && this.level.orbs.length > 18) {
      this.level.orbs = this.level.orbs.filter((o) => !o.collected && o.z > cullZ);
    }
  }

  step(input = {}) {
    this._updateEffects();
    if (this.flashT > 0) this.flashT--;
    if (this.shakeT > 0) this.shakeT--;
    if (this.msgT > 0) this.msgT--;

    if (this.status !== 'play') return;

    this.levelT++;
    this.timeSec += 1 / 60;
    const p = this.player;
    if (p.squash > 0) p.squash = Math.max(0, p.squash - 0.06);
    if (p.dashCd > 0) p.dashCd--;
    if (p.dashHangT > 0) p.dashHangT--;
    if (p.magnetTimer > 0) p.magnetTimer--;

    if (input.jumpPressed) this._tryJump();
    if (input.jumpReleased && p.vy > 7.5 && p.tumbleRate < 0.25) {
      // Variable jump height: quick tap produces a tight hop
      p.vy *= 0.62;
    }
    if (input.dashPressed) {
      this._tryDash(input.moveX || 0);
    }

    if (p.jumpBuffer > 0) {
      p.jumpBuffer--;
      if (p.grounded || p.framesSinceGrounded <= COYOTE_FRAMES) {
        this._tryJump();
      }
    }

    if (this.respawnT > 0) {
      this.respawnT--;
      this._updateCamera();
      return;
    }
    if (p.invuln > 0) p.invuln--;

    this._updateMovingAndCrumblingPlatforms();

    // Carry ball with moving platform
    if (p.grounded && p.groundPlatform && p.groundPlatform.moving) {
      p.x += p.groundPlatform.x - p.groundPlatform.prevX;
      p.z += p.groundPlatform.z - p.groundPlatform.prevZ;
    }

    const topSpeed = MAX_SPEED * (this.skin.speedMult || 1);
    const dvx = (input.moveX || 0) * topSpeed;
    const dvz = (input.moveZ || 0) * topSpeed;
    const ease = p.grounded ? MOVE_EASE : AIR_MOVE_EASE;
    p.vx += (dvx - p.vx) * ease;
    p.vz += (dvz - p.vz) * ease;

    if (p.grounded && p.groundPlatform) {
      const gp = p.groundPlatform;
      if (gp.slopeZ) p.boostVz -= gp.slopeZ * SLOPE_ACCEL;
      if (gp.slopeX) p.boostVx -= gp.slopeX * SLOPE_SIDE_ACCEL;
    }

    const prevX = p.x;
    const prevY = p.y;
    const prevZ = p.z;
    const prevBottom = p.y - BALL_R;

    p.x += p.vx + p.boostVx;
    p.z += p.vz + p.boostVz;
    p.boostVx *= BOOST_DECAY;
    p.boostVz *= BOOST_DECAY;
    p.spin += 0.04 + Math.hypot(p.vx + p.boostVx, p.vz + p.boostVz) * 0.025;

    if (p.z > this.maxZ) {
      this.maxZ = p.z;
      this.distanceM = Math.max(0, Math.round(this.maxZ / 12));
    }

    if (!p.grounded) {
      const effGrav = p.dashHangT > 0 ? GRAVITY * 0.12 : GRAVITY * (this.skin.gravMult || 1);
      p.vy -= effGrav;
      p.y += p.vy;
      p.tumble += p.tumbleRate;
    } else {
      p.vy = 0;
    }

    const curBottom = p.y - BALL_R;
    let landed = null;
    let landedTop = -Infinity;

    // Swept vertical landing check prevents teleporting up through platform undersides
    for (const plat of this.level.platforms) {
      if (!this._isPlatformSolid(plat)) continue;
      if (!footprintContains(plat, p.x, p.z, FOOT_TOL)) continue;
      if (p.vy > 0.6) continue;
      const top = platformTopAt(plat, p.x, p.z);
      const wasAboveOrNear = prevBottom >= top - (p.grounded ? SLOPE_SNAP : LAND_TOL + 10);
      const nowAtOrBelow = curBottom <= top + (p.grounded ? SLOPE_SNAP : LAND_TOL);
      if (wasAboveOrNear && nowAtOrBelow) {
        if (top > landedTop) {
          landed = plat;
          landedTop = top;
        }
      } else if (!p.grounded && curBottom < top - 16 && prevBottom < top - 16 && p.y > top - 44) {
        if (Math.abs(prevZ - plat.z) > plat.hz + 2) {
          p.vz *= -0.3;
          p.boostVz = 0;
          p.z = prevZ;
        } else if (Math.abs(prevX - plat.x) > plat.hx + 2) {
          p.vx *= -0.3;
          p.boostVx = 0;
          p.x = prevX;
        }
      }
    }

    const padMult = this.skin.padMult || 1;
    if (landed) {
      const wasAir = !p.grounded;
      p.y = landedTop + BALL_R;
      p.vy = 0;
      p.grounded = true;
      p.groundPlatform = landed;
      p.framesSinceGrounded = 0;
      p.airJumpsLeft = p.maxAirJumps;
      p.doubleJumpReady = true;
      if (wasAir) {
        p.squash = 1;
        p.tumble = 0;
        p.tumbleRate = 0;
        p.boostVx *= 0.4;
        p.boostVz *= 0.4;
        this._emit('land', {});
      }

      if (landed.kind === 'launch' && landed.launch) {
        this._becomeAirborne(landed.launch.vy * padMult, false);
        p.boostVz = landed.launch.vzBoost * padMult;
        this.addBurst(p.x, landedTop + 6, p.z, '#fb923c', 18);
        this.shockwaves.push({ x: p.x, y: landedTop + 4, z: p.z, r: 20, maxR: 92, color: '#fb923c', life: 24, maxLife: 24 });
        this._emit('launch', {});
      } else if (landed.kind === 'bounce') {
        this._becomeAirborne(BOUNCE_VY * padMult, false);
        p.airJumpsLeft = p.maxAirJumps;
        p.doubleJumpReady = true;
        this.addBurst(p.x, landedTop + 6, p.z, '#f472b6', 16);
        this.shockwaves.push({ x: p.x, y: landedTop + 4, z: p.z, r: 18, maxR: 84, color: '#f472b6', life: 22, maxLife: 22 });
        this._emit('bouncePad', {});
      } else if (landed.kind === 'speed') {
        const targetBoost = SPEED_PAD_BOOST * padMult;
        if (p.boostVz < targetBoost) {
          p.boostVz = targetBoost;
          this.msg = this.t('speedBoost');
          this.msgT = 40;
          this._emit('speedPad', {});
        }
      } else if (landed.kind === 'crumble' && landed.crumble && landed.crumble.state === 'solid') {
        landed.crumble.state = 'shaking';
        landed.crumble.timer = 44; // ~0.73s warning shake
      }
    } else {
      p.grounded = false;
      p.groundPlatform = null;
      p.framesSinceGrounded++;
    }

    // Record ribbon trail when fast, dashing, or airborne
    if (!p.grounded || p.dashHangT > 0 || Math.hypot(p.boostVx, p.boostVz) > 1.2) {
      this.trail.push({ x: p.x, y: p.y, z: p.z, life: 16, dash: p.dashHangT > 0 });
      if (this.trail.length > 22) this.trail.shift();
    }
    for (let i = this.trail.length - 1; i >= 0; i--) {
      this.trail[i].life--;
      if (this.trail[i].life <= 0) this.trail.splice(i, 1);
    }

    // Fall out of bounds
    if (p.y < this.level.deathY) {
      this.loseHeartAndRespawn();
      return;
    }

    // Checkpoints (Campaign)
    if (p.grounded && !this.level.endless) {
      this.level.checkpoints.forEach((c, idx) => {
        if (c.hit) return;
        if (Math.abs(p.x - c.x) < c.size * 0.72 + BALL_R && Math.abs(p.z - c.z) < c.size * 0.72 + BALL_R) {
          c.hit = true;
          p.checkpointIdx = idx;
          this.msg = this.t('checkpointHit');
          this.msgT = 55;
          this.addBurst(c.x, c.h + 8, c.z, '#2dd4bf', 14);
          this._emit('checkpoint', {});
        }
      });
    }

    // Carbon v3: 3D Power Orbs (Wing Reset & Ring Magnet)
    if (this.level.orbs) {
      for (const o of this.level.orbs) {
        if (o.collected) continue;
        const d3 = Math.hypot(p.x - o.x, p.y - o.y, p.z - o.z);
        if (d3 < BALL_R + o.r + 14) {
          o.collected = true;
          this.score += Math.round(150 * (this.skin.scoreMult || 1));
          if (o.kind === 'wing') {
            p.airJumpsLeft = p.maxAirJumps;
            p.doubleJumpReady = true;
            p.dashCd = 0;
            if (!p.grounded && p.vy < 11.5) p.vy = 11.5;
            this.addBurst(o.x, o.y, o.z, '#38bdf8', 18);
            this.shockwaves.push({ x: o.x, y: o.y, z: o.z, r: 14, maxR: 72, color: '#38bdf8', life: 20, maxLife: 20 });
            this.popups.push({ x: o.x, y: o.y + 26, z: o.z, text: this.t('wingOrbMsg'), color: '#38bdf8', life: 40, maxLife: 40 });
          } else {
            p.magnetTimer = MAGNET_ORB_FRAMES;
            this.addBurst(o.x, o.y, o.z, '#c084fc', 18);
            this.shockwaves.push({ x: o.x, y: o.y, z: o.z, r: 14, maxR: 76, color: '#c084fc', life: 20, maxLife: 20 });
            this.popups.push({ x: o.x, y: o.y + 26, z: o.z, text: this.t('magnetOrbMsg'), color: '#c084fc', life: 40, maxLife: 40 });
          }
          this._emit('orbPickup', { kind: o.kind });
        }
      }
    }

    // Rings, Magnetic Pull & Swept Z-Plane Hoop Intersection
    const magnetR = Math.max(this.skin.magnetR || 0, p.magnetTimer > 0 ? 78 : 0);
    const tolScale = 0.85 + (this.skin.ringTolBonus || 0);
    const goldMult = this.skin.goldMult || 3;
    const scoreMult = this.skin.scoreMult || 1;

    for (const r of this.level.rings) {
      if (r.passed) continue;

      if (magnetR > 0) {
        const d3 = Math.hypot(p.x - r.x, p.y - r.y, p.z - r.z);
        if (d3 < r.r + magnetR + 65) {
          const pull = p.magnetTimer > 0 ? 0.24 : 0.15;
          r.x += (p.x - r.x) * pull;
          r.y += (p.y - r.y) * pull;
        }
      }

      const hitR = r.r * tolScale;
      const distXZ = Math.hypot(p.x - r.x, p.z - r.z);
      let hit = distXZ < hitR && Math.abs(p.y - r.y) < hitR;

      // Swept Z-plane crossing prevents high-speed launch/dash tunneling past rings
      if (!hit && prevZ !== p.z) {
        const crossed = (prevZ <= r.z && p.z >= r.z) || (prevZ >= r.z && p.z <= r.z);
        if (crossed) {
          const tCross = (r.z - prevZ) / (p.z - prevZ);
          const ix = prevX + (p.x - prevX) * tCross;
          const iy = prevY + (p.y - prevY) * tCross;
          if (Math.hypot(ix - r.x, iy - r.y) < hitR * 1.08) {
            hit = true;
          }
        }
      }

      if (hit) {
        r.passed = true;
        this.ringsPassed++;
        this.ringCombo++;
        if (this.ringCombo > this.maxCombo) this.maxCombo = this.ringCombo;
        const basePts = r.gold ? 100 * goldMult : 100;
        const pts = Math.round(basePts * this.ringCombo * scoreMult);
        this.score += pts;
        this.addBurst(r.x, r.y, r.z, r.gold ? '#facc15' : this.theme.accent, r.gold ? 22 : 14);
        this.shockwaves.push({ x: r.x, y: r.y, z: r.z, r: r.r * 0.7, maxR: r.r * 1.9, color: r.gold ? '#facc15' : '#4ade80', life: 22, maxLife: 22 });
        const label = r.gold ? this.t('goldRing', { n: pts }) : `+${pts}${this.ringCombo > 1 ? ` x${this.ringCombo}` : ''}`;
        this.popups.push({ x: r.x, y: r.y + 26, z: r.z, text: label, color: r.gold ? '#facc15' : '#4ade80', life: 42, maxLife: 42 });
        this._emit(r.gold ? 'goldRing' : 'ringPass', { combo: this.ringCombo, pts });
      }
    }

    // Stream Endless Skyway chunks or check Campaign Goal Portal
    if (this.level.endless) {
      this._streamEndlessCourse();
    } else if (p.grounded && this.level.goal) {
      const g = this.level.goal;
      if (Math.hypot(p.x - g.x, p.z - g.z) < 92) {
        this._completeLevel();
      }
    }

    this._updateCamera();
  }

  _updateCamera() {
    const p = this.player;
    this.camera.x += (p.x - this.camera.x) * CAM_EASE_XZ;
    this.camera.z += ((p.z - CAM_BACK) - this.camera.z) * CAM_EASE_XZ;
    this.camera.y += ((p.y + CAM_HEIGHT) - this.camera.y) * CAM_EASE_Y;
  }

  _completeLevel() {
    const missed = this.level.ringCount - this.ringsPassed;
    let stars = 1;
    if (missed === 0 && this.player.hearts >= this.maxHearts) stars = 3;
    else if (this.player.hearts >= 2) stars = 2;
    this.starsEarned = stars;
    this.score += 500 + this.player.hearts * 150;
    this.status = this.level.n >= 20 ? 'champion' : 'complete';
    this._emit(this.status === 'champion' ? 'champion' : 'levelDone', { stars, score: this.score, timeSec: this.timeSec });
  }
}
