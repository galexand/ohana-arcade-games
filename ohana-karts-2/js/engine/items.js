// Power-up box pickups, roulette spin, item activation & active hazards/projectiles.

import { getItem, rollItemForPlace } from '../data/items.js';
import { getSegmentAt } from '../data/tracks.js';
import { triggerBoost, hitRacer } from './physics.js';

export const ITEM_LANE_OFFSETS = [-0.62, 0, 0.62];

export function initItemBoxes(track) {
  const boxes = [];
  for (const seg of track.segments) {
    if (!seg.hasItemRow) continue;
    for (let laneIdx = 0; laneIdx < ITEM_LANE_OFFSETS.length; laneIdx++) {
      boxes.push({
        id: `box_${seg.index}_${laneIdx}`,
        segIndex: seg.index,
        z: seg.z,
        x: ITEM_LANE_OFFSETS[laneIdx],
        cooldown: 0,
      });
    }
  }
  return boxes;
}

export function stepItemBoxes(world, dt, callbacks = {}) {
  for (const box of world.itemBoxes) {
    if (box.cooldown > 0) {
      box.cooldown = Math.max(0, box.cooldown - dt);
      continue;
    }
    for (const r of world.racers) {
      if (r.finished || r.item || r.itemSpinT > 0) continue;
      if (Math.abs(r.x - box.x) > 0.34) continue;
      const dz = wrappedDist(world.track, r.z, box.z);
      if (Math.abs(dz) < 260) {
        box.cooldown = 4.0;
        r.itemSpinT = 0.85;
        r.itemTickAccum = 0;
        r.pendingItem = rollItemForPlace(r.place);
        callbacks.onItemTick?.(r);
        break;
      }
    }
  }

  for (const r of world.racers) {
    if (r.itemSpinT > 0) {
      r.itemSpinT = Math.max(0, r.itemSpinT - dt);
      r.itemTickAccum += dt;
      if (r.itemTickAccum >= 0.11) {
        r.itemTickAccum = 0;
        callbacks.onItemTick?.(r);
      }
      if (r.itemSpinT === 0 && r.pendingItem) {
        r.item = r.pendingItem;
        r.pendingItem = null;
        callbacks.onItemLock?.(r, r.item);
      }
    }
  }
}

export function wrappedDist(track, fromZ, toZ) {
  let d = toZ - fromZ;
  const half = track.totalLength * 0.5;
  if (d > half) d -= track.totalLength;
  if (d < -half) d += track.totalLength;
  return d;
}

export function useItem(world, racer, callbacks = {}) {
  if (!racer || !racer.item || racer.finished || racer.spinT > 0) return false;
  const itemId = racer.item;
  const def = getItem(itemId);
  racer.item = null;

  switch (itemId) {
    case 'turbo':
      triggerBoost(racer, def.duration, 1.46);
      world.spawnBurst(racer.z, racer.x, '#f97316', 14);
      callbacks.onTurbo?.(racer, 3);
      return true;

    case 'sandwich': {
      const dropZ = (racer.z - 260 + world.track.totalLength) % world.track.totalLength;
      world.hazards.push({
        id: `haz_${++world.hazardSeq}`,
        type: 'sandwich',
        ownerId: racer.id,
        z: dropZ,
        x: racer.x,
        vx: 0,
        vz: 0,
        life: 32,
      });
      callbacks.onThrow?.(racer);
      return true;
    }

    case 'coconut': {
      const shootZ = (racer.z + 240) % world.track.totalLength;
      world.hazards.push({
        id: `haz_${++world.hazardSeq}`,
        type: 'coconut',
        ownerId: racer.id,
        z: shootZ,
        x: racer.x,
        vx: 0,
        vz: Math.max(6600, racer.speed + 2600),
        life: 6.0,
      });
      callbacks.onThrow?.(racer);
      return true;
    }

    case 'homing': {
      const shootZ = (racer.z + 240) % world.track.totalLength;
      // Target racer immediately ahead in standings (or 1st place if farther back)
      const target = world.racers.find(o => o.place === Math.max(1, racer.place - 1) && o.id !== racer.id)
        || world.racers.find(o => o.id !== racer.id);
      world.hazards.push({
        id: `haz_${++world.hazardSeq}`,
        type: 'homing',
        ownerId: racer.id,
        targetId: target ? target.id : null,
        z: shootZ,
        x: racer.x,
        vx: 0,
        vz: Math.max(7600, racer.speed + 3200),
        life: 7.5,
      });
      callbacks.onThrow?.(racer);
      return true;
    }

    case 'shield':
      racer.shield = true;
      racer.shieldT = def.duration;
      triggerBoost(racer, 0.45, 1.15);
      callbacks.onShield?.(racer);
      return true;

    case 'thunder':
      world.lightningFlash = 0.55;
      callbacks.onThunder?.(racer);
      for (const other of world.racers) {
        if (other.id === racer.id || other.finished) continue;
        if (other.place < racer.place || racer.place === 1) {
          const res = hitRacer(other, 'thunder', def.duration);
          if (res === 'shrunk') {
            world.spawnBurst(other.z, other.x, '#facc15', 14);
          }
        }
      }
      return true;

    case 'star':
      racer.starT = def.duration;
      racer.invulnT = def.duration;
      racer.spinT = 0;
      racer.shrinkT = 0;
      callbacks.onStar?.(racer);
      return true;

    default:
      return false;
  }
}

export function stepHazards(world, dt, callbacks = {}) {
  const track = world.track;
  for (let i = world.hazards.length - 1; i >= 0; i--) {
    const h = world.hazards[i];
    h.life -= dt;
    if (h.life <= 0) {
      world.hazards.splice(i, 1);
      continue;
    }

    if (h.type === 'coconut' || h.type === 'homing') {
      if (h.type === 'homing' && h.targetId) {
        const target = world.racers.find(r => r.id === h.targetId && !r.finished);
        if (target) {
          const dx = target.x - h.x;
          h.x += Math.max(-2.6, Math.min(2.6, dx * 4.2)) * dt;
        }
      } else {
        const seg = getSegmentAt(track, h.z);
        h.x += h.vx * dt - seg.curve * 0.25 * dt;
        if (h.x > 1.15) { h.x = 1.15; h.vx = -Math.abs(h.vx || 1.2); }
        if (h.x < -1.15) { h.x = -1.15; h.vx = Math.abs(h.vx || 1.2); }
      }
      h.z = (h.z + h.vz * dt) % track.totalLength;
    }

    // Check collisions against racers
    let remove = false;
    for (const r of world.racers) {
      if (r.finished) continue;
      if (h.ownerId === r.id && h.type !== 'sandwich') continue;
      if (h.ownerId === r.id && h.type === 'sandwich' && h.life > 31.3) continue;
      const dz = Math.abs(wrappedDist(track, r.z, h.z));
      if (dz < 210 && Math.abs(r.x - h.x) < 0.34 && r.y < 36) {
        const outcome = hitRacer(r, 'spin', h.type === 'homing' ? 1.35 : 1.05);
        world.spawnBurst(h.z, h.x, h.type === 'coconut' ? '#22c55e' : h.type === 'homing' ? '#ef4444' : '#fde047', 12);
        callbacks.onHit?.(r, outcome, h.type);
        remove = true;
        break;
      }
    }
    if (remove) world.hazards.splice(i, 1);
  }
}
