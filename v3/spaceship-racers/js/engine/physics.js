// 60Hz anti-gravity flight physics: Afterburner Boost/Heat gauge, Emergency Shield Reboot,
// swept segment triggers, frame-rate-independent rail bounce, 360° Barrel Roll & perks.

import { getSegmentAt } from '../data/levels.js';

export const ROLL_DURATION = 0.45;
export const ROLL_COOLDOWN = 1.35;

export function triggerWarp(ship, dur = 1.4, power = 1.45) {
  ship.warpT = Math.max(ship.warpT, dur);
  ship.warpPower = Math.max(ship.warpPower || 1, power);
  ship.fovKick = 0.11;
}

export function stepShipPhysics(ship, input, level, dt, callbacks = {}) {
  const seg = getSegmentAt(level, ship.z);
  const perk = ship.def?.perkId || '';

  if (ship.invulnT > 0) ship.invulnT = Math.max(0, ship.invulnT - dt);
  if (ship.fireCd > 0) ship.fireCd = Math.max(0, ship.fireCd - dt);
  if (ship.rollCd > 0) ship.rollCd = Math.max(0, ship.rollCd - dt);
  if (ship.rollT > 0) ship.rollT = Math.max(0, ship.rollT - dt);
  if (ship.shakeT > 0) ship.shakeT = Math.max(0, ship.shakeT - dt);
  if (ship.railSfxCd > 0) ship.railSfxCd = Math.max(0, ship.railSfxCd - dt);
  if (ship.stunT > 0) ship.stunT = Math.max(0, ship.stunT - dt);
  if (ship.overheatT > 0) ship.overheatT = Math.max(0, ship.overheatT - dt);
  if (ship.warpT > 0) ship.warpT = Math.max(0, ship.warpT - dt);
  else ship.warpPower = 1;

  ship.boostEnergy = ship.boostEnergy ?? 100;
  ship.outOfCombatT = (ship.outOfCombatT ?? 5) + dt;

  // Emergency Shield Reboot (never permanently crippled at 65% speed!) + Angel passive regen
  if (ship.shield <= 0 && ship.outOfCombatT >= 3.5) {
    ship.shield = Math.min(ship.maxShield * 0.30, ship.shield + 12 * dt);
  } else if (perk === 'siren_shield' && ship.outOfCombatT >= 2.0 && ship.shield < ship.maxShield) {
    ship.shield = Math.min(ship.maxShield, ship.shield + 3.5 * dt);
  }

  // Trigger Barrel Roll evade + shot deflection (Angel gets faster 1.05s cooldown!)
  if (input.roll && ship.rollCd <= 0 && ship.rollT <= 0) {
    ship.rollT = ROLL_DURATION;
    ship.rollCd = perk === 'siren_shield' ? 1.05 : ROLL_COOLDOWN;
    ship.rollDir = input.steer < 0 ? -1 : 1;
    ship.vx += ship.rollDir * 1.45;
    callbacks.onRoll?.(ship);
  }

  // Afterburner Boost / Heat Energy system (shared fairly by keyboard & touch!)
  const wantsBoost = Boolean(input.gas) && !input.brake && (ship.stunT || 0) <= 0;
  if (wantsBoost && ship.boostEnergy > 0 && (ship.overheatT || 0) <= 0) {
    ship.boosting = true;
    ship.boostEnergy = Math.max(0, ship.boostEnergy - 34 * dt);
    if (ship.boostEnergy === 0) {
      ship.overheatT = 1.8;
      ship.boosting = false;
      callbacks.onOverheat?.(ship);
    }
  } else {
    ship.boosting = false;
    const regenRate = (ship.overheatT || 0) > 0 ? 18 : 24;
    ship.boostEnergy = Math.min(100, ship.boostEnergy + regenRate * dt);
  }

  // Base speed scaled by ship stats + Afterburner / brake / stun / shield state
  const baseSpd = 4600 + (ship.def.speed - 85) * 48;
  let targetSpd = baseSpd * (ship.boosting ? 1.22 : input.brake ? 0.62 : 1.0);
  if (ship.warpT > 0) targetSpd *= (ship.warpPower || 1.45);
  if (ship.shield <= 0) targetSpd *= 0.65;
  if ((ship.stunT || 0) > 0) targetSpd *= 0.72;

  ship.speed += (targetSpd - ship.speed) * Math.min(1, dt * (ship.warpT > 0 ? 5.5 : 3.4));

  // Smooth banking lateral control
  const handle = 2.45 + (ship.def.handling - 85) * 0.032;
  const targetVx = (input.steer || 0) * handle;
  ship.vx += (targetVx - ship.vx) * Math.min(1, dt * 11.5);
  ship.x += ship.vx * dt;
  ship.bankAngle += (((input.steer || 0) * 0.34) - ship.bankAngle) * Math.min(1, dt * 12);

  // Curve centrifugal drift
  if (seg.curve !== 0) {
    const ratio = ship.speed / Math.max(1, baseSpd);
    ship.x -= seg.curve * ratio * ratio * 0.34 * dt;
  }

  // Frame-rate-independent neon energy guardrails with elastic rebound!
  if (ship.x < -1.18) {
    ship.x = -1.18;
    ship.vx = Math.max(0.85, ship.vx);
    ship.speed *= Math.pow(0.78, dt);
    if ((ship.railSfxCd || 0) <= 0) {
      ship.railSfxCd = 0.28;
      callbacks.onRailScrape?.(ship);
    }
  } else if (ship.x > 1.18) {
    ship.x = 1.18;
    ship.vx = Math.min(-0.85, ship.vx);
    ship.speed *= Math.pow(0.78, dt);
    if ((ship.railSfxCd || 0) <= 0) {
      ship.railSfxCd = 0.28;
      callbacks.onRailScrape?.(ship);
    }
  }

  // Smooth FOV kick
  const targetFov = ship.warpT > 0 ? 0.11 : (ship.boosting ? 0.055 : 0.015);
  ship.fovKick = (ship.fovKick || 0) + (targetFov - (ship.fovKick || 0)) * Math.min(1, dt * 6);

  // Advance forward & sweep EVERY crossed segment so high-Mach ships never tunnel past rings/pads!
  const prevZ = ship.z;
  const nextZ = Math.min(level.totalLength, ship.z + ship.speed * dt);
  const segLen = level.segmentLength;
  const maxIdx = level.segments.length - 1;
  const prevSegIdx = Math.max(0, Math.min(maxIdx, Math.floor(prevZ / segLen)));
  const newSegIdx = Math.max(prevSegIdx, Math.min(maxIdx, Math.floor(Math.max(0, nextZ - 1) / segLen)));
  const ringRadius = perk === 'ohana_slip' ? 0.54 : 0.38;

  for (let sIdx = prevSegIdx; sIdx <= newSegIdx; sIdx++) {
    const s = level.segments[sIdx];
    if (s.warpRingLane !== null && Math.abs(ship.x - s.warpRingLane) < ringRadius) {
      if (ship.lastWarpSeg !== s.index) {
        ship.lastWarpSeg = s.index;
        triggerWarp(ship, 1.5, 1.48);
        ship.boostEnergy = Math.min(100, ship.boostEnergy + 25);
        ship.overheatT = 0;
        callbacks.onWarpGate?.(ship);
      }
    }
    if (s.hasRecharge && Math.abs(ship.x - s.rechargeLane) < ringRadius) {
      if (ship.lastShieldSeg !== s.index) {
        ship.lastShieldSeg = s.index;
        ship.shield = Math.min(ship.maxShield, ship.shield + 35);
        callbacks.onShieldUp?.(ship);
      }
    }
  }
  if (newSegIdx !== ship.lastWarpSeg && level.segments[newSegIdx].warpRingLane === null) {
    ship.lastWarpSeg = -1;
  }
  if (newSegIdx !== ship.lastShieldSeg && !level.segments[newSegIdx].hasRecharge) {
    ship.lastShieldSeg = -1;
  }

  ship.z = nextZ;
  ship.progress = Math.max(0, Math.min(1, ship.z / level.finishDist));
  ship.raceTime += dt;
}
