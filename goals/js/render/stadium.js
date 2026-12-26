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
  { sky: ['#38bdf8', '#bae6fd', '#fef3c7'], grassA: '#16a34a', grassB: '#22c55e', sand: '#fde68a', crowd: ['#ef4444', '#facc15', '#38bdf8', '#ec4899', '#fff'] },
  { sky: ['#fb923c', '#fdba74', '#9d174d'], grassA: '#15803d', grassB: '#16a34a', sand: '#f59e0b', crowd: ['#fde047', '#fb7185', '#c084fc', '#fff'] },
  { sky: ['#090d24', '#172554', '#1e3a8a'], grassA: '#14532d', grassB: '#166534', sand: '#334155', crowd: ['#38bdf8', '#facc15', '#f472b6', '#4ade80'] },
];

function drawSkyAndPitch(ctx, state, viewW, viewH) {
  const th = THEMES[state.cfg.theme || 0];
  const horizonY = viewH * 0.36;

  const grad = ctx.createLinearGradient(0, 0, 0, horizonY + 40);
  grad.addColorStop(0, th.sky[0]);
  grad.addColorStop(0.6, th.sky[1]);
  grad.addColorStop(1, th.sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, viewW, viewH);

  // Stars & glowing floodlights on Night stadiums
  if (state.cfg.theme === 2) {
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 36; i++) {
      const sx = (i * 197) % viewW;
      const sy = (i * 89) % (horizonY * 0.72);
      ctx.globalAlpha = 0.35 + Math.abs(Math.sin(state.time * 2 + i)) * 0.65;
      ctx.beginPath(); ctx.arc(sx, sy, (i % 3 === 0) ? 2 : 1.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const side of [0.1, 0.9]) {
      const lx = viewW * side;
      const g = ctx.createRadialGradient(lx, viewH * 0.12, 8, lx, viewH * 0.25, viewW * 0.34);
      g.addColorStop(0, 'rgba(255, 255, 230, 0.55)');
      g.addColorStop(1, 'rgba(255, 255, 230, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, viewW, viewH);
    }
  } else {
    ctx.fillStyle = '#fde047';
    ctx.beginPath(); ctx.arc(viewW * 0.84, viewH * 0.14, 32, 0, Math.PI * 2); ctx.fill();
  }

  // Spectator stand strip behind goal
  ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
  ctx.fillRect(0, horizonY - 34, viewW, 38);
  for (let i = 0; i < 42; i++) {
    const cx = (viewW / 42) * (i + 0.5);
    const bob = Math.sin(state.time * 5 + i * 0.7) * (state.phase === 'settle' && state.lastShotOutcome === 'goal' ? 6 : 2);
    ctx.fillStyle = th.crowd[i % th.crowd.length];
    ctx.beginPath(); ctx.arc(cx, horizonY - 14 + bob, 3.6, 0, Math.PI * 2); ctx.fill();
  }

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

  // Penalty box lines & spot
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

  const spot = project3D(0, 0, 0, viewW, viewH);
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.ellipse(spot.sx, spot.sy, 10, 4, 0, 0, Math.PI * 2); ctx.fill();

  // Animated wind flag when windX != 0
  if (Math.abs(state.cfg.windX) > 0.1) {
    const fp = project3D(GOAL_HALF_W + 1.4, 0, GOAL_Z, viewW, viewH);
    const ft = project3D(GOAL_HALF_W + 1.4, 3.0, GOAL_Z, viewW, viewH);
    ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(fp.sx, fp.sy); ctx.lineTo(ft.sx, ft.sy); ctx.stroke();
    const dir = Math.sign(state.cfg.windX);
    const flutter = Math.sin(state.time * 12) * 5;
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(ft.sx, ft.sy);
    ctx.lineTo(ft.sx + dir * 32, ft.sy + 8 + flutter);
    ctx.lineTo(ft.sx, ft.sy + 18);
    ctx.closePath();
    ctx.fill();
  }
}

function drawGoal(ctx, state, viewW, viewH) {
  const fl = project3D(-GOAL_HALF_W, 0, GOAL_Z, viewW, viewH);
  const fr = project3D(GOAL_HALF_W, 0, GOAL_Z, viewW, viewH);
  const tl = project3D(-GOAL_HALF_W, GOAL_H, GOAL_Z, viewW, viewH);
  const tr = project3D(GOAL_HALF_W, GOAL_H, GOAL_Z, viewW, viewH);
  const bfl = project3D(-GOAL_HALF_W, 0, NET_BACK_Z, viewW, viewH);
  const bfr = project3D(GOAL_HALF_W, 0, NET_BACK_Z, viewW, viewH);
  const btl = project3D(-GOAL_HALF_W, GOAL_H, NET_BACK_Z, viewW, viewH);
  const btr = project3D(GOAL_HALF_W, GOAL_H, NET_BACK_Z, viewW, viewH);

  // Rippling back net mesh
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i <= 12; i++) {
    const u = i / 12;
    const x = -GOAL_HALF_W + u * GOAL_HALF_W * 2;
    const pTop = project3D(x, GOAL_H, NET_BACK_Z, viewW, viewH);
    const pBot = project3D(x, 0, NET_BACK_Z, viewW, viewH);
    const rip = state.netRipple * Math.sin(u * 10 - state.time * 24) * 14;
    ctx.beginPath(); ctx.moveTo(pTop.sx, pTop.sy); ctx.quadraticCurveTo(pBot.sx + rip, (pTop.sy + pBot.sy) * 0.5, pBot.sx, pBot.sy); ctx.stroke();
  }
  for (let j = 0; j <= 6; j++) {
    const y = (j / 6) * GOAL_H;
    const pL = project3D(-GOAL_HALF_W, y, NET_BACK_Z, viewW, viewH);
    const pR = project3D(GOAL_HALF_W, y, NET_BACK_Z, viewW, viewH);
    const rip = state.netRipple * Math.sin(j * 2 - state.time * 22) * 8;
    ctx.beginPath(); ctx.moveTo(pL.sx, pL.sy); ctx.quadraticCurveTo((pL.sx + pR.sx) * 0.5, pL.sy + rip, pR.sx, pR.sy); ctx.stroke();
  }

  // Side depth supports
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(tl.sx, tl.sy); ctx.lineTo(btl.sx, btl.sy); ctx.lineTo(bfl.sx, bfl.sy); ctx.lineTo(fl.sx, fl.sy);
  ctx.moveTo(tr.sx, tr.sy); ctx.lineTo(btr.sx, btr.sy); ctx.lineTo(bfr.sx, bfr.sy); ctx.lineTo(fr.sx, fr.sy);
  ctx.stroke();

  // Front crisp white goal frame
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
}

function drawKeeper(ctx, state, viewW, viewH) {
  const base = project3D(state.keeperX, 0, KEEPER_Z, viewW, viewH);
  const mid = project3D(state.keeperX, state.keeperY, KEEPER_Z, viewW, viewH);
  const s = base.scale * 0.022;
  const lean = state.keeperDiving ? Math.sign(state.keeperDiveTarget - state.keeperX || state.keeperDiveTarget) * 0.55 : 0;

  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(base.sx, base.sy, 24 * s * 1.4, 8 * s, 0, 0, Math.PI * 2); ctx.fill();

  ctx.translate(mid.sx, mid.sy);
  ctx.rotate(lean);
  ctx.scale(s, s);
  // 4-eared Stitch-inspired keeper!
  ctx.fillStyle = '#1e3a8a';
  for (const [ex, ey, rot] of [[-16, -32, -0.45], [16, -32, 0.45], [-22, -14, -1.0], [22, -14, 1.0]]) {
    ctx.save(); ctx.translate(ex, ey); ctx.rotate(rot);
    ctx.beginPath(); ctx.ellipse(0, 0, 7, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  const spread = state.keeperDiving ? 42 : 26;
  ctx.strokeStyle = '#1e3a8a'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-16, 4); ctx.lineTo(-spread, -10); ctx.moveTo(16, 4); ctx.lineTo(spread, -10); ctx.stroke();
  ctx.fillStyle = '#facc15'; // keeper gloves
  ctx.beginPath(); ctx.arc(-spread, -10, 7, 0, Math.PI * 2); ctx.arc(spread, -10, 7, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = '#2563eb';
  ctx.beginPath(); ctx.ellipse(0, 6, 22, 26, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#bae6fd';
  ctx.beginPath(); ctx.ellipse(0, 12, 12, 14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2563eb';
  ctx.beginPath(); ctx.ellipse(0, -16, 17, 15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath(); ctx.ellipse(-7, -18, 4.5, 5.5, 0, 0, Math.PI * 2); ctx.ellipse(7, -18, 4.5, 5.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawWall(ctx, state, viewW, viewH) {
  const n = state.cfg.wallCount;
  if (!n) return;
  const colors = ['#ef4444', '#f59e0b', '#a855f7', '#10b981', '#ec4899'];
  const jump = state.wallJumpT > 0 ? Math.sin((state.wallJumpT / 0.25) * Math.PI) * 0.35 : 0;
  for (let i = 0; i < n; i++) {
    const frac = n === 1 ? 0 : (i / (n - 1)) * 2 - 1;
    const x = frac * (state.cfg.wallHalfW - 0.18);
    const foot = project3D(x, 0, WALL_Z, viewW, viewH);
    const body = project3D(x, 0.72 + jump, WALL_Z, viewW, viewH);
    const s = foot.scale * 0.02;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath(); ctx.ellipse(foot.sx, foot.sy, 14 * s, 5 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.translate(body.sx, body.sy); ctx.scale(s, s);
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath(); ctx.ellipse(0, 0, 15, 22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-5, -6, 3.8, 0, Math.PI * 2); ctx.arc(5, -6, 3.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(-5, -6, 1.8, 0, Math.PI * 2); ctx.arc(5, -6, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function drawAimArc(ctx, state, viewW, viewH) {
  if (state.phase !== 'aim') return;
  const pts = predictArc(state.aimX, state.power, state.curveAmt, state.curveSign, state.cfg.windX, 16);
  const good = state.power >= 0.14 && state.power <= 0.96;
  ctx.save();
  for (let i = 1; i < pts.length; i++) {
    const p = project3D(pts[i].x, pts[i].y, pts[i].z, viewW, viewH);
    ctx.globalAlpha = 1 - (i / pts.length) * 0.65;
    ctx.fillStyle = state.curveAmt > 0.12 ? '#facc15' : (good ? '#4ade80' : '#f87171');
    ctx.beginPath(); ctx.arc(p.sx, p.sy, Math.max(2.5, 6 * (1 - i / 20)), 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  // Power bar bottom center
  const bw = 180;
  const bx = (viewW - bw) * 0.5;
  const by = viewH - 34;
  ctx.save();
  ctx.fillStyle = 'rgba(15,23,42,0.78)';
  ctx.beginPath(); ctx.roundRect(bx, by, bw, 12, 6); ctx.fill();
  ctx.fillStyle = good ? '#4ade80' : '#ef4444';
  ctx.beginPath(); ctx.roundRect(bx, by, bw * state.power, 12, 6); ctx.fill();
  if (state.curveAmt > 0.08) {
    ctx.fillStyle = '#facc15';
    ctx.font = '800 12px system-ui,sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(t('curveOn', { dir: state.curveSign >= 0 ? '→' : '←' }), viewW * 0.5, by - 12);
  }
  ctx.restore();
}

function drawBall(ctx, state, viewW, viewH) {
  const b = state.ball;
  // Trail
  for (let i = 0; i < b.trail.length; i++) {
    const tp = project3D(b.trail[i].x, b.trail[i].y, b.trail[i].z, viewW, viewH);
    ctx.save();
    ctx.globalAlpha = (i / b.trail.length) * 0.45;
    ctx.fillStyle = Math.abs(b.omega) > 0.1 ? '#facc15' : '#fff';
    ctx.beginPath(); ctx.arc(tp.sx, tp.sy, Math.max(2, BALL_R * tp.scale * (i / b.trail.length) * 0.7), 0, Math.PI * 2); ctx.fill();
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
  ctx.rotate(b.rot);
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1e293b';
  ctx.beginPath(); ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.58, Math.sin(a) * r * 0.58, r * 0.22, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

export function renderStadium(ctx, state, viewW, viewH) {
  const sx = state.shakeT > 0 ? (Math.random() - 0.5) * 14 * (state.shakeT / 0.26) : 0;
  const sy = state.shakeT > 0 ? (Math.random() - 0.5) * 14 * (state.shakeT / 0.26) : 0;
  ctx.save();
  ctx.translate(sx, sy);

  drawSkyAndPitch(ctx, state, viewW, viewH);
  drawGoal(ctx, state, viewW, viewH);
  drawKeeper(ctx, state, viewW, viewH);
  drawWall(ctx, state, viewW, viewH);
  drawAimArc(ctx, state, viewW, viewH);
  drawBall(ctx, state, viewW, viewH);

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
    ctx.font = `900 ${Math.min(44, viewW * 0.08)}px system-ui,sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.strokeStyle = 'rgba(15,23,42,0.88)'; ctx.lineWidth = 8;
    const txt = t(c.key, c.vars);
    const y = viewH * 0.28 + idx * 44;
    ctx.strokeText(txt, viewW * 0.5, y);
    ctx.fillStyle = c.color;
    ctx.fillText(txt, viewW * 0.5, y);
    ctx.restore();
  });

  ctx.restore();
}
