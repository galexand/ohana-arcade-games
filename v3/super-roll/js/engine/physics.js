export const BALL_R = 26;
export const GRAVITY = 1580;
export const MAX_FALL = 980;
export const MAX_SPEED = 450;
export const TURBO_SPEED = 720;
export const GROUND_ACCEL = 1650;
export const AIR_ACCEL = 940;
export const JUMP_V = 630;
export const DOUBLE_JUMP_V = 560;
export const BOUNCE_V = 870;
export const SLAM_V = 920;
export const COYOTE_TIME = 0.12;
export const BUFFER_TIME = 0.14;
export const MAGNET_ORB_TIME = 6.5;

export function surfaceYAt(plat, wx) {
  if (plat.kind !== 'slope' || !plat.slopeDy) return plat.y;
  const u = Math.max(0, Math.min(1, (wx - plat.x) / Math.max(1, plat.w)));
  return plat.y + plat.slopeDy * u;
}

export function updateMovingPlatforms(platforms, time, dt) {
  for (const p of platforms) {
    if (p.kind === 'moving') {
      const prevX = p.x;
      const prevY = p.y;
      const off = Math.sin(time * p.moveSpeed + p.phase) * p.moveAmp;
      if (p.moveAxis === 'x') p.x = p.baseX + off;
      else p.y = p.baseY + off;
      p.dx = p.x - prevX;
      p.dy = p.y - prevY;
    } else if (p.kind === 'crumble') {
      p.dx = 0; p.dy = 0;
      if (p.crumbleState === 'shaking') {
        p.crumbleTimer -= dt;
        if (p.crumbleTimer <= 0) {
          p.crumbleState = 'gone';
          p.crumbleTimer = 2.6;
        }
      } else if (p.crumbleState === 'gone') {
        p.crumbleTimer -= dt;
        if (p.crumbleTimer <= 0) {
          p.crumbleState = 'solid';
          p.crumbleTimer = 0;
        }
      }
    } else {
      p.dx = 0; p.dy = 0;
    }
  }
}

export function resolvePlatforms(ball, platforms, prevBottomY, dt, events, opts = {}) {
  const slopeMult = opts.slopeMult ?? 1;
  const bounceMult = opts.bounceMult ?? 1;
  const aeroCurl = Boolean(opts.aeroCurl);
  const jumpHeld = Boolean(opts.jumpHeld);

  let landed = false;
  let riding = null;

  for (const p of platforms) {
    if (p.kind === 'crumble' && p.crumbleState === 'gone') continue;
    if (ball.x + BALL_R < p.x || ball.x - BALL_R > p.x + p.w) continue;

    const sy = surfaceYAt(p, ball.x);
    const curBottom = ball.y + BALL_R;
    const platDyPad = Math.abs(p.dy || 0) + 2;

    // Swept top-surface landing (works cleanly on slopes, fast falls & moving platforms!)
    if (ball.vy >= -40 && prevBottomY <= sy + 18 + platDyPad && curBottom >= sy - 4 - platDyPad) {
      ball.y = sy - BALL_R;
      const wasAir = !ball.grounded;
      const wasSlamming = Boolean(ball.slamming);
      ball.grounded = true;
      ball.doubleJumpReady = true;
      ball.slamming = false;
      landed = true;
      riding = p;

      if (wasAir && ball.vy > 180) {
        ball.squash = wasSlamming ? 0.42 : 0.28;
        events.push({ type: wasSlamming ? 'slamImpact' : 'land', x: ball.x, y: sy, slam: wasSlamming });
      }

      if (p.kind === 'bounce') {
        const vaultBonus = wasSlamming ? 1.18 : 1.0;
        ball.vy = -BOUNCE_V * bounceMult * vaultBonus;
        ball.grounded = false;
        ball.doubleJumpReady = true;
        ball.squash = 0.38;
        events.push({ type: 'bounce', x: ball.x, y: sy, mega: wasSlamming });
        return { landed: false, riding: null };
      }

      // Meteor Slam + holding Jump triggers a springy Mega Vault off any solid slab!
      if (wasAir && wasSlamming && jumpHeld) {
        ball.vy = -JUMP_V * 1.18 * bounceMult;
        ball.grounded = false;
        ball.doubleJumpReady = true;
        ball.squash = -0.28;
        events.push({ type: 'slamVault', x: ball.x, y: sy });
        return { landed: false, riding: null };
      }

      ball.vy = 0;
      if (p.kind === 'boost') {
        const dir = ball.vx >= -20 ? 1 : -1;
        ball.vx = dir * Math.max(Math.abs(ball.vx), 660);
        ball.turboTimer = 0.65;
        events.push({ type: 'boost', x: ball.x, y: sy });
      } else if (p.kind === 'slope' && p.slopeDy) {
        const slopeDir = p.slopeDy > 0 ? 1 : -1;
        const curlMult = aeroCurl ? 1.55 : 1.0;
        ball.vx += slopeDir * 420 * slopeMult * curlMult * dt;
        if (wasAir && wasSlamming) {
          ball.vx += slopeDir * 210 * slopeMult;
          ball.turboTimer = Math.max(ball.turboTimer || 0, 0.35);
        }
      } else if (p.kind === 'crumble' && p.crumbleState === 'solid') {
        p.crumbleState = 'shaking';
        p.crumbleTimer = 0.55;
        events.push({ type: 'crumble', x: p.x + p.w * 0.5, y: p.y });
      }
      break;
    }
  }

  // Carry horizontally with moving platform & re-snap exact surface Y (no double-dy drift!)
  if (riding && (riding.dx || riding.dy)) {
    ball.x += riding.dx;
    ball.y = surfaceYAt(riding, ball.x) - BALL_R;
  }

  return { landed, riding };
}
