export const GOAL_HALF_W = 3.66;
export const GOAL_H = 2.44;
export const GOAL_Z = 11.0;
export const NET_BACK_Z = 12.6;
export const WALL_Z = 6.2;
export const KEEPER_Z = 10.6;
export const BALL_R = 0.22;
export const POST_R = 0.08;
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

export function computeLaunchVelocity(aimX, power, curveAmt = 0, curveSign = 1, opts = {}) {
  const p = Math.max(0, Math.min(1, power));
  const kickX = opts.kickX || 0;
  const speedMult = (opts.speedMult || 1) * (opts.superKind === 'meteor_cannon' ? 1.24 : 1);
  const spinMult = (opts.spinMult || 1) * (opts.superKind === 'plasma_curve' ? 1.45 : 1);

  const isWormBurner = p >= 0.10 && p <= 0.20 && !opts.superKind;
  const vz = (isWormBurner ? 16.5 : (14.5 + p * 8.5)) * speedMult;
  const flightT = GOAL_Z / vz;
  const targetX = aimX * GOAL_HALF_W;

  let targetY;
  if (p < 0.10) targetY = -0.15 + p * 1.8;
  else if (p > 0.96 && opts.superKind !== 'rainbow_dip') targetY = 3.15 + (p - 0.96) * 14;
  else targetY = 0.38 + ((Math.min(0.95, p) - 0.14) / 0.82) * 1.94;

  let vy = isWormBurner ? 1.85 : (targetY - BALL_R + 0.5 * GRAVITY * flightT * flightT) / flightT;
  if (opts.superKind === 'rainbow_dip') {
    vy += 1.65; // high arc that dips sharply past the wall under the crossbar!
  }

  const effCurve = opts.superKind === 'plasma_curve' ? Math.max(0.75, curveAmt) : curveAmt;
  const omega = Math.max(0, Math.min(1.4, effCurve)) * (curveSign >= 0 ? 1 : -1) * 1.15 * spinMult;
  // Counter-aim from kickX so curved shots bow around the wall and bend back toward targetX
  const curveShift = 0.5 * omega * vz * MAGNUS_K * flightT * flightT;
  const vx = (targetX - kickX - curveShift * 0.5) / flightT;
  const mps = Math.hypot(vx, vy, vz);
  const kmh = Math.round(mps * 4.5);

  return { vx, vy, vz, omega, flightT, mps, kmh };
}

export function predictArc(aimX, power, curveAmt = 0, curveSign = 1, windX = 0, steps = 20, opts = {}) {
  const kickX = opts.kickX || 0;
  const lv = computeLaunchVelocity(aimX, power, curveAmt, curveSign, opts);
  const simBall = {
    x: kickX, y: BALL_R, z: 0,
    vx: lv.vx, vy: lv.vy, vz: lv.vz, omega: lv.omega,
    rot: 0, active: true, scored: false, rebounded: false, hitPost: false,
    flightAge: 0, wallJumpH: 0,
    rainbowDip: opts.superKind === 'rainbow_dip',
    knuckle: opts.superKind === 'knuckle_mirage',
  };
  const pts = [{ x: kickX, y: BALL_R, z: 0 }];
  const totalT = Math.min(0.95, (GOAL_Z / Math.max(8, lv.vz)) * 1.04);
  const stepDt = totalT / Math.max(8, steps);
  const ctx = { windX, wallCount: 0, wallHalfW: 0, wallHeight: 1.48, keeperX: 999, keeperY: 999, previewOnly: true };

  for (let i = 0; i < steps; i++) {
    simBall.flightAge += stepDt;
    const ev = stepBallPhysics(simBall, ctx, stepDt);
    pts.push({ x: simBall.x, y: simBall.y, z: simBall.z });
    if (ev === 'short' || simBall.z >= GOAL_Z || !simBall.active) break;
  }
  return pts;
}

/**
 * 8x sub-stepped 3D soccer ballistics with frame-rate-independent turf drag,
 * discrete jumping wall window (low worm-burners slip underneath!), 2D diving
 * keeper reach, cylinder post/crossbar normals, and 3D net containment.
 */
export function stepBallPhysics(ball, ctxState, dt) {
  if (!ball.active) return null;

  const SUB = 8;
  const subDt = dt / SUB;
  let eventOut = null;

  for (let s = 0; s < SUB; s++) {
    if (!ball.active) break;
    const prevX = ball.x;
    const prevY = ball.y;
    const prevZ = ball.z;

    let ax = ball.omega * ball.vz * MAGNUS_K + (ctxState.windX || 0) * 0.45;
    if (ball.knuckle) {
      ax += Math.sin((ball.flightAge + s * subDt) * 17) * 8.5;
    }
    let ay = -GRAVITY;
    if (ball.rainbowDip && ball.z > WALL_Z * 0.82) {
      ay -= 5.8;
    }

    ball.vx += ax * subDt;
    ball.vy += ay * subDt;
    // Gentle realistic spin decay
    ball.omega *= Math.pow(0.992, subDt * 60);

    ball.x += ball.vx * subDt;
    ball.y += ball.vy * subDt;
    ball.z += ball.vz * subDt;
    ball.rot += subDt * Math.max(6, Math.hypot(ball.vx, ball.vy, ball.vz) * 0.9);

    // Frame-rate-independent turf bounce & rolling drag (60Hz === 120Hz!)
    if (ball.y < BALL_R) {
      ball.y = BALL_R;
      if (ball.vy < -1.5) {
        ball.vy = -ball.vy * 0.48;
        ball.bouncedTurf = true;
      } else {
        ball.vy = 0;
      }
      const turfDrag = Math.pow(0.92, subDt * 60);
      ball.vx *= turfDrag;
      ball.vz *= turfDrag;
      if (ball.z < 5.5 && ball.vz < 8) {
        ball.active = false;
        return eventOut || 'short';
      }
    }

    if (ctxState.previewOnly) continue;

    // Defensive wall collision at WALL_Z (jumping wall leaves gap underneath for worm-burners!)
    if (ctxState.wallCount > 0 && !ball.rebounded && prevZ < WALL_Z && ball.z >= WALL_Z) {
      const f = (WALL_Z - prevZ) / Math.max(0.0001, ball.z - prevZ);
      const wx = prevX + (ball.x - prevX) * f;
      const wy = prevY + (ball.y - prevY) * f;
      const jumpH = ball.wallJumpH || 0;
      const wallCx = ctxState.wallCenterX || 0;
      const underWall = jumpH > 0.24 && wy < jumpH + 0.08;
      if (!underWall && Math.abs(wx - wallCx) <= ctxState.wallHalfW + BALL_R * 0.5 && wy <= ctxState.wallHeight + jumpH) {
        ball.x = wx;
        ball.y = wy;
        ball.z = WALL_Z - BALL_R;
        ball.vz = -Math.abs(ball.vz) * 0.38;
        ball.vx += (wx >= wallCx ? 1 : -1) * 2.2;
        ball.vy = Math.max(2.0, ball.vy * 0.5);
        ball.omega *= 0.35;
        ball.rebounded = true;
        eventOut = eventOut || 'wall';
        continue;
      }
    }

    // 2D (X, Y) Diving Goalkeeper collision at KEEPER_Z (interpolated crossing!)
    if (!ball.rebounded && prevZ < KEEPER_Z && ball.z >= KEEPER_Z) {
      const f = (KEEPER_Z - prevZ) / Math.max(0.0001, ball.z - prevZ);
      const kx = prevX + (ball.x - prevX) * f;
      const ky = prevY + (ball.y - prevY) * f;
      const dx = kx - ctxState.keeperX;
      const dy = ky - ctxState.keeperY;
      const reachX = 0.72 + (ctxState.keeperReachBonus || 0);
      const reachY = 0.85;
      if (Math.abs(dx) <= reachX && Math.abs(dy) <= reachY) {
        const edgeRatio = Math.max(Math.abs(dx) / reachX, Math.abs(dy) / reachY);
        // Reuben's 625 Meteor Cannon powers through outer fingertip grazes!
        if (ball.pierceFingertip && edgeRatio > 0.82) {
          ball.vx *= 0.85;
          ball.vz *= 0.88;
        } else {
          ball.x = kx;
          ball.y = ky;
          ball.z = KEEPER_Z - BALL_R;
          ball.vz = -Math.abs(ball.vz) * 0.42;
          ball.vx += (dx >= 0 ? 1 : -1) * 3.5;
          ball.vy = 2.8;
          ball.omega *= 0.3;
          ball.rebounded = true;
          eventOut = eventOut || 'save';
          continue;
        }
      }
    }

    // Goal plane at GOAL_Z (true cylinder post/crossbar normals — zero outward ghost goals!)
    if (!ball.scored && !ball.rebounded && prevZ < GOAL_Z && ball.z >= GOAL_Z) {
      const f = (GOAL_Z - prevZ) / Math.max(0.0001, ball.z - prevZ);
      const gx = prevX + (ball.x - prevX) * f;
      const gy = prevY + (ball.y - prevY) * f;
      const absX = Math.abs(gx);
      const postDist = Math.abs(absX - GOAL_HALF_W);
      const hitLeftRightPost = postDist <= (BALL_R + 0.02) && gy <= GOAL_H + 0.16;
      const hitCrossbar = absX <= GOAL_HALF_W + 0.18 && Math.abs(gy - GOAL_H) <= 0.22;

      if (hitLeftRightPost || hitCrossbar) {
        ball.x = gx;
        ball.y = gy;
        ball.hitPost = true;
        // True inner-face post graze: ONLY deflects inward into goal when center is inside GOAL_HALF_W!
        if (hitLeftRightPost && !hitCrossbar && absX < GOAL_HALF_W - 0.015) {
          const inwardSign = -Math.sign(gx || 1);
          ball.vx = inwardSign * Math.max(1.8, Math.abs(ball.vx) * 0.55);
          ball.vz = Math.max(4.5, ball.vz * 0.68);
          ball.omega *= 0.4;
          ball.scored = true;
          eventOut = eventOut || 'postIn';
          continue;
        }
        // Outer post face or crossbar bounces OUTWARD cleanly!
        ball.z = GOAL_Z - BALL_R * 0.5;
        ball.vz = -Math.abs(ball.vz) * 0.45;
        if (hitLeftRightPost) {
          ball.vx = Math.sign(gx || 1) * Math.max(2.2, Math.abs(ball.vx) * 0.6);
        }
        if (hitCrossbar) {
          ball.vy = gy >= GOAL_H ? Math.max(2.0, Math.abs(ball.vy) * 0.55) : -Math.abs(ball.vy) * 0.35;
        }
        ball.rebounded = true;
        eventOut = eventOut || 'post';
        continue;
      }

      if (absX < GOAL_HALF_W && gy >= 0 && gy < GOAL_H) {
        ball.x = gx;
        ball.y = gy;
        ball.scored = true;
        eventOut = eventOut || 'goal';
        continue;
      }

      ball.active = false;
      return eventOut || (gy >= GOAL_H ? 'over' : 'wide');
    }

    // 3D Net containment (back, left, right, roof) — ball drops naturally to turf instead of freezing mid-air!
    if (ball.scored) {
      if (ball.x < -GOAL_HALF_W + BALL_R) {
        ball.x = -GOAL_HALF_W + BALL_R;
        ball.vx = Math.abs(ball.vx) * 0.25;
      } else if (ball.x > GOAL_HALF_W - BALL_R) {
        ball.x = GOAL_HALF_W - BALL_R;
        ball.vx = -Math.abs(ball.vx) * 0.25;
      }
      if (ball.y > GOAL_H - BALL_R) {
        ball.y = GOAL_H - BALL_R;
        ball.vy = -Math.abs(ball.vy) * 0.25;
      }
      if (ball.z >= NET_BACK_Z) {
        ball.z = NET_BACK_Z;
        ball.vz = -Math.abs(ball.vz) * 0.16;
        ball.vx *= 0.35;
        ball.vy *= 0.45;
        ball.omega *= 0.2;
      }
      if (ball.z >= GOAL_Z + 0.2 && ball.y <= BALL_R + 0.02 && Math.hypot(ball.vx, ball.vz) < 1.2) {
        ball.active = false;
      }
      if (ball.flightAge > 1.45) {
        ball.active = false;
      }
    }

    // Stop after rebound settles
    if (ball.rebounded && (ball.z < -2 || ball.flightAge > 2.2)) {
      ball.active = false;
    }
  }

  return eventOut;
}
