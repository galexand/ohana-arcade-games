import { lerpAngle, resolveCircleAABB } from '../../../shared/engine.js';
import { getShopper } from '../data/products.js';
import { findNearestAccessPoint, findPath } from './pathfinding.js';

const NPC_STYLES = [
  { coat: '#f97316', hair: '#451a03', skin: '#f5cfa0', cart: '#94a3b8' },
  { coat: '#ec4899', hair: '#1e1b4b', skin: '#e8be92', cart: '#cbd5e1' },
  { coat: '#10b981', hair: '#92400e', skin: '#f3d2b3', cart: '#94a3b8' },
  { coat: '#8b5cf6', hair: '#1f2937', skin: '#d8a57a', cart: '#cbd5e1' },
  { coat: '#eab308', hair: '#78350f', skin: '#f8dfc2', cart: '#94a3b8' },
];

export function createNpcs(level, navGrid, rng = Math.random) {
  const count = level.npcCount || 0;
  if (count <= 0) return [];
  const npcs = [];
  const shelves = level.shelves;

  for (let i = 0; i < count; i++) {
    const shelf = shelves[(i * 2 + 1) % shelves.length];
    const access = findNearestAccessPoint(
      navGrid,
      shelf,
      level.width * ((i % 2 === 0) ? 0.25 : 0.75),
      level.height * 0.5 + ((i % 3) - 1) * 90,
      54,
    );
    const style = NPC_STYLES[i % NPC_STYLES.length];
    npcs.push({
      id: `npc-${i}`,
      x: access.x,
      y: access.y,
      vx: 0,
      vy: 0,
      r: 20,
      speed: 92 + (i % 3) * 16 + rng() * 10,
      facingAngle: Math.PI * 0.5,
      walkPhase: rng() * Math.PI * 2,
      path: [],
      pauseTimer: 0.4 + rng() * 1.4,
      style,
      bumpCooldown: 0,
    });
  }
  return npcs;
}

function chooseNpcTarget(npc, state) {
  const shelves = state.level.shelves;
  if (shelves.length === 0) return [];
  const shelf = shelves[Math.floor(Math.random() * shelves.length)];
  const access = findNearestAccessPoint(
    state.navGrid,
    shelf,
    npc.x + (Math.random() - 0.5) * 180,
    npc.y + (Math.random() - 0.5) * 180,
    52,
  );
  return findPath(state.navGrid, npc.x, npc.y, access.x, access.y);
}

export function stepNpcs(state, dt) {
  const npcs = state.npcs;
  if (!npcs || npcs.length === 0) return;

  const p = state.player;
  const shopperDef = getShopper(state.shopper);
  const obstacles = [...state.level.shelves, state.level.checkout];

  for (let i = 0; i < npcs.length; i++) {
    const npc = npcs[i];
    npc.bumpCooldown = Math.max(0, npc.bumpCooldown - dt);

    if (npc.pauseTimer > 0) {
      npc.pauseTimer -= dt;
      npc.vx *= Math.exp(-10 * dt);
      npc.vy *= Math.exp(-10 * dt);
      if (npc.pauseTimer <= 0) {
        npc.path = chooseNpcTarget(npc, state);
      }
    } else if (npc.path.length > 0) {
      const wp = npc.path[0];
      const dx = wp.x - npc.x;
      const dy = wp.y - npc.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 18) {
        npc.path.shift();
        if (npc.path.length === 0) {
          npc.pauseTimer = 1.1 + Math.random() * 1.6;
        }
      } else {
        const tx = (dx / dist) * npc.speed;
        const ty = (dy / dist) * npc.speed;
        npc.vx += (tx - npc.vx) * (1 - Math.exp(-7 * dt));
        npc.vy += (ty - npc.vy) * (1 - Math.exp(-7 * dt));
      }
    } else {
      npc.pauseTimer = 0.8 + Math.random() * 0.8;
    }

    // Soft NPC-to-NPC separation
    for (let j = i + 1; j < npcs.length; j++) {
      const other = npcs[j];
      const dx = npc.x - other.x;
      const dy = npc.y - other.y;
      const dist = Math.hypot(dx, dy);
      const minDist = npc.r + other.r + 6;
      if (dist > 0.01 && dist < minDist) {
        const push = (minDist - dist) * 0.5;
        const nx = dx / dist;
        const ny = dy / dist;
        npc.x += nx * push;
        npc.y += ny * push;
        other.x -= nx * push;
        other.y -= ny * push;
      }
    }

    npc.x += npc.vx * dt;
    npc.y += npc.vy * dt;
    npc.x = Math.max(npc.r + 12, Math.min(state.level.width - npc.r - 12, npc.x));
    npc.y = Math.max(npc.r + 12, Math.min(state.level.height - npc.r - 12, npc.y));

    for (const box of obstacles) {
      const res = resolveCircleAABB(npc.x, npc.y, npc.r, box);
      if (res.hit) {
        npc.x = res.x;
        npc.y = res.y;
      }
    }

    const spd = Math.hypot(npc.vx, npc.vy);
    if (spd > 8) {
      npc.facingAngle = lerpAngle(npc.facingAngle, Math.atan2(npc.vy, npc.vx), 10, dt);
      npc.walkPhase += dt * spd * 0.05;
    }

    // Elastic bump with player (Lilo's Ohana Cart perk glides past without knockback!)
    const pdx = p.x - npc.x;
    const pdy = p.y - npc.y;
    const pDist = Math.hypot(pdx, pdy);
    const minPD = p.r + npc.r;
    if (pDist < minPD) {
      const nx = pDist > 0.01 ? pdx / pDist : 1;
      const ny = pDist > 0.01 ? pdy / pDist : 0;
      const overlap = minPD - pDist;
      const pShare = shopperDef.bumpImmune ? 0.35 : 0.65;
      p.x += nx * overlap * pShare;
      p.y += ny * overlap * pShare;
      npc.x -= nx * overlap * (1 - pShare);
      npc.y -= ny * overlap * (1 - pShare);

      if (p.bumpCooldown <= 0 && npc.bumpCooldown <= 0) {
        p.bumpCooldown = 0.72;
        npc.bumpCooldown = 0.72;
        if (shopperDef.bumpImmune) {
          npc.vx -= nx * 125;
          npc.vy -= ny * 125;
        } else {
          state.bumpsCount = (state.bumpsCount || 0) + 1;
          p.vx += nx * 135;
          p.vy += ny * 135;
          npc.vx -= nx * 70;
          npc.vy -= ny * 70;
          p.wobble = 0.65;
          state.screenShake = Math.max(state.screenShake, 3.5);
          state.events.push({ type: 'bump', x: (p.x + npc.x) * 0.5, y: (p.y + npc.y) * 0.5 });
        }
      }
    }
  }
}
