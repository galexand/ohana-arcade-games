export const GOAL_HALF_W = 3.66;
export const GOAL_H = 2.44;
export const GOAL_Z = 11.0;
export const NET_BACK_Z = 12.6;
export const WALL_Z = 6.2;
export const KEEPER_Z = 10.6;
export const BALL_R = 0.22;
export const GRAVITY = 9.81;
export const MAGNUS_K = 0.42;

const CAM_Y = 1.75;
const CAM_Z = -4.2;

export function project3D(x, y, z, viewW, viewH) {
  const dz = Math.max(0.4, z - CAM_Z);
  const focal = Math.min(viewW * 0.88, viewH * 1.15);
  const scale = focal / dz;
  const horizonY = viewH * 0.36;
  return {
    sx: viewW * 0.5 + x * scale,
    sy: horizonY + (CAM_Y - y) * scale,
    scale,
  };
}

export function computeLaunchVelocity(aimX, power, curveAmt = 0, curveSign = 1) {
  const p = Math.max(0, Math.min(1, power));
  const vz = 14.5 + p * 8.5;
  const flightT = GOAL_Z / vz;
  const targetX = aimX * GOAL_HALF_W;

  let targetY;
  if (p < 0.14) targetY = -0.15 + p * 1.8;
  else if (p > 0.96) targetY = 3.15 + (p - 0.96) * 14;
  else targetY = 0.38 + ((p - 0.14) / 0.82) * 1.94;

  const vy = (targetY - BALL_R + 0.5 * GRAVITY * flightT * flightT) / flightT;
  const omega = Math.max(0, Math.min(1, curveAmt)) * (curveSign >= 0 ? 1 : -1) * 1.15;
  // Counter-aim slightly so a curved shot bends dramatically AROUND the wall while still shifting laterally
  const curveShift = 0.5 * omega * vz * MAGNUS_K * flightT * flightT;
  const vx = (targetX - curveShift * 0.5) / flightT;

  return { vx, vy, vz, omega, flightT };
}

export function predictArc(aimX, power, curveAmt = 0, curveSign = 1, windX = 0, steps = 16) {
  const lv = computeLaunchVelocity(aimX, power, curveAmt, curveSign);
  const pts = [{ x: 0, y: BALL_R, z: 0 }];
  let x = 0, y = BALL_R, z = 0;
  let vx = lv.vx, vy = lv.vy, vz = lv.vz;
  const dt = 0.032;
  for (let i = 0; i < steps; i++) {
    vx += (lv.omega * vz * MAGNUS_K + windX * 0.45) * dt;
    vy -= GRAVITY * dt;
    x += vx * dt;
    y = Math.max(BALL_R, y + vy * dt);
    z += vz * dt;
    pts.push({ x, y, z });
    if (z >= GOAL_Z) break;
  }
  return pts;
}

/**
 * Integrates one physics step for the soccer ball and returns an event if a key
 * collision/outcome occurs: null | 'wall' | 'save' | 'post' | 'goal' | 'miss' | 'short'.
 */
export function stepBallPhysics(ball, ctxState, dt) {
  if (!ball.active) return null;

  const prevZ = ball.z;
  ball.vx += (ball.omega * ball.vz * MAGNUS_K + (ctxState.windX || 0) * 0.45) * dt;
  ball.vy -= GRAVITY * dt;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;
  ball.rot += dt * Math.max(6, Math.hypot(ball.vx, ball.vy, ball.vz) * 0.9);

  // Turf bounce
  if (ball.y < BALL_R) {
    ball.y = BALL_R;
    if (ball.vy < -1.5) ball.vy = -ball.vy * 0.48;
    else ball.vy = 0;
    ball.vx *= 0.92;
    ball.vz *= 0.92;
    if (ball.z < 5.5 && ball.vz < 8) {
      ball.active = false;
      return 'short';
    }
  }

  // Defensive wall collision at WALL_Z
  if (ctxState.wallCount > 0 && !ball.rebounded && prevZ < WALL_Z && ball.z >= WALL_Z) {
    const t = (WALL_Z - prevZ) / Math.max(0.001, ball.z - prevZ);
    const wx = ball.x - ball.vx * dt * (1 - t);
    const wy = ball.y - ball.vy * dt * (1 - t);
    if (Math.abs(wx) <= ctxState.wallHalfW + BALL_R * 0.5 && wy <= ctxState.wallHeight + ball.wallJumpH) {
      ball.z = WALL_Z - BALL_R;
      ball.vz = -Math.abs(ball.vz) * 0.38;
      ball.vx += (wx >= 0 ? 1 : -1) * 2.2;
      ball.vy = Math.max(2.0, ball.vy * 0.5);
      ball.rebounded = true;
      return 'wall';
    }
  }

  // Goalkeeper save check at KEEPER_Z
  if (!ball.rebounded && prevZ < KEEPER_Z && ball.z >= KEEPER_Z) {
    const dx = ball.x - ctxState.keeperX;
    const dy = ball.y - ctxState.keeperY;
    if (Math.abs(dx) <= 0.72 && dy >= -0.85 && dy <= 0.85) {
      ball.z = KEEPER_Z - BALL_R;
      ball.vz = -Math.abs(ball.vz) * 0.42;
      ball.vx += (dx >= 0 ? 1 : -1) * 3.5;
      ball.vy = 2.8;
      ball.rebounded = true;
      return 'save';
    }
  }

  // Goal plane at GOAL_Z (posts, crossbar, goal, or miss)
  if (!ball.scored && !ball.rebounded && prevZ < GOAL_Z && ball.z >= GOAL_Z) {
    const absX = Math.abs(ball.x);
    const hitLeftRightPost = Math.abs(absX - GOAL_HALF_W) <= 0.24 && ball.y <= GOAL_H + 0.16;
    const hitCrossbar = absX <= GOAL_HALF_W + 0.2 && Math.abs(ball.y - GOAL_H) <= 0.22;

    if (hitLeftRightPost || hitCrossbar) {
      ball.hitPost = true;
      // 40% inward ricochet chance on edge post hits for exciting "POST & IN!"
      if (hitLeftRightPost && absX < GOAL_HALF_W + 0.05) {
        ball.vx *= -0.55;
        ball.vz *= 0.65;
        ball.scored = true;
        return 'postIn';
      }
      ball.vz = -Math.abs(ball.vz) * 0.45;
      ball.vy = hitCrossbar ? Math.max(1.5, ball.vy * 0.6) : ball.vy;
      ball.rebounded = true;
      return 'post';
    }

    if (absX < GOAL_HALF_W && ball.y >= 0 && ball.y < GOAL_H) {
      ball.scored = true;
      return 'goal';
    }

    ball.active = false;
    return ball.y >= GOAL_H ? 'over' : 'wide';
  }

  // Net back capture
  if (ball.scored && ball.z >= NET_BACK_Z) {
    ball.z = NET_BACK_Z;
    ball.vz *= -0.18;
    ball.vx *= 0.35;
    ball.active = false;
  }

  // Stop after rebound settles
  if (ball.rebounded && (ball.z < -2 || ball.flightAge > 2.2)) {
    ball.active = false;
  }
  return null;
}
