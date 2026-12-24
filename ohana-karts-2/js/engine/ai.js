// Smart AI kart driver: corner apexing, hazard dodging, boost pad seeking,
// item usage, and gentle CC-tuned rubber-banding.

import { getSegmentAt } from '../data/tracks.js';
import { wrappedDist } from './items.js';

export function computeAiInput(world, racer, dt) {
  const track = world.track;
  const seg = getSegmentAt(track, racer.z);
  const lookAhead = getSegmentAt(track, racer.z + 1800);

  let targetX = racer.aiLaneBase || 0;

  // Slightly cut toward curve apex
  if (Math.abs(lookAhead.curve) > 1.2) {
    targetX = lookAhead.curve > 0 ? 0.45 : -0.45;
  }

  // Seek nearby boost pad ahead
  for (let off = 1; off <= 8; off++) {
    const s = getSegmentAt(track, racer.z + off * track.segmentLength);
    if (s.hasBoostPad) {
      targetX = s.boostLane;
      break;
    }
  }

  // Seek item box if empty-handed
  if (!racer.item && racer.itemSpinT <= 0) {
    let bestBox = null;
    let bestDz = 2600;
    for (const box of world.itemBoxes) {
      if (box.cooldown > 0) continue;
      const dz = wrappedDist(track, racer.z, box.z);
      if (dz > 200 && dz < bestDz) {
        bestDz = dz;
        bestBox = box;
      }
    }
    if (bestBox) targetX = bestBox.x;
  }

  // Dodge nearby sandwiches
  for (const h of world.hazards) {
    if (h.type !== 'sandwich') continue;
    const dz = wrappedDist(track, racer.z, h.z);
    if (dz > 80 && dz < 1600 && Math.abs(h.x - targetX) < 0.4) {
      targetX = h.x >= 0 ? -0.58 : 0.58;
    }
  }

  const dx = targetX - racer.x;
  const steer = Math.max(-1, Math.min(1, dx * 2.1));
  const sharpTurn = Math.abs(seg.curve) > 2.6 || Math.abs(lookAhead.curve) > 3.1;

  // Periodically use held item
  let useItem = false;
  if (racer.item) {
    racer.aiItemDelay -= dt;
    if (racer.aiItemDelay <= 0) {
      useItem = true;
      racer.aiItemDelay = 1.4 + Math.random() * 2.2;
    }
  } else {
    racer.aiItemDelay = 1.0 + Math.random() * 1.8;
  }

  return {
    gas: true,
    brake: false,
    steer,
    drift: sharpTurn && Math.abs(steer) > 0.35 && racer.speed > 2600,
    useItem,
  };
}

export function getAiCcRubberband(world, racer) {
  const humans = world.racers.filter(r => r.isHuman);
  if (humans.length === 0) return 1.0;
  const leadHuman = humans.reduce((a, b) => (a.totalProgress >= b.totalProgress ? a : b));
  const diff = racer.totalProgress - leadHuman.totalProgress;

  // Normalized gap: positive means AI is ahead of leading human
  const baseCap = world.cc === 150 ? 1.02 : world.cc === 100 ? 0.94 : 0.85;
  if (diff > 6500) return baseCap * 0.86;
  if (diff > 2500) return baseCap * 0.92;
  if (diff < -6500) return baseCap * 1.12;
  if (diff < -2500) return baseCap * 1.05;
  return baseCap;
}
