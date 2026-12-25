import {
  BALL_R,
  GOAL_H,
  GOAL_HALF_W,
  GOAL_Z,
  KEEPER_Z,
  NET_BACK_Z,
  WALL_Z,
  predictArc,
  project3D,
} from '../engine/ballistics.js';
import { t } from '../i18n.js';

const THEMES = [
  { sky: ['#0284c7', '#7dd3fc', '#fef3c7'], ocean: '#0369a1', grassA: '#16a34a', grassB: '#22c55e', sand: '#fde68a', crowd: ['#ef4444', '#facc15', '#38bdf8', '#ec4899', '#fff'] },
  { sky: ['#c2410c', '#fb923c', '#fda4af'], ocean: '#1e3a8a', grassA: '#15803d', grassB: '#16a34a', sand: '#f59e0b', crowd: ['#fde047', '#fb7185', '#c084fc', '#fff'] },
  { sky: ['#060919', '#0f172a', '#1e3a8a'], ocean: '#0c4a6e', grassA: '#14532d', grassB: '#166534', sand: '#475569', crowd: ['#38bdf8', '#facc15', '#f472b6', '#4ade80'] },
];

// Precomputed resize-invariant Halton star coordinates (zero diagonal modulo lines!)
function halton(index, base) {
  let result = 0;
  let f = 1 / base;
  let i = index;
  while (i > 0) {
    result += f * (i % base);
    i = Math.floor(i / base);
    f /= base;
  }
  return result;
}
export const STAR_COORDS = Array.from({ length: 46 }, (_, i) => ({
  u: halton(i + 1, 2),
  v: halton(i + 1, 3),
  r: i % 4 === 0 ? 2.1 : 1.3,
}));

function drawPalm(ctx, x, y, scale, flip, sway) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip * scale, scale);
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(8 + sway * 4, -36, 16 + sway * 8, -72);
  ctx.stroke();
  ctx.translate(16 + sway * 8, -72);
  ctx.fillStyle = '#15803d';
  for (let a = -2.2; a <= 1.2; a += 0.68) {
    ctx.save();
    ctx.rotate(a + sway * 0.08);
    ctx.beginPath();
    ctx.ellipse(20, 0, 22, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawSkyAndPitch(ctx, state, viewW, viewH) {
  const th = THEMES[state.cfg.theme || 0];
  const horizonY = viewH * 0.36;

  const grad = ctx.createLinearGradient(0, 0, 0, horizonY + 20);
  grad.addColorStop(0, th.sky[0]);
  grad.addColorStop(0.6, th.sky[1]);
  grad.addColorStop(1, th.sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, viewW, viewH);

  // Stars & glowing floodlights on Night stadiums
  if (state.cfg.theme === 2) {
    ctx.fillStyle = '#fff';
    for (let i = 0; i < STAR_COORDS.length; i++) {
      const sc = STAR_COORDS[i];
      const sx = sc.u * viewW;
      const sy = sc.v * (horizonY * 0.72);
      ctx.globalAlpha = 0.32 + Math.abs(Math.sin(state.time * 2 + i * 1.3)) * 0.65;
      ctx.beginPath(); ctx.arc(sx, sy, sc.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const side of [0.1, 0.9]) {
      const lx = viewW * side;
      const g = ctx.createRadialGradient(lx, viewH * 0.11, 8, lx, viewH * 0.25, viewW * 0.34);
      g.addColorStop(0, 'rgba(255, 255, 230, 0.52)');
      g.addColorStop(1, 'rgba(255, 255, 230, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, viewW, viewH);
    }
  } else {
    ctx.fillStyle = state.cfg.theme === 1 ? '#fed7aa' : '#fde047';
    ctx.beginPath(); ctx.arc(viewW * 0.82, viewH * (state.cfg.theme === 1 ? 0.25 : 0.14), 34, 0, Math.PI * 2); ctx.fill();
  }

  // Distant volcanic Kauaʻi island headland + turquoise ocean + sandy beach apron!
  ctx.fillStyle = state.cfg.theme === 2 ? '#1e293b' : '#0f766e';
  ctx.beginPath();
  ctx.moveTo(0, horizonY - 36);
  ctx.quadraticCurveTo(viewW * 0.18, horizonY - 78, viewW * 0.36, horizonY - 36);
  ctx.quadraticCurveTo(viewW * 0.78, horizonY - 68, viewW, horizonY - 36);
  ctx.lineTo(viewW, horizonY);
  ctx.lineTo(0, horizonY);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = th.ocean;
  ctx.fillRect(0, horizonY - 36, viewW, 18);
  // Rolling white ocean surf
  ctx.strokeStyle = 'rgba(255,255,255,0.48)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const wx = ((i * viewW * 0.19 + state.time * 18) % (viewW + 120)) - 60;
    ctx.beginPath(); ctx.moveTo(wx, horizonY - 24); ctx.lineTo(wx + 54, horizonY - 24); ctx.stroke();
  }
  // Golden beach sand strip
  ctx.fillStyle = th.sand;
  ctx.fillRect(0, horizonY - 18, viewW, 20);

  // Swaying palms flanking stadium stands
  const sway = Math.sin(state.time * 1.8 + (state.cfg.windX || 0));
  drawPalm(ctx, viewW * 0.08, horizonY - 8, Math.min(1.1, viewH / 650), 1, sway);
  drawPalm(ctx, viewW * 0.92, horizonY - 8, Math.min(1.1, viewH / 650), -1, -sway);

  // Two-tier cheering stadium stands + Jumbotron scoreboard
  const standW = Math.min(viewW * 0.72, 680);
  const standX = (viewW - standW) * 0.5;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.beginPath(); ctx.roundRect(standX, horizonY - 40, standW, 40, 8); ctx.fill();
  const isGoalWave = state.phase === 'settle' && (state.lastShotOutcome === 'goal' || state.lastShotOutcome === 'postIn');
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 36; i++) {
      const cx = standX + 12 + ((standW - 24) / 35) * i;
      const bob = Math.sin(state.time * (isGoalWave ? 10 : 4.5) + i * 0.55 + row) * (isGoalWave ? 6 : 1.8);
      ctx.fillStyle = th.crowd[(i + row * 2) % th.crowd.length];
      ctx.beginPath(); ctx.arc(cx, horizonY - 26 + row * 12 + bob, 3.3, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Jumbotron above center stand (shows shot speed km/h & shootout score!)
  const jbW = 156, jbH = 26;
  const jbX = viewW * 0.5 - jbW * 0.5, jbY = horizonY - 68;
  ctx.fillStyle = '#090d24';
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(jbX, jbY, jbW, jbH, 6); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fde047';
  ctx.font = '900 11px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  let jbText = state.lastShotKmh > 0 ? `⚡ ${state.lastShotKmh} KM/H` : 'OHANA ARENA';
  if (state.mode === 'cup' || state.mode === '2p') {
    jbText = `${state.shootout.goalsA} - ${state.shootout.goalsB}${state.lastShotKmh ? ` • ${state.lastShotKmh}km/h` : ''}`;
  }
  ctx.fillText(jbText, viewW * 0.5, jbY + jbH * 0.5 + 0.5);

  // Striped 3D perspective pitch
  ctx.fillStyle = th.grassA;
  ctx.fillRect(0, horizonY, viewW, viewH - horizonY);
  for (let z = 0; z < 16; z += 2) {
    const a = project3D(-16, 0, z, viewW, viewH);
    const b = project3D(16, 0, z, viewW, viewH);
    const c = project3D(16, 0, z + 1, viewW, viewH);
    const d = project3D(-16, 0, z + 1, viewW, viewH);
    ctx.fillStyle = th.grassB;
    ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.lineTo(c.sx, c.sy); ctx.lineTo(d.sx, d.sy); ctx.closePath(); ctx.fill();
  }

  // Penalty box lines & kick spot
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.lineWidth = 3;
  const bl = project3D(-9.2, 0, -2, viewW, viewH);
  const br = project3D(9.2, 0, -2, viewW, viewH);
  const tl = project3D(-9.2, 0, GOAL_Z, viewW, viewH);
  const tr = project3D(9.2, 0, GOAL_Z, viewW, viewH);
  ctx.beginPath();
  ctx.moveTo(bl.sx, bl.sy); ctx.lineTo(tl.sx, tl.sy);
  ctx.lineTo(tr.sx, tr.sy); ctx.lineTo(br.sx, br.sy);
  ctx.stroke();

  const spot = project3D(state.kickX || 0, 0, 0, viewW, viewH);
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.ellipse(spot.sx, spot.sy, 10, 4, 0, 0, Math.PI * 2); ctx.fill();

  // Animated wind flag & pitch wind streaks when windX != 0
  if (Math.abs(state.cfg.windX) > 0.1) {
    const fp = project3D(GOAL_HALF_W + 1.15, 0, GOAL_Z, viewW, viewH);
    const ft = project3D(GOAL_HALF_W + 1.15, 2.8, GOAL_Z, viewW, viewH);
    ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(fp.sx, fp.sy); ctx.lineTo(ft.sx, ft.sy); ctx.stroke();
    const dir = Math.sign(state.cfg.windX);
    const flutter = Math.sin(state.time * 12) * 5;
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(ft.sx, ft.sy);
    ctx.lineTo(ft.sx + dir * 30, ft.sy + 8 + flutter);
    ctx.lineTo(ft.sx, ft.sy + 18);
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 7; i++) {
      const wz = 1.5 + (i * 1.4);
      const wx = (((i * 2.3 + state.time * state.cfg.windX * 1.6) % 10) + 10) % 10 - 5;
      const p1 = project3D(wx, 0.8 + (i % 3) * 0.45, wz, viewW, viewH);
      const p2 = project3D(wx + dir * 0.9, 0.8 + (i % 3) * 0.45, wz, viewW, viewH);
      ctx.beginPath(); ctx.moveTo(p1.sx, p1.sy); ctx.lineTo(p2.sx, p2.sy); ctx.stroke();
    }
    ctx.restore();
  }
}

function drawGoalNetBack(ctx, state, viewW, viewH) {
  const fl = project3D(-GOAL_HALF_W, 0, GOAL_Z, viewW, viewH);
  const fr = project3D(GOAL_HALF_W, 0, GOAL_Z, viewW, viewH);
  const tl = project3D(-GOAL_HALF_W, GOAL_H, GOAL_Z, viewW, viewH);
  const tr = project3D(GOAL_HALF_W, GOAL_H, GOAL_Z, viewW, viewH);
  const bfl = project3D(-GOAL_HALF_W, 0, NET_BACK_Z, viewW, viewH);
  const bfr = project3D(GOAL_HALF_W, 0, NET_BACK_Z, viewW, viewH);
  const btl = project3D(-GOAL_HALF_W, GOAL_H, NET_BACK_Z, viewW, viewH);
  const btr = project3D(GOAL_HALF_W, GOAL_H, NET_BACK_Z, viewW, viewH);

  // Side & roof net mesh
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.30)';
  ctx.lineWidth = 1;
  for (let s = 1; s <= 4; s++) {
    const z = GOAL_Z + (s / 5) * (NET_BACK_Z - GOAL_Z);
    const sl0 = project3D(-GOAL_HALF_W, 0, z, viewW, viewH);
    const sl1 = project3D(-GOAL_HALF_W, GOAL_H, z, viewW, viewH);
    const sr0 = project3D(GOAL_HALF_W, 0, z, viewW, viewH);
    const sr1 = project3D(GOAL_HALF_W, GOAL_H, z, viewW, viewH);
    ctx.beginPath();
    ctx.moveTo(sl0.sx, sl0.sy); ctx.lineTo(sl1.sx, sl1.sy);
    ctx.lineTo(sr1.sx, sr1.sy); ctx.lineTo(sr0.sx, sr0.sy);
    ctx.stroke();
  }

  // Localized Gaussian 3D net bulge centered on (netImpactX, netImpactY)!
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.44)';
  ctx.lineWidth = 1.2;
  const impX = state.netImpactX || 0;
  const impY = state.netImpactY ?? 1.2;
  for (let i = 0; i <= 12; i++) {
    const u = i / 12;
    const x = -GOAL_HALF_W + u * GOAL_HALF_W * 2;
    const gaussX = Math.exp(-((x - impX) * (x - impX)) / 1.8);
    const bulgeZ = NET_BACK_Z + state.netRipple * gaussX * 0.55 * Math.cos(state.time * 24);
    const pTop = project3D(x, GOAL_H, NET_BACK_Z, viewW, viewH);
    const pMid = project3D(x, impY, bulgeZ, viewW, viewH);
    const pBot = project3D(x, 0, NET_BACK_Z, viewW, viewH);
    ctx.beginPath(); ctx.moveTo(pTop.sx, pTop.sy); ctx.quadraticCurveTo(pMid.sx, pMid.sy, pBot.sx, pBot.sy); ctx.stroke();
  }
  for (let j = 0; j <= 6; j++) {
    const y = (j / 6) * GOAL_H;
    const gaussY = Math.exp(-((y - impY) * (y - impY)) / 0.9);
    const bulgeZ = NET_BACK_Z + state.netRipple * gaussY * 0.55 * Math.cos(state.time * 24);
    const pL = project3D(-GOAL_HALF_W, y, NET_BACK_Z, viewW, viewH);
    const pM = project3D(impX, y, bulgeZ, viewW, viewH);
    const pR = project3D(GOAL_HALF_W, y, NET_BACK_Z, viewW, viewH);
    ctx.beginPath(); ctx.moveTo(pL.sx, pL.sy); ctx.quadraticCurveTo(pM.sx, pM.sy, pR.sx, pR.sy); ctx.stroke();
  }

  // Side depth supports
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)'; ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(tl.sx, tl.sy); ctx.lineTo(btl.sx, btl.sy); ctx.lineTo(bfl.sx, bfl.sy); ctx.lineTo(fl.sx, fl.sy);
  ctx.moveTo(tr.sx, tr.sy); ctx.lineTo(btr.sx, btr.sy); ctx.lineTo(bfr.sx, bfr.sy); ctx.lineTo(fr.sx, fr.sy);
  ctx.stroke();
}

function drawGoalFrontFrame(ctx, state, viewW, viewH) {
  const fl = project3D(-GOAL_HALF_W, 0, GOAL_Z, viewW, viewH);
  const fr = project3D(GOAL_HALF_W, 0, GOAL_Z, viewW, viewH);
  const tl = project3D(-GOAL_HALF_W, GOAL_H, GOAL_Z, viewW, viewH);
  const tr = project3D(GOAL_HALF_W, GOAL_H, GOAL_Z, viewW, viewH);

  // Front crisp white goal frame (drawn OVER balls inside the net!)
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(fl.sx, fl.sy); ctx.lineTo(tl.sx, tl.sy); ctx.lineTo(tr.sx, tr.sy); ctx.lineTo(fr.sx, fr.sy); ctx.stroke();

  // Golden Top Bins Target Ring
  if (state.targetRing && !state.targetRing.hit) {
    const rg = state.targetRing;
    const p = project3D(rg.x, rg.y, GOAL_Z, viewW, viewH);
    const rad = rg.r * p.scale * (0.94 + Math.sin(state.time * 6) * 0.06);
    ctx.save();
    ctx.strokeStyle = '#facc15'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(p.sx, p.sy, rad, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(250,204,21,0.45)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(p.sx, p.sy, rad * 0.58, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  // Interactive Goalkeeper Dive target zones when human is defending!
  if ((state.turnRole === 'keep' || state.mode === '2p') && ['aim', 'aiRunup'].includes(state.phase)) {
    if (state.turnRole === 'keep') {
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 2;
      for (const zx of [-2.4, 0, 2.4]) {
        for (const zy of [0.7, 1.85]) {
          const zp = project3D(zx, zy, GOAL_Z, viewW, viewH);
          ctx.beginPath(); ctx.arc(zp.sx, zp.sy, 16, 0, Math.PI * 2); ctx.stroke();
        }
      }
      ctx.restore();
    }
  }
}

function drawKeeper(ctx, state, viewW, viewH) {
  const base = project3D(state.keeperX, 0, KEEPER_Z, viewW, viewH);
  const mid = project3D(state.keeperX, state.keeperY, KEEPER_Z, viewW, viewH);
  const s = base.scale * 0.022;
  // Fixed dive lean: uses locked keeperDiveDir so reaching target NEVER snaps 63° backward!
  const lean = state.keeperDiving ? (state.keeperDiveDir || 0) * 0.62 : 0;

  // Boss color in Cup mode, Hero color when player is keeping!
  const humanKeeping = state.turnRole === 'keep' || state.mode === '2p';
  const kHero = state.mode === '2p' ? (state.shooterPlayer === 0 ? state.p2Hero : state.hero) : state.hero;
  const bodyCol = humanKeeping ? (kHero?.color || '#2563eb') : (state.cfg.bossColor || '#2563eb');

  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(base.sx, base.sy, 24 * s * 1.4, 8 * s, 0, 0, Math.PI * 2); ctx.fill();

  ctx.translate(mid.sx, mid.sy);
  ctx.rotate(lean);
  ctx.scale(s, s);

  // Articulated legs & boots!
  ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-9, 22); ctx.lineTo(-13, 38);
  ctx.moveTo(9, 22); ctx.lineTo(13, 38);
  ctx.stroke();

  // Ears
  ctx.fillStyle = bodyCol;
  for (const [ex, ey, rot] of [[-16, -32, -0.45], [16, -32, 0.45], [-22, -14, -1.0], [22, -14, 1.0]]) {
    ctx.save(); ctx.translate(ex, ey); ctx.rotate(rot);
    ctx.beginPath(); ctx.ellipse(0, 0, 7, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  const spread = state.keeperDiving ? 44 : 26;
  const armY = state.keeperDiving ? -16 : -10;
  ctx.strokeStyle = bodyCol; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-16, 4); ctx.lineTo(-spread, armY); ctx.moveTo(16, 4); ctx.lineTo(spread, armY); ctx.stroke();
  ctx.fillStyle = '#facc15';
  ctx.beginPath(); ctx.arc(-spread, armY, 7.5, 0, Math.PI * 2); ctx.arc(spread, armY, 7.5, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = bodyCol;
  ctx.beginPath(); ctx.ellipse(0, 6, 22, 24, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath(); ctx.ellipse(0, 10, 12, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = bodyCol;
  ctx.beginPath(); ctx.ellipse(0, -16, 17, 15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0f172a';
  const glance = (state.keeperMind?.biasX || 0) * 3;
  ctx.beginPath(); ctx.ellipse(-7 + glance, -18, 4.5, 5.5, 0, 0, Math.PI * 2); ctx.ellipse(7 + glance, -18, 4.5, 5.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawWall(ctx, state, viewW, viewH) {
  const n = state.cfg.wallCount;
  if (!n) return;
  const colors = ['#ef4444', '#f59e0b', '#a855f7', '#10b981', '#ec4899'];
  const jump = state.ball.wallJumpH || 0;
  // Subtle knee crouch telegraph during aim when wall plans to jump!
  const crouch = state.phase === 'aim' && state.wallWillJump ? -0.06 + Math.sin(state.time * 7) * 0.03 : 0;
  const wallCx = state.cfg.wallCenterX || 0;

  for (let i = 0; i < n; i++) {
    const frac = n === 1 ? 0 : (i / (n - 1)) * 2 - 1;
    const x = wallCx + frac * (state.cfg.wallHalfW - 0.18);
    const foot = project3D(x, 0, WALL_Z, viewW, viewH);
    const body = project3D(x, 0.74 + jump + crouch, WALL_Z, viewW, viewH);
    const s = foot.scale * 0.02;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath(); ctx.ellipse(foot.sx, foot.sy, 14 * s, 5 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.translate(body.sx, body.sy); ctx.scale(s, s);
    // Legs
    ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-6, 18); ctx.lineTo(-7, 32); ctx.moveTo(6, 18); ctx.lineTo(7, 32); ctx.stroke();
    // Jersey & head
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath(); ctx.ellipse(0, 2, 15, 20, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -18, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-4, -19, 3.2, 0, Math.PI * 2); ctx.arc(4, -19, 3.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(-4, -19, 1.5, 0, Math.PI * 2); ctx.arc(4, -19, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function drawStriker(ctx, state, viewW, viewH) {
  const isAi = state.turnRole === 'keep';
  const hero = isAi
    ? { color: state.cfg.bossColor || '#dc2626', accent: '#fde047', id: 'ai' }
    : (state.mode === '2p' && state.shooterPlayer === 1 ? state.p2Hero : state.hero);
  const kickX = state.kickX || 0;
  const runBack = state.phase === 'aiRunup' ? Math.max(0, state.aiRunupT) * 1.1 : (state.phase === 'aim' ? 0.55 : 0.12);
  const hipOffset = state.phase === 'aiRunup' && state.aiPlannedShot
    ? state.aiPlannedShot.feintDir * 0.28
    : -0.34;
  const sxPos = kickX + hipOffset;
  const szPos = -runBack;
  const foot = project3D(sxPos, 0, szPos, viewW, viewH);
  const s = foot.scale * 0.017;
  const kickSwing = state.strikerKickT > 0 ? Math.sin((state.strikerKickT / 0.38) * Math.PI) * 18 : 0;

  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.26)';
  ctx.beginPath(); ctx.ellipse(foot.sx, foot.sy, 20 * s, 7 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.translate(foot.sx, foot.sy - 36 * s);
  ctx.scale(s, s);

  // Legs (kicking right leg swings forward on shot!)
  ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-7, 14); ctx.lineTo(-9, 34);
  ctx.moveTo(7, 14); ctx.lineTo(10 + kickSwing * 0.6, 34 - kickSwing);
  ctx.stroke();

  // Body & jersey number
  ctx.fillStyle = hero?.color || '#2563eb';
  ctx.beginPath(); ctx.ellipse(0, 0, 17, 20, 0, 0, Math.PI * 2); ctx.fill();
  if (hero?.id === 'stitch' || hero?.id === 'angel') {
    ctx.beginPath(); ctx.ellipse(-14, -26, 5, 13, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(14, -26, 5, 13, 0.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.beginPath(); ctx.arc(0, -22, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '900 11px system-ui,sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(hero?.num || '9', 0, 2);

  // Super armed aura!
  if (!isAi && state.superArmed) {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, -4, 34 + Math.sin(state.time * 12) * 3, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

function drawAimArc(ctx, state, viewW, viewH) {
  if (state.phase !== 'aim' || state.turnRole !== 'shoot') return;
  const activeHero = state.mode === '2p' && state.shooterPlayer === 1 ? state.p2Hero : state.hero;

  // Hide trajectory arc in 2P Duel so the human goalkeeper can't peek!
  if (!state.hideAimArc) {
    const superKind = state.superArmed ? activeHero?.superKind : null;
    const steps = activeHero?.id === 'lilo' ? 24 : 20;
    const pts = predictArc(state.aimX, state.power, state.curveAmt, state.curveSign, state.cfg.windX, steps, {
      kickX: state.kickX || 0,
      speedMult: activeHero?.speedMult || 1,
      spinMult: activeHero?.spinMult || 1,
      superKind,
    });
    const good = state.power >= 0.14 && state.power <= 0.96;
    ctx.save();
    for (let i = 1; i < pts.length; i++) {
      const p = project3D(pts[i].x, pts[i].y, pts[i].z, viewW, viewH);
      ctx.globalAlpha = 1 - (i / pts.length) * 0.62;
      ctx.fillStyle = state.superArmed ? '#38bdf8' : state.curveAmt > 0.12 ? '#facc15' : (good ? '#4ade80' : '#f87171');
      ctx.beginPath(); ctx.arc(p.sx, p.sy, Math.max(2.5, 6 * (1 - i / (pts.length + 4))), 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // Power bar + Super-Shot charge meter at bottom safe margin
  const bw = 186;
  const bx = (viewW - bw) * 0.5;
  const by = viewH - (viewH < 500 ? 22 : 34);
  const good = state.power >= 0.14 && state.power <= 0.96;
  ctx.save();
  ctx.fillStyle = 'rgba(15,23,42,0.82)';
  ctx.beginPath(); ctx.roundRect(bx, by, bw, 12, 6); ctx.fill();
  ctx.fillStyle = state.superArmed ? '#38bdf8' : (good ? '#4ade80' : '#ef4444');
  ctx.beginPath(); ctx.roundRect(bx, by, bw * state.power, 12, 6); ctx.fill();

  if (state.superArmed) {
    ctx.fillStyle = '#38bdf8';
    ctx.font = '900 12px system-ui,sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(t('superArmedLabel'), viewW * 0.5, by - 11);
  } else if (state.curveAmt > 0.08 && !state.hideAimArc) {
    ctx.fillStyle = '#facc15';
    ctx.font = '800 12px system-ui,sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(t('curveOn', { dir: state.curveSign >= 0 ? '→' : '←' }), viewW * 0.5, by - 11);
  }
  ctx.restore();
}

function drawBall(ctx, state, viewW, viewH) {
  const b = state.ball;
  const superCol = b.superKind === 'plasma_curve' ? '#38bdf8'
    : b.superKind === 'meteor_cannon' ? '#f97316'
    : b.superKind === 'rainbow_dip' ? '#f472b6'
    : b.superKind === 'knuckle_mirage' ? '#c084fc' : null;

  // Trail
  for (let i = 0; i < b.trail.length; i++) {
    const tp = project3D(b.trail[i].x, b.trail[i].y, b.trail[i].z, viewW, viewH);
    ctx.save();
    ctx.globalAlpha = (i / b.trail.length) * (superCol ? 0.68 : 0.45);
    ctx.fillStyle = superCol || (Math.abs(b.omega) > 0.1 ? '#facc15' : '#fff');
    ctx.beginPath(); ctx.arc(tp.sx, tp.sy, Math.max(2, BALL_R * tp.scale * (i / b.trail.length) * (superCol ? 0.9 : 0.7)), 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // Ground shadow directly beneath ball
  const sh = project3D(b.x, 0, b.z, viewW, viewH);
  const shR = Math.max(4, BALL_R * sh.scale * Math.max(0.4, 1 - b.y * 0.22));
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(sh.sx, sh.sy, shR, shR * 0.35, 0, 0, Math.PI * 2); ctx.fill();

  const bp = project3D(b.x, b.y, b.z, viewW, viewH);
  const r = Math.max(7, BALL_R * bp.scale);
  ctx.save();
  ctx.translate(bp.sx, bp.sy);
  if (superCol) {
    ctx.shadowColor = superCol;
    ctx.shadowBlur = 14;
  }
  ctx.rotate(b.rot);
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = superCol || '#1e293b';
  ctx.beginPath(); ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const foreshorten = 0.75 + 0.25 * Math.cos(b.rot + a);
    ctx.beginPath(); ctx.ellipse(Math.cos(a) * r * 0.58, Math.sin(a) * r * 0.58, r * 0.22 * foreshorten, r * 0.19, a, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

export function getSceneDepthOrder(ballZ) {
  if (ballZ > GOAL_Z) return ['netBack', 'ball', 'goalFront', 'keeper', 'wall', 'striker'];
  if (ballZ > KEEPER_Z) return ['netBack', 'goalFront', 'ball', 'keeper', 'wall', 'striker'];
  if (ballZ > WALL_Z) return ['netBack', 'goalFront', 'keeper', 'ball', 'wall', 'striker'];
  return ['netBack', 'goalFront', 'keeper', 'wall', 'ball', 'striker'];
}

export function renderStadium(ctx, state, viewW, viewH) {
  const sx = state.shakeT > 0 ? (Math.random() - 0.5) * 14 * (state.shakeT / 0.26) : 0;
  const sy = state.shakeT > 0 ? (Math.random() - 0.5) * 14 * (state.shakeT / 0.26) : 0;
  ctx.save();
  ctx.translate(sx, sy);

  drawSkyAndPitch(ctx, state, viewW, viewH);

  // True 3D back-to-front Z-depth sorting so balls in the net render BEHIND the crossbar & keeper!
  const order = getSceneDepthOrder(state.ball.z);
  for (const layer of order) {
    if (layer === 'netBack') drawGoalNetBack(ctx, state, viewW, viewH);
    else if (layer === 'goalFront') drawGoalFrontFrame(ctx, state, viewW, viewH);
    else if (layer === 'keeper') drawKeeper(ctx, state, viewW, viewH);
    else if (layer === 'wall') drawWall(ctx, state, viewW, viewH);
    else if (layer === 'ball') {
      drawAimArc(ctx, state, viewW, viewH);
      drawBall(ctx, state, viewW, viewH);
    } else if (layer === 'striker') drawStriker(ctx, state, viewW, viewH);
  }

  // 3D particles
  for (const p of state.particles) {
    const pt = project3D(p.x, Math.max(0.05, p.y), p.z, viewW, viewH);
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(pt.sx, pt.sy, Math.max(2, 0.14 * pt.scale), 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // Callouts
  state.callouts.forEach((c, idx) => {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, (c.life / c.maxLife) * 1.5));
    ctx.font = `900 ${Math.min(42, viewW * 0.075)}px system-ui,sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.strokeStyle = 'rgba(15,23,42,0.88)'; ctx.lineWidth = 8;
    const txt = t(c.key, c.vars);
    const y = viewH * 0.26 + idx * 42;
    ctx.strokeText(txt, viewW * 0.5, y);
    ctx.fillStyle = c.color;
    ctx.fillText(txt, viewW * 0.5, y);
    ctx.restore();
  });

  ctx.restore();
}

export function drawTrophyCeremony(canvas, heroColor = '#2563eb', timeMs = 1000) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#090d24');
  bg.addColorStop(0.55, '#1e1b4b');
  bg.addColorStop(1, '#15803d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Hash-scattered confetti
  for (let i = 0; i < 36; i++) {
    const rx = Math.abs(Math.sin(i * 127.1 + 311.7) * 43758.5453) % 1;
    const ry = Math.abs(Math.sin(i * 269.5 + 183.3) * 43758.5453) % 1;
    const cx = (rx * w + Math.sin(timeMs * 0.003 + i) * 14 + w) % w;
    const cy = (ry * h + timeMs * (0.03 + (i % 4) * 0.012)) % h;
    ctx.fillStyle = ['#fde047', '#38bdf8', '#4ade80', '#f472b6', '#fb923c'][i % 5];
    ctx.fillRect(cx, cy, 6, 4);
  }

  // Glowing Golden Trophy Cup
  const ty = h * 0.42 + Math.sin(timeMs * 0.004) * 5;
  const glow = ctx.createRadialGradient(w * 0.5, ty, 6, w * 0.5, ty, 68);
  glow.addColorStop(0, 'rgba(253, 224, 71, 0.85)');
  glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(w * 0.5, ty, 68, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.moveTo(w * 0.5 - 24, ty - 24);
  ctx.lineTo(w * 0.5 + 24, ty - 24);
  ctx.quadraticCurveTo(w * 0.5 + 20, ty + 10, w * 0.5, ty + 14);
  ctx.quadraticCurveTo(w * 0.5 - 20, ty + 10, w * 0.5 - 24, ty - 24);
  ctx.fill();
  ctx.fillRect(w * 0.5 - 6, ty + 12, 12, 14);
  ctx.fillStyle = '#b45309';
  ctx.fillRect(w * 0.5 - 18, ty + 26, 36, 8);

  // Celebrating Ohana striker hopping beside trophy
  const hop = Math.abs(Math.sin(timeMs * 0.006)) * 12;
  ctx.fillStyle = heroColor;
  ctx.beginPath(); ctx.arc(w * 0.3, h * 0.76 - hop, 14, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(w * 0.3, h * 0.76 - 20 - hop, 10, 0, Math.PI * 2); ctx.fill();
}
