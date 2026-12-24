// 60Hz anti-gravity flight physics: auto-accel, banking lateral velocity,
// 360° Barrel Roll (evade + deflect!), Warp Rings, Shield Recharge strips.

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

  if (ship.invulnT > 0) ship.invulnT = Math.max(0, ship.invulnT - dt);
  if (ship.fireCd > 0) ship.fireCd = Math.max(0, ship.fireCd - dt);
  if (ship.rollCd > 0) ship.rollCd = Math.max(0, ship.rollCd - dt);
  if (ship.rollT > 0) ship.rollT = Math.max(0, ship.rollT - dt);
  if (ship.shakeT > 0) ship.shakeT = Math.max(0, ship.shakeT - dt);
  if (ship.warpT > 0) ship.warpT = Math.max(0, ship.warpT - dt);
  else ship.warpPower = 1;

  // Trigger Barrel Roll evade + shot deflection!
  if (input.roll && ship.rollCd <= 0 && ship.rollT <= 0) {
    ship.rollT = ROLL_DURATION;
    ship.rollCd = ROLL_COOLDOWN;
    ship.rollDir = input.steer < 0 ? -1 : 1;
    ship.vx += ship.rollDir * 1.45;
    callbacks.onRoll?.(ship);
  }

  // Base speed scaled by ship stats + manual boost / brake
  const baseSpd = 4600 + (ship.def.speed - 85) * 48;
  let targetSpd = baseSpd * (input.gas ? 1.12 : input.brake ? 0.62 : 1.0);
  if (ship.warpT > 0) targetSpd *= (ship.warpPower || 1.45);
  if (ship.shield <= 0) targetSpd *= 0.65;

  ship.speed += (targetSpd - ship.speed) * Math.min(1, dt * (ship.warpT > 0 ? 5.5 : 3.2));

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

  // Neon energy guardrails
  if (ship.x < -1.18) { ship.x = -1.18; ship.vx = Math.max(0, ship.vx); ship.speed *= 0.96; }
  if (ship.x > 1.18) { ship.x = 1.18; ship.vx = Math.min(0, ship.vx); ship.speed *= 0.96; }

  // Smooth FOV kick
  const targetFov = ship.warpT > 0 ? 0.11 : (input.gas ? 0.04 : 0.015);
  ship.fovKick = (ship.fovKick || 0) + (targetFov - (ship.fovKick || 0)) * Math.min(1, dt * 6);

  // Warp Ring trigger
  if (seg.warpRingLane !== null && Math.abs(ship.x - seg.warpRingLane) < 0.38) {
    if (ship.lastWarpSeg !== seg.index) {
      ship.lastWarpSeg = seg.index;
      triggerWarp(ship, 1.5, 1.48);
      callbacks.onWarpGate?.(ship);
    }
  } else if (seg.index !== ship.lastWarpSeg) {
    ship.lastWarpSeg = -1;
  }

  // Shield recharge pad
  if (seg.hasRecharge && Math.abs(ship.x - seg.rechargeLane) < 0.38) {
    if (ship.lastShieldSeg !== seg.index) {
      ship.lastShieldSeg = seg.index;
      ship.shield = Math.min(ship.maxShield, ship.shield + 35);
      callbacks.onShieldUp?.(ship);
    }
  } else if (seg.index !== ship.lastShieldSeg) {
    ship.lastShieldSeg = -1;
  }

  // Advance forward
  ship.z = Math.min(level.totalLength, ship.z + ship.speed * dt);
  ship.progress = Math.max(0, Math.min(1, ship.z / level.finishDist));
  ship.raceTime += dt;
}
