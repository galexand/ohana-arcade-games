/**
 * Ohana Arcade • Carbon v3 Shared Arcade VFX, Trauma Screen-Shake, Hit-Stop & Confetti System
 */

import { clamp, halton, hash01, TAU } from './math.js';

export function createFxSystem() {
  const particles = [];
  const rings = [];
  const callouts = [];
  let trauma = 0;
  let hitStop = 0;
  let timeScale = 1;
  let timeScaleTimer = 0;
  let clock = 0;

  return {
    particles,
    rings,
    callouts,
    get shakeX() {
      if (trauma <= 0.001) return 0;
      const mag = trauma * trauma * 16;
      return Math.sin(clock * 79.3) * mag;
    },
    get shakeY() {
      if (trauma <= 0.001) return 0;
      const mag = trauma * trauma * 16;
      return Math.cos(clock * 71.7) * mag;
    },
    get hitStop() {
      return hitStop;
    },
    get timeScale() {
      return timeScaleTimer > 0 ? timeScale : 1;
    },
    clear() {
      particles.length = 0;
      rings.length = 0;
      callouts.length = 0;
      trauma = 0;
      hitStop = 0;
      timeScale = 1;
      timeScaleTimer = 0;
    },
    addTrauma(amount = 0.35) {
      trauma = clamp(trauma + amount, 0, 1);
    },
    triggerHitStop(seconds = 0.06) {
      hitStop = Math.max(hitStop, seconds);
    },
    triggerSlowMo(scale = 0.35, duration = 0.5) {
      timeScale = scale;
      timeScaleTimer = Math.max(timeScaleTimer, duration);
    },
    burst(x, y, color = '#facc15', count = 12, speed = 160, opts = {}) {
      const {
        z = 0,
        vzBase = 0,
        gravity = 0,
        sizeMin = 2.5,
        sizeMax = 5.5,
        lifeMin = 0.32,
        lifeMax = 0.68,
        drag = 3.0,
      } = opts;
      for (let i = 0; i < count; i++) {
        const ang = (TAU * i) / count + (Math.random() - 0.5) * 0.45;
        const spd = speed * (0.45 + Math.random() * 0.75);
        const life = lifeMin + Math.random() * (lifeMax - lifeMin);
        particles.push({
          x,
          y,
          z,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          vz: vzBase > 0 ? vzBase * (0.6 + Math.random() * 0.7) : 0,
          gravity,
          drag,
          color,
          size: sizeMin + Math.random() * (sizeMax - sizeMin),
          life,
          maxLife: life,
        });
      }
    },
    ring(x, y, color = '#38bdf8', maxR = 90, duration = 0.36, z = 0) {
      rings.push({ x, y, z, r: 10, maxR, color, life: duration, maxLife: duration });
    },
    callout(x, y, text, color = '#fde047', duration = 1.1, z = 0) {
      callouts.push({ x, y, z, text, color, life: duration, maxLife: duration });
    },
    /**
     * Advances FX state. Returns effective simulation dt (`0` during hitStop, scaled during slowMo).
     */
    step(rawDt) {
      const dt = clamp(rawDt, 0, 0.05);
      clock += dt;
      trauma = Math.max(0, trauma - dt * 2.1);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z = Math.max(0, p.z + p.vz * dt);
        if (p.gravity) p.vz -= p.gravity * dt;
        if (p.drag) {
          const d = Math.exp(-p.drag * dt);
          p.vx *= d;
          p.vy *= d;
        }
        p.life -= dt;
        if (p.life <= 0) particles.splice(i, 1);
      }

      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i];
        r.life -= dt;
        r.r = r.maxR * (1 - Math.max(0, r.life / r.maxLife));
        if (r.life <= 0) rings.splice(i, 1);
      }

      for (let i = callouts.length - 1; i >= 0; i--) {
        const c = callouts[i];
        if (c.z !== undefined && c.z > 0) c.z += 36 * dt;
        else c.y -= 36 * dt;
        c.life -= dt;
        if (c.life <= 0) callouts.splice(i, 1);
      }

      if (hitStop > 0) {
        hitStop = Math.max(0, hitStop - dt);
        return 0;
      }
      if (timeScaleTimer > 0) {
        timeScaleTimer = Math.max(0, timeScaleTimer - dt);
        return dt * timeScale;
      }
      return dt;
    },
    draw2D(ctx) {
      for (const r of rings) {
        const t = Math.max(0, r.life / r.maxLife);
        ctx.save();
        ctx.globalAlpha = t;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 2 + t * 5;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.r, 0, TAU);
        ctx.stroke();
        ctx.restore();
      }
      for (const p of particles) {
        const t = Math.max(0, p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = t;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.45 + 0.55 * t), 0, TAU);
        ctx.fill();
        ctx.restore();
      }
      for (const c of callouts) {
        const t = Math.max(0, c.life / c.maxLife);
        const pop = t > 0.82 ? 1 + (1 - t) * 1.4 : 1;
        ctx.save();
        ctx.globalAlpha = Math.min(1, t * 1.45);
        ctx.translate(c.x, c.y);
        ctx.scale(pop, pop);
        ctx.font = '900 20px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.88)';
        ctx.lineWidth = 4.5;
        ctx.strokeText(c.text, 0, 0);
        ctx.fillStyle = c.color;
        ctx.fillText(c.text, 0, 0);
        ctx.restore();
      }
    },
  };
}

/**
 * Resize-invariant procedural victory confetti overlay (uses Halton + hash01, zero allocations).
 */
const CONFETTI_PALETTE = ['#facc15', '#38bdf8', '#f472b6', '#4ade80', '#fb923c', '#a855f7'];
export function drawConfettiOverlay(ctx, viewW, viewH, time, count = 48) {
  for (let i = 1; i <= count; i++) {
    const baseX = halton(i, 2);
    const baseY = halton(i, 3);
    const speed = 0.10 + hash01(i * 3.7) * 0.14;
    const sway = Math.sin(time * (1.3 + hash01(i * 5.1)) + i) * 0.028;
    const x = ((baseX + sway + 1) % 1) * viewW;
    const y = ((baseY + time * speed) % 1) * viewH;
    const rot = time * (2.2 + (i % 4)) + i;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = CONFETTI_PALETTE[i % CONFETTI_PALETTE.length];
    ctx.fillRect(-5, -2.5, 10, 5);
    ctx.restore();
  }
}
