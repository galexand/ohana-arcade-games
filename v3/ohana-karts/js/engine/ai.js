// Smart AI kart driver: corner apexing, obstacle & sandwich dodging, boost/item/coin seeking,
// smart item usage, and gentle CC-tuned rubber-banding.

import { getSegmentAt } from '../data/tracks.js';
import { wrappedDist } from './items.js';

export function computeAiInput(world, racer, dt) {
  const track = world.track;
  const seg = getSegmentAt(track, racer.z);
  const lookAhead = getSegmentAt(track, racer.z + 1800);

  let targetX = racer.aiLaneBase || 0;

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

  // Seek coin if fewer than 10
  if ((racer.coins || 0) < 10 && Array.isArray(world.coins)) {
    for (const c of world.coins) {
      if (c.cooldown > 0) continue;
      const dz = wrappedDist(track, racer.z, c.z);
      if (dz > 220 && dz < 1600 && Math.abs(c.x - racer.x) < 0.6) {
        targetX = c.x;
        break;
      }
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
    if (dz > 80 && dz < 1600 && Math.abs(h.x - targetX) < 0.42) {
      targetX = h.x >= 0 ? -0.58 : 0.58;
    }
  }

  // Dodge moving track obstacles
  if (Array.isArray(world.obstacles)) {
    for (const obs of world.obstacles) {
      const dz = wrappedDist(track, racer.z, obs.z);
      if (dz > 120 && dz < 1800 && Math.abs(obs.x - targetX) < 0.42) {
        targetX = obs.x >= 0 ? -0.62 : 0.62;
      }
    }
  }

  const dx = targetX - racer.x;
  const steer = Math.max(-1, Math.min(1, dx * 2.2));
  const sharpTurn = Math.abs(seg.curve) > 2.1 || Math.abs(lookAhead.curve) > 2.6;

  // Committed AI Drift: hold drift cleanly to charge Tier 1–2 Mini-Turbos instead of bunny-hopping!
  let wantsDrift = false;
  if ((racer.aiDriftCommitT || 0) > 0) {
    racer.aiDriftCommitT = Math.max(0, racer.aiDriftCommitT - dt);
    wantsDrift = !racer.offRoad && racer.speed > 2600 && (racer.driftTime < 1.25 || sharpTurn);
  } else if (sharpTurn && Math.abs(steer) > 0.25 && racer.speed > 2600 && !racer.offRoad) {
    racer.aiDriftCommitT = 0.85;
    wantsDrift = true;
  }

  // Tactical item usage (no mid-hairpin turbo waste, aligned coconut shots, save shield for threats!)
  let useItem = false;
  if (racer.item) {
    if (racer.item === 'shield') {
      if (racer.incomingWarn) useItem = true;
    } else if (racer.item === 'turbo') {
      if (!sharpTurn && !racer.offRoad && racer.boostT <= 0.1) useItem = true;
    } else if (racer.item === 'coconut') {
      const alignedAhead = world.racers.some(o => {
        if (o.id === racer.id || o.finished) return false;
        const dz = wrappedDist(track, racer.z, o.z);
        return dz > 200 && dz < 2800 && Math.abs(o.x - racer.x) < 0.34;
      });
      if (alignedAhead) useItem = true;
    } else {
      racer.aiItemDelay -= dt;
      if (racer.aiItemDelay <= 0) {
        useItem = true;
        racer.aiItemDelay = 1.4 + Math.random() * 2.0;
      }
    }
  } else {
    racer.aiItemDelay = 1.0 + Math.random() * 1.5;
  }

  return {
    gas: true,
    brake: false,
    steer: wantsDrift && racer.driftActive ? Math.max(-1, Math.min(1, racer.driftDir * 0.55 + dx * 1.2)) : steer,
    drift: wantsDrift,
    useItem,
  };
}

export function getAiCcRubberband(world, racer) {
  const humans = world.racers.filter(r => r.isHuman);
  if (humans.length === 0) return 1.0;
  const leadHuman = humans.reduce((a, b) => (a.totalProgress >= b.totalProgress ? a : b));
  const diff = racer.totalProgress - leadHuman.totalProgress;

  const baseCap = world.cc === 150 ? 1.03 : world.cc === 100 ? 0.95 : 0.85;
  if (diff > 6500) return baseCap * 0.85;
  if (diff > 2500) return baseCap * 0.92;
  if (diff < -6500) return baseCap * 1.13;
  if (diff < -2500) return baseCap * 1.06;
  return baseCap;
}
