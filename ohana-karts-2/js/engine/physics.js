// 60Hz arcade kart physics: acceleration, off-road friction, centrifugal pull,
// 3-tier Drift Mini-Turbo, ramp launches, boost pads, and status effects.

import { getSegmentAt } from '../data/tracks.js';

export const DRIFT_TIER_1 = 0.65;
export const DRIFT_TIER_2 = 1.40;
export const DRIFT_TIER_3 = 2.30;

export function getCcMultiplier(cc) {
  if (cc === 150) return 1.18;
  if (cc === 100) return 1.0;
  return 0.84; // 50cc kid-friendly
}

export function getDriftTier(driftTime) {
  if (driftTime >= DRIFT_TIER_3) return 3;
  if (driftTime >= DRIFT_TIER_2) return 2;
  if (driftTime >= DRIFT_TIER_1) return 1;
  return 0;
}

export function triggerBoost(racer, duration, power = 1.32) {
  racer.boostT = Math.max(racer.boostT, duration);
  racer.boostPower = Math.max(racer.boostPower || 1, power);
  racer.maxSpeedOverride = racer.boostPower;
}

export function hitRacer(racer, kind = 'spin', duration = 1.15) {
  if (racer.starT > 0 || racer.invulnT > 0) return 'immune';
  if (racer.shield) {
    racer.shield = false;
    racer.invulnT = 0.75;
    return 'shielded';
  }
  if (kind === 'thunder') {
    racer.shrinkT = Math.max(racer.shrinkT, duration);
    racer.spinT = Math.max(racer.spinT, 0.75);
    racer.speed *= 0.42;
    racer.invulnT = 1.1;
    racer.driftActive = false;
    racer.driftTime = 0;
    return 'shrunk';
  }
  racer.spinT = Math.max(racer.spinT, duration);
  racer.speed *= 0.28;
  racer.invulnT = 1.25;
  racer.driftActive = false;
  racer.driftTime = 0;
  racer.driftDir = 0;
  return 'hit';
}

export function stepKartPhysics(racer, input, track, ccScale, dt, callbacks = {}) {
  const seg = getSegmentAt(track, racer.z);

  // Decrement status timers
  if (racer.invulnT > 0) racer.invulnT = Math.max(0, racer.invulnT - dt);
  if (racer.boostT > 0) racer.boostT = Math.max(0, racer.boostT - dt);
  else racer.boostPower = 1;
  if (racer.starT > 0) racer.starT = Math.max(0, racer.starT - dt);
  if (racer.shrinkT > 0) racer.shrinkT = Math.max(0, racer.shrinkT - dt);
  if (racer.spinT > 0) racer.spinT = Math.max(0, racer.spinT - dt);
  if (racer.shieldT > 0) {
    racer.shieldT = Math.max(0, racer.shieldT - dt);
    if (racer.shieldT === 0) racer.shield = false;
  }
  if (racer.tauntT > 0) racer.tauntT = Math.max(0, racer.tauntT - dt);

  // Base stats scaled cleanly
  const def = racer.def;
  const statSpeed = 4200 + (def.topSpeed - 80) * 32;
  const statAccel = 2650 + (def.accel - 80) * 36;
  const statHandle = 2.05 + (def.handling - 80) * 0.025;

  let topSpeed = statSpeed * ccScale;
  if (racer.starT > 0) topSpeed *= 1.24;
  else if (racer.boostT > 0) topSpeed *= (racer.boostPower || 1.32);
  if (racer.shrinkT > 0) topSpeed *= 0.68;

  const isOffRoad = Math.abs(racer.x) > 1.06 && racer.y <= 1;
  racer.offRoad = isOffRoad && racer.starT <= 0 && racer.boostT <= 0;
  if (racer.offRoad) {
    topSpeed *= 0.56;
  }

  // Throttle & Brake
  const frozen = racer.spinT > 0;
  const accel = frozen ? 0 : (input.gas ? statAccel * ccScale : 0);
  if (racer.starT > 0 && !frozen) {
    racer.speed += statAccel * 1.45 * ccScale * dt;
  } else if (racer.boostT > 0 && !frozen) {
    racer.speed += statAccel * 1.65 * ccScale * dt;
  } else if (input.gas && !frozen) {
    racer.speed += accel * dt;
  } else if (input.brake && !frozen) {
    racer.speed -= 4200 * dt;
  } else {
    racer.speed *= Math.pow(0.28, dt);
  }

  if (racer.speed > topSpeed) {
    // Smoothly bleed down after a boost ends
    racer.speed += (topSpeed - racer.speed) * Math.min(1, dt * 4.8);
  }
  if (racer.speed < 0) racer.speed = 0;

  const speedRatio = Math.max(0, Math.min(1.4, racer.speed / Math.max(1, statSpeed * ccScale)));

  // Steering & 3-tier Drift
  const steerInput = frozen ? 0 : Math.max(-1, Math.min(1, input.steer || 0));
  const canDrift = !frozen && racer.speed > statSpeed * ccScale * 0.42 && !racer.offRoad;

  if (input.drift && canDrift) {
    if (!racer.driftActive) {
      if (Math.abs(steerInput) > 0.15) {
        racer.driftActive = true;
        racer.driftDir = steerInput > 0 ? 1 : -1;
        racer.driftTime = 0;
        racer.driftTier = 0;
        if (racer.y <= 1) {
          racer.vy = 260; // cute hop!
          callbacks.onHop?.(racer);
        }
      }
    } else {
      // Drift turning: pull inward gently, let player widen/counter-steer cleanly to hold drift
      const turnMod = 0.38 + steerInput * racer.driftDir * 0.56;
      racer.x += racer.driftDir * turnMod * statHandle * 1.05 * Math.min(1.1, speedRatio + 0.15) * dt;
      // Faster charge when steering into the drift
      const chargeRate = steerInput * racer.driftDir > 0.2 ? 1.32 : 0.88;
      racer.driftTime += dt * chargeRate;
      const newTier = getDriftTier(racer.driftTime);
      if (newTier > racer.driftTier) {
        racer.driftTier = newTier;
        callbacks.onDriftSpark?.(racer, newTier);
      }
    }
  } else {
    if (racer.driftActive) {
      const tier = racer.driftTier || getDriftTier(racer.driftTime);
      if (tier >= 1) {
        const dur = tier === 3 ? 1.55 : tier === 2 ? 1.05 : 0.62;
        const pwr = tier === 3 ? 1.42 : tier === 2 ? 1.32 : 1.22;
        triggerBoost(racer, dur, pwr);
        callbacks.onTurbo?.(racer, tier);
      }
      racer.driftActive = false;
      racer.driftDir = 0;
      racer.driftTime = 0;
      racer.driftTier = 0;
    }
    if (Math.abs(steerInput) > 0.01 && racer.speed > 50) {
      racer.x += steerInput * statHandle * Math.min(1.1, speedRatio + 0.18) * dt;
    }
  }

  // Smooth visual lean angle
  const targetSteerVis = racer.driftActive
    ? racer.driftDir * 0.75 + steerInput * 0.3
    : steerInput;
  racer.steerVis += (targetSteerVis - racer.steerVis) * Math.min(1, dt * 11);

  // Centrifugal pull on curves
  if (racer.y <= 1 && seg.curve !== 0 && speedRatio > 0.1) {
    const pull = seg.curve * speedRatio * speedRatio * 0.44 * dt;
    racer.x -= pull;
  }

  // Soft outer guardrails
  if (racer.x < -1.85) { racer.x = -1.85; racer.speed *= 0.94; }
  if (racer.x > 1.85) { racer.x = 1.85; racer.speed *= 0.94; }

  // Vertical jump / ramp physics
  const wasAir = racer.y > 1;
  if (racer.y > 0 || racer.vy > 0) {
    racer.y += racer.vy * dt;
    racer.vy -= 1450 * dt;
    if (racer.y <= 0) {
      racer.y = 0;
      racer.vy = 0;
      if (wasAir && racer.airTrick) {
        racer.airTrick = false;
        triggerBoost(racer, 0.55, 1.24);
        callbacks.onTurbo?.(racer, 1);
      }
    }
  }

  // Boost chevron pad check
  if (racer.y <= 6 && seg.hasBoostPad && Math.abs(racer.x - seg.boostLane) < 0.34) {
    if (racer.lastPadSeg !== seg.index) {
      racer.lastPadSeg = seg.index;
      triggerBoost(racer, 0.95, 1.36);
      callbacks.onTurbo?.(racer, 2);
    }
  } else if (seg.index !== racer.lastPadSeg) {
    racer.lastPadSeg = -1;
  }

  // Jump ramp launch
  if (racer.y <= 4 && seg.hasRamp && racer.speed > statSpeed * ccScale * 0.45 && Math.abs(racer.x) < 0.72) {
    racer.vy = 560;
    racer.y = 6;
    racer.airTrick = true;
    callbacks.onHop?.(racer);
  }

  // Advance along Z and track laps
  const prevZ = racer.z;
  const dz = racer.speed * dt;
  racer.z += dz;
  if (racer.z >= track.totalLength) {
    racer.z -= track.totalLength;
    // Count lap when crossing cleanly forward
    if (prevZ > track.totalLength * 0.5) {
      const lapDuration = racer.raceTime - racer.lapStartTime;
      if (racer.lap >= 1 && lapDuration > 2) {
        racer.lapTimes.push(lapDuration);
        if (!racer.bestLap || lapDuration < racer.bestLap) {
          racer.bestLap = lapDuration;
        }
      }
      racer.lap += 1;
      racer.lapStartTime = racer.raceTime;
      callbacks.onLap?.(racer);
    }
  }

  racer.totalProgress = (racer.lap - 1) * track.totalLength + racer.z;
  racer.raceTime += dt;
}
