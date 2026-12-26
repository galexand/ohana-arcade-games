// 60Hz Mario-Kart arcade physics: lateral grip/momentum, Drift input buffer,
// snappier 3-tier Mini-Turbo, Coin speed bonus, ramp launches, boost pads,
// slipstream & hit/shake/FOV feedback timers.

import { getSegmentAt } from '../data/tracks.js';

export const DRIFT_TIER_1 = 0.50;
export const DRIFT_TIER_2 = 1.15;
export const DRIFT_TIER_3 = 1.95;

export function getCcMultiplier(cc) {
  if (cc === 150) return 1.18;
  if (cc === 100) return 1.0;
  return 0.85; // 50cc kid-friendly
}

export function getDriftTier(driftTime) {
  if (driftTime >= DRIFT_TIER_3) return 3;
  if (driftTime >= DRIFT_TIER_2) return 2;
  if (driftTime >= DRIFT_TIER_1) return 1;
  return 0;
}

export function triggerBoost(racer, duration, power = 1.34) {
  const wasBoosting = racer.boostT > 0.1;
  racer.boostT = Math.max(racer.boostT, duration);
  racer.boostPower = Math.max(racer.boostPower || 1, power);
  racer.maxSpeedOverride = racer.boostPower;
  if (!wasBoosting) {
    racer.boostShockT = 0.42;
  }
}

export function hitRacer(racer, kind = 'spin', duration = 1.05) {
  if (racer.starT > 0 || racer.invulnT > 0) return 'immune';
  if (racer.shield) {
    racer.shield = false;
    racer.shieldT = 0;
    racer.invulnT = 0.8;
    racer.shakeT = Math.max(racer.shakeT || 0, 0.16);
    return 'shielded';
  }
  const recMult = racer.def?.perkId === 'red_menace' ? 0.72 : 1.0;
  const effDur = duration * recMult;
  racer.coins = Math.max(0, (racer.coins || 0) - 3);
  racer.shakeT = Math.max(racer.shakeT || 0, 0.36);
  racer.draftT = 0;
  if (kind === 'thunder') {
    racer.shrinkT = Math.max(racer.shrinkT, effDur);
    racer.spinT = Math.max(racer.spinT, 0.72 * recMult);
    racer.speed *= 0.44;
    racer.vx = 0;
    racer.invulnT = 1.15;
    racer.driftActive = false;
    racer.driftTime = 0;
    racer.driftTier = 0;
    return 'shrunk';
  }
  racer.spinT = Math.max(racer.spinT, effDur);
  racer.speed *= 0.32;
  racer.vx = 0;
  racer.invulnT = 1.25;
  racer.driftActive = false;
  racer.driftTime = 0;
  racer.driftDir = 0;
  racer.driftTier = 0;
  return 'hit';
}

export function stepKartPhysics(racer, input, track, ccScale, dt, callbacks = {}) {
  const seg = getSegmentAt(track, racer.z);

  // Decrement status & juice timers
  if (racer.invulnT > 0) racer.invulnT = Math.max(0, racer.invulnT - dt);
  if (racer.boostT > 0) racer.boostT = Math.max(0, racer.boostT - dt);
  else racer.boostPower = 1;
  if (racer.starT > 0) racer.starT = Math.max(0, racer.starT - dt);
  if (racer.shrinkT > 0) racer.shrinkT = Math.max(0, racer.shrinkT - dt);
  if (racer.spinT > 0) racer.spinT = Math.max(0, racer.spinT - dt);
  if (racer.shakeT > 0) racer.shakeT = Math.max(0, racer.shakeT - dt);
  if (racer.boostShockT > 0) racer.boostShockT = Math.max(0, racer.boostShockT - dt);
  if (racer.driftBufferT > 0) racer.driftBufferT = Math.max(0, racer.driftBufferT - dt);
  if (racer.burnoutT > 0) racer.burnoutT = Math.max(0, racer.burnoutT - dt);
  if (racer.trickWindowT > 0) racer.trickWindowT = Math.max(0, racer.trickWindowT - dt);
  if (racer.stuntSpinT > 0) racer.stuntSpinT = Math.max(0, racer.stuntSpinT - dt);
  if (racer.rescueT > 0) {
    racer.rescueT = Math.max(0, racer.rescueT - dt);
    racer.speed *= Math.pow(0.15, dt);
    racer.vx = 0;
    racer.x += (0 - racer.x) * Math.min(1, dt * 6);
    if (racer.rescueT === 0) {
      racer.x = 0;
      racer.y = 0;
      racer.vy = 0;
      racer.invulnT = 1.1;
    }
    racer.raceTime += dt;
    return;
  }
  if (racer.shieldT > 0) {
    racer.shieldT = Math.max(0, racer.shieldT - dt);
    if (racer.shieldT === 0) racer.shield = false;
  }
  if (racer.tauntT > 0) racer.tauntT = Math.max(0, racer.tauntT - dt);

  // Base stats scaled cleanly (snappier arcade pace + coin speed bonus + Lilo perk!)
  const def = racer.def;
  const coinRate = def.perkId === 'ohana_spirit' ? 0.0175 : 0.014;
  const coinBonus = 1 + Math.min(10, racer.coins || 0) * coinRate;
  const statSpeed = (4550 + (def.topSpeed - 80) * 34) * coinBonus;
  const statAccel = 2950 + (def.accel - 80) * 40;
  const statHandle = 2.15 + (def.handling - 80) * 0.026;

  let topSpeed = statSpeed * ccScale;
  if (racer.starT > 0) topSpeed *= 1.26;
  else if (racer.boostT > 0) topSpeed *= (racer.boostPower || 1.34);
  if (racer.shrinkT > 0) topSpeed *= 0.68;

  const isOffRoad = Math.abs(racer.x) > 1.05 && racer.y <= 2;
  racer.offRoad = isOffRoad && racer.starT <= 0 && racer.boostT <= 0;
  if (racer.offRoad) topSpeed *= 0.58;

  // Throttle & Brake (respects Countdown Burnout Sputter!)
  const frozen = racer.spinT > 0 || (racer.burnoutT || 0) > 0;
  const accel = frozen ? 0 : (input.gas ? statAccel * ccScale : 0);
  if (racer.starT > 0 && !frozen) {
    racer.speed += statAccel * 1.55 * ccScale * dt;
  } else if (racer.boostT > 0 && !frozen) {
    racer.speed += statAccel * 1.8 * ccScale * dt;
  } else if (input.gas && !frozen) {
    racer.speed += accel * dt;
  } else if (input.brake && !frozen) {
    racer.speed -= 4600 * dt;
  } else {
    racer.speed *= Math.pow(0.28, dt);
  }

  if (racer.speed > topSpeed) {
    racer.speed += (topSpeed - racer.speed) * Math.min(1, dt * 4.2);
  }
  if (racer.speed < 0) racer.speed = 0;

  const speedRatio = Math.max(0, Math.min(1.45, racer.speed / Math.max(1, statSpeed * ccScale)));

  // Smooth lateral momentum steering & 3-tier buffered Drift
  const steerInput = frozen ? 0 : Math.max(-1, Math.min(1, input.steer || 0));
  const canDrift = !frozen && racer.speed > statSpeed * ccScale * 0.36 && !racer.offRoad;
  let targetVx = 0;

  if (input.drift && !racer.driftActive && canDrift && Math.abs(steerInput) <= 0.12) {
    racer.driftBufferT = 0.25;
  }

  const wantsDriftStart = (input.drift || racer.driftBufferT > 0) && canDrift && Math.abs(steerInput) > 0.12;

  if ((input.drift || racer.driftBufferT > 0) && canDrift && (racer.driftActive || wantsDriftStart)) {
    if (!racer.driftActive) {
      racer.driftActive = true;
      racer.driftDir = steerInput > 0 ? 1 : -1;
      racer.driftTime = 0;
      racer.driftTier = 0;
      racer.driftBufferT = 0;
      if (racer.y <= 1) {
        racer.vy = 250; // cute hop!
        callbacks.onHop?.(racer);
      }
    } else if (input.drift) {
      // Forgiving Mario-Kart drift arc: counter-steer widens cleanly, steering inward tightens & charges faster
      const turnMod = 0.24 + steerInput * racer.driftDir * 0.78;
      targetVx = racer.driftDir * turnMod * statHandle * 1.12 * Math.min(1.15, speedRatio + 0.16);
      const chargeRate = steerInput * racer.driftDir > 0.2 ? 1.38 : 0.92;
      racer.driftTime += dt * chargeRate;
      const newTier = getDriftTier(racer.driftTime);
      if (newTier > racer.driftTier) {
        racer.driftTier = newTier;
        callbacks.onDriftSpark?.(racer, newTier);
      }
    } else {
      // Released drift early
      const tier = racer.driftTier || getDriftTier(racer.driftTime);
      if (tier >= 1) {
        const durMult = def.perkId === 'plasma_drift' ? 1.18 : 1.0;
        const dur = (tier === 3 ? 1.75 : tier === 2 ? 1.15 : 0.68) * durMult;
        const pwr = tier === 3 ? 1.46 : tier === 2 ? 1.35 : 1.24;
        triggerBoost(racer, dur, pwr);
        callbacks.onTurbo?.(racer, tier);
      }
      racer.driftActive = false;
      racer.driftDir = 0;
      racer.driftTime = 0;
      racer.driftTier = 0;
    }
  } else {
    if (racer.driftActive) {
      // Sliding off-road FIZZLES drift instead of rewarding a free Mini-Turbo!
      if (!racer.offRoad && !frozen) {
        const tier = racer.driftTier || getDriftTier(racer.driftTime);
        if (tier >= 1) {
          const durMult = def.perkId === 'plasma_drift' ? 1.18 : 1.0;
          const dur = (tier === 3 ? 1.75 : tier === 2 ? 1.15 : 0.68) * durMult;
          const pwr = tier === 3 ? 1.46 : tier === 2 ? 1.35 : 1.24;
          triggerBoost(racer, dur, pwr);
          callbacks.onTurbo?.(racer, tier);
        }
      }
      racer.driftActive = false;
      racer.driftDir = 0;
      racer.driftTime = 0;
      racer.driftTier = 0;
    }
    if (Math.abs(steerInput) > 0.01 && racer.speed > 50) {
      targetVx = steerInput * statHandle * Math.min(1.12, speedRatio + 0.22);
    }
  }

  // Smooth lateral velocity blend (eliminates twitchiness while staying ultra-responsive)
  const grip = racer.driftActive ? 7.5 : (racer.offRoad ? 6.0 : 12.0);
  racer.vx = (racer.vx || 0) + (targetVx - (racer.vx || 0)) * Math.min(1, dt * grip);
  racer.x += racer.vx * dt;

  // Smooth visual lean angle
  const targetSteerVis = racer.driftActive
    ? racer.driftDir * 0.85 + steerInput * 0.28
    : steerInput;
  racer.steerVis += (targetSteerVis - racer.steerVis) * Math.min(1, dt * 12);

  // Smooth camera FOV kick
  const targetFov = (racer.starT > 0 ? 0.10 : racer.boostT > 0 ? 0.075 : speedRatio * 0.025);
  racer.camFovKick = (racer.camFovKick || 0) + (targetFov - (racer.camFovKick || 0)) * Math.min(1, dt * 6.5);

  // Centrifugal pull on curves
  if (racer.y <= 1 && seg.curve !== 0 && speedRatio > 0.1) {
    const pull = seg.curve * speedRatio * speedRatio * 0.42 * dt;
    racer.x -= pull;
  }

  // Rainbow Road abyss fall & hover-beam rescue!
  if (track.rainbowRoad && Math.abs(racer.x) > 1.38 && racer.y <= 4 && (racer.rescueT || 0) <= 0) {
    racer.rescueT = 0.85;
    racer.coins = Math.max(0, (racer.coins || 0) - 2);
    racer.driftActive = false;
    racer.driftTime = 0;
    racer.driftTier = 0;
    racer.spinT = 0;
    callbacks.onRescue?.(racer);
    racer.raceTime += dt;
    return;
  }

  // Soft outer guardrails
  if (racer.x < -1.82) { racer.x = -1.82; racer.vx = Math.max(0, racer.vx); racer.speed *= 0.94; }
  if (racer.x > 1.82) { racer.x = 1.82; racer.vx = Math.min(0, racer.vx); racer.speed *= 0.94; }

  // Active Ramp Stunt Flip input during trick window!
  if ((racer.trickWindowT || 0) > 0 && input.drift && !racer.trickTriggered) {
    racer.trickTriggered = true;
    racer.stuntSpinT = 0.55;
    callbacks.onTrick?.(racer);
  }

  // Vertical jump / ramp physics + Air Trick bonus!
  const wasAir = racer.y > 1;
  if (racer.y > 0 || racer.vy > 0) {
    racer.y += racer.vy * dt;
    racer.vy -= 1420 * dt;
    if (racer.y <= 0) {
      racer.y = 0;
      racer.vy = 0;
      if (wasAir && racer.airTrick) {
        const bigTrick = Boolean(racer.trickTriggered);
        racer.airTrick = false;
        racer.trickTriggered = false;
        triggerBoost(racer, bigTrick ? 0.95 : 0.48, bigTrick ? 1.40 : 1.22);
        callbacks.onTurbo?.(racer, bigTrick ? 2 : 1);
      }
    }
  }

  // Boost chevron pad check
  if (racer.y <= 14 && seg.hasBoostPad && Math.abs(racer.x - seg.boostLane) < 0.36) {
    if (racer.lastPadSeg !== seg.index) {
      racer.lastPadSeg = seg.index;
      triggerBoost(racer, 1.05, 1.38);
      callbacks.onTurbo?.(racer, 2);
    }
  } else if (seg.index !== racer.lastPadSeg) {
    racer.lastPadSeg = -1;
  }

  // Jump ramp launch
  if (racer.y <= 4 && seg.hasRamp && racer.speed > statSpeed * ccScale * 0.42 && Math.abs(racer.x) < 0.76) {
    racer.vy = 590;
    racer.y = 6;
    racer.airTrick = true;
    racer.trickTriggered = false;
    racer.trickWindowT = 0.28;
    callbacks.onHop?.(racer);
  }

  // Advance along Z and track laps
  const prevZ = racer.z;
  racer.z += racer.speed * dt;
  if (racer.z >= track.totalLength) {
    racer.z -= track.totalLength;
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
