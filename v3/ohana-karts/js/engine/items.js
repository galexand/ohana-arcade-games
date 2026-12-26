// 4-box item rows, roulette spin, item activation, projectile-vs-sandwich blocking,
// incoming homing warning detection, and shooter hit notifications.

import { getItem, rollItemForPlace } from '../data/items.js';
import { getSegmentAt } from '../data/tracks.js';
import { triggerBoost, hitRacer } from './physics.js';

export const ITEM_LANE_OFFSETS = [-0.68, -0.22, 0.22, 0.68];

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
        box.cooldown = 3.6;
        r.itemSpinT = 0.8;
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
      if (r.itemTickAccum >= 0.1) {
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

export function isTargetedByHoming(world, racerId) {
  const racer = world.racers.find(r => r.id === racerId);
  if (!racer) return false;
  for (const h of world.hazards) {
    if (h.type === 'homing' && h.targetId === racerId) {
      const distBehind = wrappedDist(world.track, h.z, racer.z);
      if (distBehind > 0 && distBehind < 5800) return true;
    }
  }
  return false;
}

export function useItem(world, racer, callbacks = {}, aimOpts = {}) {
  if (!racer || !racer.item || racer.finished || racer.spinT > 0) return false;
  const itemId = racer.item;
  const def = getItem(itemId);
  const backward = Boolean(aimOpts.backward);
  const forward = Boolean(aimOpts.forward);
  const projMult = racer.def?.perkId === 'mad_science' ? 1.22 : 1.0;
  racer.item = null;

  switch (itemId) {
    case 'turbo':
      triggerBoost(racer, def.duration, 1.48);
      world.spawnBurst(racer.z, racer.x, '#f97316', 14);
      callbacks.onTurbo?.(racer, 3);
      return true;

    case 'sandwich': {
      // Reuben perk drops a Twin Sandwich Pair + snack mini-boost! Forward toss when holding brake/forward aim.
      const offsetZ = forward ? 1400 : -260;
      const dropZ = (racer.z + offsetZ + world.track.totalLength) % world.track.totalLength;
      const xs = racer.def?.perkId === 'double_deli'
        ? [Math.max(-0.92, racer.x - 0.22), Math.min(0.92, racer.x + 0.22)]
        : [racer.x];
      for (const sx of xs) {
        world.hazards.push({
          id: `haz_${++world.hazardSeq}`,
          type: 'sandwich',
          ownerId: racer.id,
          z: dropZ,
          x: sx,
          vx: 0,
          vz: 0,
          life: 32,
        });
      }
      if (racer.def?.perkId === 'double_deli') triggerBoost(racer, 0.45, 1.18);
      callbacks.onThrow?.(racer);
      return true;
    }

    case 'coconut': {
      const shootZ = (racer.z + (backward ? -260 : 240) + world.track.totalLength) % world.track.totalLength;
      const baseVz = backward
        ? -6800 * projMult
        : Math.max(7000, racer.speed + 2800) * projMult;
      world.hazards.push({
        id: `haz_${++world.hazardSeq}`,
        type: 'coconut',
        ownerId: racer.id,
        z: shootZ,
        x: racer.x,
        vx: 0,
        vz: baseVz,
        bouncesLeft: racer.def?.perkId === 'mad_science' ? 4 : 3,
        life: 6.0,
      });
      callbacks.onThrow?.(racer);
      return true;
    }

    case 'homing': {
      const shootZ = (racer.z + 240) % world.track.totalLength;
      // 1st place shoots forward along racing line without locking onto rivals behind!
      const target = racer.place > 1
        ? (world.racers.find(o => o.place === racer.place - 1 && o.id !== racer.id) || null)
        : null;
      world.hazards.push({
        id: `haz_${++world.hazardSeq}`,
        type: 'homing',
        ownerId: racer.id,
        targetId: target ? target.id : null,
        z: shootZ,
        x: racer.x,
        vx: 0,
        vz: Math.max(8200, racer.speed + 3500) * projMult,
        life: 7.5,
      });
      callbacks.onThrow?.(racer);
      return true;
    }

    case 'shield':
      racer.shield = true;
      racer.shieldT = def.duration + (racer.def?.perkId === 'siren_charm' ? 2.5 : 0);
      triggerBoost(racer, 0.5, 1.18);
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
            callbacks.onHit?.(other, res, 'thunder', racer.id);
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
  const toRemove = new Set();

  // Move projectiles
  for (let i = 0; i < world.hazards.length; i++) {
    const h = world.hazards[i];
    h.life -= dt;
    if (h.life <= 0) {
      toRemove.add(i);
      continue;
    }
    if (h.type === 'coconut' || h.type === 'homing') {
      if (h.type === 'homing') {
        const target = h.targetId ? world.racers.find(r => r.id === h.targetId && !r.finished) : null;
        if (target) {
          const dzAhead = wrappedDist(track, h.z, target.z);
          // Follow road centerline until within 2200 Z before snapping cleanly onto target!
          const aimX = (dzAhead > 0 && dzAhead < 2200) ? target.x : 0;
          const dx = aimX - h.x;
          h.x += Math.max(-2.8, Math.min(2.8, dx * 4.6)) * dt;
        } else {
          // 1st-place clear-out orb tracks straight down road center
          h.x += (0 - h.x) * Math.min(1, dt * 3.5);
        }
      } else {
        const seg = getSegmentAt(track, h.z);
        h.x += h.vx * dt - seg.curve * 0.14 * dt;
        h.vx *= Math.pow(0.45, dt); // damp sideways zig-zag!
        if (Math.abs(h.x) > 1.12) {
          h.x = Math.sign(h.x) * 1.12;
          h.vx = -Math.sign(h.x) * 0.85;
          h.bouncesLeft = (h.bouncesLeft ?? 3) - 1;
          if (h.bouncesLeft < 0) {
            toRemove.add(i);
            continue;
          }
        }
      }
      h.z = ((h.z + h.vz * dt) % track.totalLength + track.totalLength) % track.totalLength;
    }
  }

  // Projectile-vs-sandwich collision (defensive block!)
  for (let i = 0; i < world.hazards.length; i++) {
    if (toRemove.has(i)) continue;
    const a = world.hazards[i];
    if (a.type !== 'coconut' && a.type !== 'homing') continue;
    for (let j = 0; j < world.hazards.length; j++) {
      if (i === j || toRemove.has(j)) continue;
      const b = world.hazards[j];
      if (b.type !== 'sandwich') continue;
      const dz = Math.abs(wrappedDist(track, a.z, b.z));
      if (dz < 190 && Math.abs(a.x - b.x) < 0.34) {
        toRemove.add(i);
        toRemove.add(j);
        world.spawnBurst(b.z, b.x, '#fde047', 12);
        callbacks.onBlock?.(b.ownerId, a.ownerId);
        break;
      }
    }
  }

  // Check collisions against racers
  for (let i = 0; i < world.hazards.length; i++) {
    if (toRemove.has(i)) continue;
    const h = world.hazards[i];
    for (const r of world.racers) {
      if (r.finished) continue;
      if (h.ownerId === r.id && h.type !== 'sandwich') continue;
      if (h.ownerId === r.id && h.type === 'sandwich' && h.life > 31.3) continue;
      const dz = Math.abs(wrappedDist(track, r.z, h.z));
      if (dz < 210 && Math.abs(r.x - h.x) < 0.35 && r.y < 36) {
        const outcome = hitRacer(r, 'spin', h.type === 'homing' ? 1.3 : 1.05);
        world.spawnBurst(h.z, h.x, h.type === 'coconut' ? '#22c55e' : h.type === 'homing' ? '#ef4444' : '#fde047', 12);
        callbacks.onHit?.(r, outcome, h.type, h.ownerId);
        toRemove.add(i);
        break;
      }
    }
  }

  if (toRemove.size > 0) {
    world.hazards = world.hazards.filter((_, idx) => !toRemove.has(idx));
  }
}
