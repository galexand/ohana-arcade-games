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
export const COYOTE_TIME = 0.12;
export const BUFFER_TIME = 0.14;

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

export function resolvePlatforms(ball, platforms, prevBottomY, dt, events) {
  let landed = false;
  let riding = null;

  for (const p of platforms) {
    if (p.kind === 'crumble' && p.crumbleState === 'gone') continue;
    if (ball.x + BALL_R < p.x || ball.x - BALL_R > p.x + p.w) continue;

    const sy = surfaceYAt(p, ball.x);
    const curBottom = ball.y + BALL_R;

    // Swept top-surface landing (works cleanly on slopes, fast falls & moving platforms!)
    if (ball.vy >= -40 && prevBottomY <= sy + 18 && curBottom >= sy - 4) {
      ball.y = sy - BALL_R;
      const wasAir = !ball.grounded;
      ball.grounded = true;
      ball.doubleJumpReady = true;
      landed = true;
      riding = p;

      if (wasAir && ball.vy > 180) {
        ball.squash = 0.28;
        events.push({ type: 'land', x: ball.x, y: sy });
      }

      if (p.kind === 'bounce') {
        ball.vy = -BOUNCE_V;
        ball.grounded = false;
        ball.doubleJumpReady = true;
        ball.squash = 0.36;
        events.push({ type: 'bounce', x: ball.x, y: sy });
        return { landed: false, riding: null };
      }

      ball.vy = 0;
      if (p.kind === 'boost') {
        const dir = ball.vx >= -20 ? 1 : -1;
        ball.vx = dir * Math.max(Math.abs(ball.vx), 660);
        ball.turboTimer = 0.65;
        events.push({ type: 'boost', x: ball.x, y: sy });
      } else if (p.kind === 'slope' && p.slopeDy) {
        // Gravity downhill acceleration!
        ball.vx += (p.slopeDy > 0 ? 1 : -1) * 420 * dt;
      } else if (p.kind === 'crumble' && p.crumbleState === 'solid') {
        p.crumbleState = 'shaking';
        p.crumbleTimer = 0.55;
        events.push({ type: 'crumble', x: p.x + p.w * 0.5, y: p.y });
      }
      break;
    }
  }

  if (riding && (riding.dx || riding.dy)) {
    ball.x += riding.dx;
    ball.y += riding.dy;
  }

  return { landed, riding };
}
