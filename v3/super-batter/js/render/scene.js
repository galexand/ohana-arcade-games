import { drawConfettiOverlay, halton, hash01 } from '../../../shared/engine.js';
import {
  WORLD_W,
  WORLD_H,
  GROUND_Y,
  PLAYER_X,
  SWEET_SPOT_X,
  MACHINE_X,
  BARREL_Y,
  SWING_DURATION,
  PERFECT_R,
  GOOD_R,
  POWER_RADIUS_MULT,
  PITCH_TYPES,
} from '../engine/world.js';

const PITCH_COLORS = {
  [PITCH_TYPES.FAST]: { main: '#38bdf8', rim: '#e0f2fe', glow: 'rgba(56,189,248,0.55)' },
  [PITCH_TYPES.CURVE]: { main: '#a855f7', rim: '#f3e8ff', glow: 'rgba(168,85,247,0.58)' },
  [PITCH_TYPES.CHANGEUP]: { main: '#10b981', rim: '#d1fae5', glow: 'rgba(16,185,129,0.55)' },
  [PITCH_TYPES.SPLITTER]: { main: '#22d3ee', rim: '#ecfeff', glow: 'rgba(34,211,238,0.72)' },
  [PITCH_TYPES.FIRE]: { main: '#f97316', rim: '#fef08a', glow: 'rgba(249,115,22,0.75)' },
  [PITCH_TYPES.GOLD]: { main: '#facc15', rim: '#fef9c3', glow: 'rgba(250,204,21,0.82)' },
};

const THEME_PALETTES = {
  beach: {
    sky: ['#0369a1', '#0ea5e9', '#fef08a'],
    ground: ['#fde68a', '#f59e0b'],
    grass: '#16a34a',
    wall: '#0e7490',
    wallTrim: '#fef08a',
  },
  hills: {
    sky: ['#075985', '#38bdf8', '#dcfce7'],
    ground: ['#4ade80', '#15803d'],
    grass: '#166534',
    wall: '#1e3a8a',
    wallTrim: '#fde047',
  },
  alien: {
    sky: ['#0f172a', '#4c1d95', '#a855f7'],
    ground: ['#4c1d95', '#2e1065'],
    grass: '#7e22ce',
    wall: '#312e81',
    wallTrim: '#22d3ee',
  },
  sunset: {
    sky: ['#7c2d12', '#f97316', '#fde047'],
    ground: ['#7f1d1d', '#450a0a'],
    grass: '#9a3412',
    wall: '#451a03',
    wallTrim: '#facc15',
  },
};

const ALIEN_STARS = Array.from({ length: 54 }, (_, i) => ({
  u: halton(i + 1, 2),
  v: halton(i + 1, 3),
  r: 1.1 + hash01(i * 19 + 3) * 1.6,
  p: hash01(i * 29 + 7) * Math.PI * 2,
}));

export function computeViewport(viewW, viewH) {
  const scaleX = viewW / WORLD_W;
  const scaleY = viewH / WORLD_H;
  const scale = Math.min(scaleX, scaleY * 1.15);
  const offsetX = (viewW - WORLD_W * scale) / 2;
  const targetGroundScreen = viewH * 0.78;
  const offsetY = Math.min(viewH - WORLD_H * scale, targetGroundScreen - GROUND_Y * scale);
  return { scale, offsetX, offsetY };
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawWindPennant(ctx, world, t) {
  const wind = world.windMps || 0;
  const poleX = 505;
  const poleTop = GROUND_Y - 156;
  ctx.save();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(poleX, GROUND_Y - 128);
  ctx.lineTo(poleX, poleTop);
  ctx.stroke();

  const dir = wind >= 0 ? 1 : -1;
  const len = 18 + Math.min(26, Math.abs(wind) * 4.2);
  const flutter = Math.sin(t * (5 + Math.abs(wind) * 1.4)) * 3.5;
  ctx.fillStyle = Math.abs(wind) < 0.2 ? '#38bdf8' : (wind > 0 ? '#4ade80' : '#fb7185');
  ctx.beginPath();
  ctx.moveTo(poleX, poleTop + 2);
  ctx.quadraticCurveTo(poleX + dir * len * 0.5, poleTop + 6 + flutter, poleX + dir * len, poleTop + 8 - flutter);
  ctx.lineTo(poleX, poleTop + 15);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawOutfieldTargets(ctx, world, t) {
  if (!world.targets) return;
  for (const tgt of world.targets) {
    if (tgt.cooldown > 0) continue;
    const pulse = 1 + Math.sin(t * 4.5 + tgt.phase) * 0.06;
    const r = tgt.r * pulse;

    ctx.save();
    // Outer soft halo disc
    ctx.fillStyle = tgt.color;
    ctx.globalAlpha = 0.16;
    ctx.beginPath();
    ctx.arc(tgt.x, tgt.y, r * 1.4, 0, Math.PI * 2);
    ctx.fill();

    // Bullseye concentric rings
    ctx.globalAlpha = 0.92;
    ctx.strokeStyle = tgt.color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(tgt.x, tgt.y, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(tgt.x, tgt.y, r * 0.66, t * 1.6, t * 1.6 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.beginPath();
    ctx.arc(tgt.x, tgt.y, r * 0.44, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = tgt.color;
    ctx.font = '900 11px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`+${tgt.pts}`, tgt.x, tgt.y + 0.5);
    ctx.restore();
  }
}

function drawSkyAndGround(ctx, viewW, viewH, vp, themeName, t, world) {
  const pal = THEME_PALETTES[themeName] || THEME_PALETTES.beach;
  const groundScreenY = vp.offsetY + GROUND_Y * vp.scale;

  const skyGrad = ctx.createLinearGradient(0, 0, 0, Math.max(100, groundScreenY));
  skyGrad.addColorStop(0, pal.sky[0]);
  skyGrad.addColorStop(0.62, pal.sky[1]);
  skyGrad.addColorStop(1, pal.sky[2]);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, viewW, Math.max(0, groundScreenY + 4));

  if (themeName === 'alien') {
    ctx.fillStyle = '#ffffff';
    const skyH = Math.max(60, groundScreenY * 0.78);
    for (let i = 0; i < ALIEN_STARS.length; i++) {
      const s = ALIEN_STARS[i];
      ctx.globalAlpha = 0.3 + 0.65 * Math.abs(Math.sin(t * 1.6 + s.p));
      ctx.beginPath();
      ctx.arc(s.u * viewW, s.v * skyH, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    const px = viewW * 0.72;
    const py = Math.max(78, groundScreenY * 0.25);
    ctx.fillStyle = '#d8b4fe';
    ctx.beginPath();
    ctx.arc(px, py, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(224,242,254,0.65)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(px, py, 48, 11, -0.25, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    const sunX = themeName === 'sunset' ? viewW * 0.52 : viewW * 0.16;
    const sunY = themeName === 'sunset' ? groundScreenY - 36 : Math.max(84, groundScreenY * 0.24);
    const sunR = themeName === 'sunset' ? 68 : 42;
    const g = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, sunR * 2.2);
    g.addColorStop(0, 'rgba(254,249,195,0.95)');
    g.addColorStop(0.45, 'rgba(253,224,71,0.35)');
    g.addColorStop(1, 'rgba(253,224,71,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  if (themeName !== 'alien') {
    ctx.fillStyle = 'rgba(255,255,255,0.52)';
    for (let i = 0; i < 4; i++) {
      const span = viewW + 220;
      const cx = ((halton(i + 2, 2) * span + t * (16 + i * 3 + (world.windMps || 0) * 2.5)) % span + span) % span - 110;
      const cy = Math.max(66, groundScreenY * (0.2 + halton(i + 2, 3) * 0.22));
      ctx.beginPath();
      ctx.ellipse(cx, cy, 46, 14, 0, 0, Math.PI * 2);
      ctx.moveTo(cx - 22 + 28, cy + 4);
      ctx.ellipse(cx - 22, cy + 4, 28, 11, 0, 0, Math.PI * 2);
      ctx.moveTo(cx + 26 + 30, cy + 4);
      ctx.ellipse(cx + 26, cy + 4, 30, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const gGrad = ctx.createLinearGradient(0, groundScreenY, 0, viewH);
  gGrad.addColorStop(0, pal.ground[0]);
  gGrad.addColorStop(1, pal.ground[1]);
  ctx.fillStyle = gGrad;
  ctx.fillRect(0, groundScreenY, viewW, Math.max(0, viewH - groundScreenY));

  ctx.save();
  ctx.translate(vp.offsetX, vp.offsetY);
  ctx.scale(vp.scale, vp.scale);

  ctx.fillStyle = themeName === 'alien' ? 'rgba(88,28,135,0.65)' : themeName === 'sunset' ? 'rgba(124,45,18,0.55)' : 'rgba(21,128,61,0.38)';
  ctx.beginPath();
  ctx.moveTo(-400, GROUND_Y);
  ctx.quadraticCurveTo(180, GROUND_Y - 88, 520, GROUND_Y - 18);
  ctx.quadraticCurveTo(860, GROUND_Y - 96, 1400, GROUND_Y);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = pal.wall;
  ctx.fillRect(-350, GROUND_Y - 46, WORLD_W + 700, 46);
  ctx.fillStyle = pal.wallTrim;
  ctx.fillRect(-350, GROUND_Y - 50, WORLD_W + 700, 6);

  const markers = [[390, '100m'], [600, '125m'], [810, '150m']];
  ctx.font = '900 13px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const [mx, label] of markers) {
    ctx.fillStyle = 'rgba(15,23,42,0.72)';
    drawRoundedRect(ctx, mx - 24, GROUND_Y - 36, 48, 22, 6);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.fillText(label, mx, GROUND_Y - 25);
  }

  const cheerJump = world.crowdCheer > 0 ? Math.abs(Math.sin(t * 14)) * 12 : Math.sin(t * 2.2) * 1.5;
  const fans = [
    { x: 245, color: '#2563eb', ears: true },
    { x: 295, color: '#ef4444', flower: true },
    { x: 340, color: '#ec4899', antennae: true },
    { x: 675, color: '#f59e0b' },
    { x: 718, color: '#22c55e' },
    { x: 758, color: '#38bdf8' },
  ];
  fans.forEach((f, idx) => {
    const jy = idx % 2 === 0 ? cheerJump : cheerJump * 0.72;
    const fy = GROUND_Y - 54 - jy;
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.arc(f.x, fy, 11, 0, Math.PI * 2);
    ctx.fill();
    if (f.ears) {
      ctx.beginPath();
      ctx.ellipse(f.x - 10, fy - 12, 4.5, 9, -0.5, 0, Math.PI * 2);
      ctx.ellipse(f.x + 10, fy - 12, 4.5, 9, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (f.antennae) {
      ctx.strokeStyle = f.color;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(f.x - 6, fy - 8);
      ctx.quadraticCurveTo(f.x - 16, fy - 20, f.x - 12, fy - 6);
      ctx.moveTo(f.x + 6, fy - 8);
      ctx.quadraticCurveTo(f.x + 16, fy - 20, f.x + 12, fy - 6);
      ctx.stroke();
    }
    if (f.flower) {
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(f.x + 7, fy - 8, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // Stadium Wind Pennant atop Scoreboard
  drawWindPennant(ctx, world, t);

  // Mini outfield scoreboard
  ctx.fillStyle = world.boardSparkT > 0 ? '#1e3a8a' : '#0f172a';
  ctx.strokeStyle = world.boardSparkT > 0 ? '#ffffff' : pal.wallTrim;
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, 438, GROUND_Y - 128, 134, 62, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#94a3b8';
  ctx.font = '800 10px system-ui, -apple-system, sans-serif';
  const boardHeader = world.mode === 'blitz'
    ? `BLITZ ${Math.ceil(world.blitzTimer)}s`
    : (world.mode === 'derby' ? 'DERBY SCORE' : `LEVEL ${world.level}`);
  ctx.fillText(boardHeader, 505, GROUND_Y - 114);
  ctx.fillStyle = '#fde047';
  ctx.font = '900 22px system-ui, -apple-system, sans-serif';
  ctx.fillText(
    world.mode === 'campaign' ? `${world.hits}/${world.cfg.target}` : String(world.score),
    505,
    GROUND_Y - 92,
  );
  ctx.fillStyle = '#38bdf8';
  ctx.font = '800 10px system-ui, -apple-system, sans-serif';
  ctx.fillText(`HR ${world.homeRuns}  •  ${world.longestDist}m`, 505, GROUND_Y - 75);

  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(-350, GROUND_Y, WORLD_W + 700, 4);
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(PLAYER_X + 68, GROUND_Y + 8);
  ctx.lineTo(PLAYER_X + 124, GROUND_Y + 8);
  ctx.lineTo(PLAYER_X + 112, GROUND_Y + 18);
  ctx.lineTo(PLAYER_X + 80, GROUND_Y + 18);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawStrikeZone(ctx, world, t) {
  const sweetMult = world.batterDef?.sweetMult || 1.0;
  const mult = (world.powerActive ? POWER_RADIUS_MULT : 1.0) * sweetMult;
  const goodR = GOOD_R * mult;
  const perfR = PERFECT_R * mult;

  ctx.save();
  ctx.fillStyle = world.powerActive ? 'rgba(250,204,21,0.16)' : 'rgba(255,255,255,0.10)';
  drawRoundedRect(ctx, SWEET_SPOT_X - goodR, GROUND_Y - 196, goodR * 2, 196, 16);
  ctx.fill();

  ctx.fillStyle = world.powerActive ? 'rgba(250,204,21,0.28)' : 'rgba(56,189,248,0.18)';
  ctx.fillRect(SWEET_SPOT_X - perfR, GROUND_Y - 196, perfR * 2, 196);

  ctx.strokeStyle = world.powerActive ? `rgba(253,224,71,${0.7 + Math.sin(t * 14) * 0.2})` : 'rgba(255,255,255,0.48)';
  ctx.lineWidth = 3;
  ctx.setLineDash([7, 7]);
  ctx.beginPath();
  ctx.moveTo(SWEET_SPOT_X, GROUND_Y + 4);
  ctx.lineTo(SWEET_SPOT_X, GROUND_Y - 205);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = world.powerActive ? '#fde047' : 'rgba(255,255,255,0.65)';
  ctx.font = '900 11px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('★', SWEET_SPOT_X, GROUND_Y - 208);
  ctx.restore();
}

const SLUGGER_STYLES = {
  exp608: { fur: '#ea580c', dark: '#c2410c', belly: '#fed7aa', outline: '#7c2d12', cap: '#0284c7', earInner: '#fecaca', scale: 1.0 },
  stitch: { fur: '#2563eb', dark: '#1d4ed8', belly: '#93c5fd', outline: '#1e3a8a', cap: '#2dd4bf', earInner: '#f472b6', scale: 0.98 },
  gantu: { fur: '#475569', dark: '#334155', belly: '#cbd5e1', outline: '#0f172a', cap: '#dc2626', earInner: '#64748b', scale: 1.2 },
  angel: { fur: '#ec4899', dark: '#db2777', belly: '#fbcfe8', outline: '#831843', cap: '#facc15', earInner: '#fda4af', scale: 0.98 },
};

function drawSlugger(ctx, world, t) {
  const id = world.batter || 'exp608';
  const st = SLUGGER_STYLES[id] || SLUGGER_STYLES.exp608;
  const x = PLAYER_X;
  const bob = Math.sin(world.playerBob) * 3;
  const slumpRot = world.playerSlump > 0 ? Math.min(0.28, world.playerSlump * 0.65) : 0;
  const y = GROUND_Y - 40 * st.scale - world.playerHop + bob;

  ctx.save();
  // Ground shadow + Power-Charge Ring!
  ctx.fillStyle = 'rgba(15,23,42,0.28)';
  ctx.beginPath();
  ctx.ellipse(x, GROUND_Y + 4, 34 * st.scale, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  if (world.chargingSwing && world.chargeHold > 0.03) {
    const pct = world.chargeHold;
    ctx.strokeStyle = pct >= 0.72 ? '#facc15' : '#22d3ee';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(x, GROUND_Y - 38, 52, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * pct);
    ctx.stroke();
  }

  ctx.translate(x, y);
  ctx.scale(st.scale, st.scale);
  ctx.rotate(slumpRot);

  if (world.powerActive) {
    const aura = ctx.createRadialGradient(0, -10, 10, 0, -10, 74);
    aura.addColorStop(0, 'rgba(253,224,71,0.55)');
    aura.addColorStop(1, 'rgba(253,224,71,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -10, 74 + Math.sin(t * 16) * 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tail / Gantu cape tab
  ctx.save();
  ctx.translate(-32, 18);
  ctx.rotate(Math.sin(t * 6) * 0.25);
  ctx.fillStyle = st.dark;
  ctx.beginPath();
  ctx.ellipse(0, 0, 9, 12, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Feet
  ctx.fillStyle = st.dark;
  ctx.beginPath();
  ctx.ellipse(-14, 36, 12, 10, 0, 0, Math.PI * 2);
  ctx.ellipse(14, 36, 12, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Character-specific ears / antennae / head fins
  if (id === 'angel') {
    ctx.strokeStyle = st.fur;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12, -26);
    ctx.quadraticCurveTo(-44, -56, -34, -10);
    ctx.moveTo(12, -26);
    ctx.quadraticCurveTo(40, -56, 30, -10);
    ctx.stroke();
  } else if (id === 'stitch') {
    [-1, 1].forEach((s) => {
      ctx.fillStyle = st.dark;
      ctx.beginPath();
      ctx.ellipse(s * 33, -36, 12, 27, s * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = st.earInner;
      ctx.beginPath();
      ctx.ellipse(s * 33, -35, 6.5, 18, s * 0.45, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (id !== 'gantu') {
    [-1, 1].forEach((s) => {
      ctx.fillStyle = st.dark;
      ctx.beginPath();
      ctx.ellipse(s * 30, -34, 18, 22, s * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = st.earInner;
      ctx.beginPath();
      ctx.ellipse(s * 30, -33, 10, 13, s * 0.25, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Body
  ctx.fillStyle = st.fur;
  ctx.strokeStyle = st.outline;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(0, 2, 34, 36, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Belly / uniform chest
  ctx.fillStyle = st.belly;
  ctx.beginPath();
  ctx.ellipse(4, 10, 19, 21, 0, 0, Math.PI * 2);
  ctx.fill();

  // Baseball helmet cap visor
  ctx.fillStyle = world.powerActive ? '#facc15' : st.cap;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, -18, 27, Math.PI * 1.02, Math.PI * 1.98);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(10, -24, 30, 8, 4);
  ctx.fill();
  ctx.stroke();

  // Eyes
  ctx.fillStyle = '#1e1b4b';
  ctx.beginPath();
  ctx.ellipse(-8, -6, 4.8, 6, 0, 0, Math.PI * 2);
  ctx.ellipse(14, -6, 4.8, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-6.5, -8, 1.8, 0, Math.PI * 2);
  ctx.arc(15.5, -8, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // Brows
  ctx.strokeStyle = st.outline;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-16, -15);
  ctx.lineTo(-2, -12);
  ctx.moveTo(22, -15);
  ctx.lineTo(8, -12);
  ctx.stroke();

  // Nose + smile
  ctx.fillStyle = st.outline;
  ctx.beginPath();
  ctx.ellipse(4, 4, 6, 4.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = st.outline;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(4, 10, 6.5, 0.2, Math.PI - 0.2);
  ctx.stroke();

  ctx.restore();

  // Bat & swinging motion ribbon
  const swingDur = world.swingDuration || SWING_DURATION;
  const swinging = world.swingTimer < swingDur;
  const p = swinging ? Math.min(1, world.swingTimer / swingDur) : 0;
  let angle;
  if (!swinging) {
    const pullBack = world.chargingSwing ? world.chargeHold * 0.52 : 0;
    angle = -0.58 - pullBack + Math.sin(t * 3.6) * 0.06;
  } else if (p < 0.2) {
    angle = -0.58 - (p / 0.2) * 0.55;
  } else if (p < 0.58) {
    const q = (p - 0.2) / 0.38;
    angle = -1.13 + Math.sin(q * Math.PI * 0.5) * 2.95;
  } else {
    const q = (p - 0.58) / 0.42;
    angle = 1.82 - q * 2.4;
  }

  ctx.save();
  ctx.translate(x + 22 * st.scale, y - 6);

  if (swinging && p >= 0.18 && p <= 0.65) {
    ctx.strokeStyle = world.powerActive ? 'rgba(250,204,21,0.55)' : 'rgba(255,255,255,0.42)';
    ctx.lineWidth = world.powerActive ? 18 : 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, 68, angle - 0.9, angle - 0.05);
    ctx.stroke();
  }

  ctx.rotate(angle);
  ctx.strokeStyle = st.dark;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(18, -8);
  ctx.stroke();

  ctx.translate(18, -8);
  ctx.fillStyle = '#0f172a';
  drawRoundedRect(ctx, -4, -14, 8, 18, 4);
  ctx.fill();

  const batGrad = ctx.createLinearGradient(-6, -86, 6, -12);
  if (world.powerActive || (world.chargingSwing && world.chargeHold >= 0.72)) {
    batGrad.addColorStop(0, '#fef9c3');
    batGrad.addColorStop(0.5, '#facc15');
    batGrad.addColorStop(1, '#f97316');
  } else if (id === 'gantu') {
    batGrad.addColorStop(0, '#e2e8f0');
    batGrad.addColorStop(0.5, '#94a3b8');
    batGrad.addColorStop(1, '#334155');
  } else {
    batGrad.addColorStop(0, '#fde68a');
    batGrad.addColorStop(0.5, '#d97706');
    batGrad.addColorStop(1, '#92400e');
  }
  ctx.fillStyle = batGrad;
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-4, -12);
  ctx.lineTo(-9, -76);
  ctx.quadraticCurveTo(0, -88, 9, -76);
  ctx.lineTo(4, -12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawPitchingMachine(ctx, world, t) {
  const recoil = world.machineRecoil * 14;
  const x = MACHINE_X + recoil * 0.6;
  const y = BARREL_Y + 42;
  const lampCol = world.telegraphTimer > 0
    ? (PITCH_COLORS[world.nextPitchType]?.main || '#fde047')
    : '#475569';

  ctx.save();
  ctx.fillStyle = 'rgba(15,23,42,0.28)';
  ctx.beginPath();
  ctx.ellipse(MACHINE_X, GROUND_Y + 4, 48, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(x, y);

  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, 16);
  ctx.lineTo(-34, GROUND_Y - y);
  ctx.moveTo(6, 16);
  ctx.lineTo(34, GROUND_Y - y);
  ctx.moveTo(0, 16);
  ctx.lineTo(0, GROUND_Y - y + 2);
  ctx.stroke();

  [-34, 34].forEach((wx) => {
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(wx, GROUND_Y - y - 4, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.arc(wx, GROUND_Y - y - 4, 4.5, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = '#0284c7';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-26, -34);
  ctx.lineTo(28, -34);
  ctx.lineTo(18, 2);
  ctx.lineTo(-18, 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fde047';
  [-12, 0, 12].forEach((bx) => {
    ctx.beginPath();
    ctx.arc(bx, -36, 7.5, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = '#1e293b';
  drawRoundedRect(ctx, -30, -8, 60, 42, 10);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(18, -34);
  ctx.lineTo(26, -56);
  ctx.stroke();
  if (world.telegraphTimer > 0) {
    const glow = ctx.createRadialGradient(26, -60, 2, 26, -60, 26);
    glow.addColorStop(0, lampCol);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(26, -60, 26, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = lampCol;
  ctx.beginPath();
  ctx.arc(26, -60, 9 + (world.telegraphTimer > 0 ? Math.sin(t * 28) * 2 : 0), 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(-8 + recoil, -2);
  ctx.rotate(-0.18);
  const bGrad = ctx.createLinearGradient(0, -18, 0, 18);
  bGrad.addColorStop(0, '#f87171');
  bGrad.addColorStop(0.5, '#dc2626');
  bGrad.addColorStop(1, '#7f1d1d');
  ctx.fillStyle = bGrad;
  drawRoundedRect(ctx, -68, -16, 70, 32, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.ellipse(-68, 0, 8, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (world.machinePuff > 0) {
    const a = world.machinePuff / 0.4;
    ctx.fillStyle = `rgba(255,255,255,${a * 0.65})`;
    for (let i = 0; i < 4; i++) {
      const puffR = (1 - a) * 18 + 8;
      ctx.beginPath();
      ctx.arc(-84 - i * 11, -18 - i * 5, puffR * (0.7 + i * 0.1), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawBall(ctx, b) {
  const pal = PITCH_COLORS[b.type] || PITCH_COLORS.fast;

  for (let i = 0; i < b.trail.length; i++) {
    const pt = b.trail[i];
    const ratio = (i + 1) / b.trail.length;
    ctx.globalAlpha = ratio * (b.type === PITCH_TYPES.FIRE ? 0.65 : 0.36);
    ctx.fillStyle = pal.main;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, b.r * (0.35 + ratio * 0.48), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  if (!b.launched) {
    const h = Math.max(0, GROUND_Y - b.y);
    const s = Math.max(0.28, 1 - h / 460);
    ctx.fillStyle = 'rgba(15,23,42,0.24)';
    ctx.beginPath();
    ctx.ellipse(b.x, GROUND_Y + 2, 16 * s, 5.5 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const glow = ctx.createRadialGradient(b.x, b.y, 2, b.x, b.y, b.r * 2.15);
  glow.addColorStop(0, pal.glow);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.r * 2.15, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.spin);
  ctx.fillStyle = pal.main;
  ctx.strokeStyle = pal.rim;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, b.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(-b.r * 0.35, 0, b.r * 0.65, -0.9, 0.9);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(b.r * 0.35, 0, b.r * 0.65, Math.PI - 0.9, Math.PI + 0.9);
  ctx.stroke();
  ctx.restore();
}

export function renderScene(ctx, world, viewW, viewH, t, celebrateT = 0) {
  const vp = computeViewport(viewW, viewH);
  const themeName = world.cfg?.theme || 'beach';

  ctx.save();
  ctx.translate(world.shakeX, world.shakeY);

  drawSkyAndGround(ctx, viewW, viewH, vp, themeName, t, world);

  ctx.save();
  ctx.translate(vp.offsetX, vp.offsetY);
  ctx.scale(vp.scale, vp.scale);

  drawStrikeZone(ctx, world, t);
  drawOutfieldTargets(ctx, world, t);
  drawPitchingMachine(ctx, world, t);

  for (const r of world.rings) {
    const a = Math.max(0, r.life / r.maxLife);
    ctx.save();
    ctx.globalAlpha = a * 0.85;
    ctx.strokeStyle = r.color;
    ctx.lineWidth = r.lineWidth * a;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  for (const b of world.balls) {
    drawBall(ctx, b);
  }

  drawSlugger(ctx, world, t);

  for (const p of world.particles) {
    const a = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * a, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (const pop of world.popups) {
    const a = Math.max(0, Math.min(1, (pop.life / pop.maxLife) * 1.4));
    const px = Math.max(120, Math.min(WORLD_W - 120, pop.x));
    const py = Math.max(54, pop.y);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = `900 ${Math.round(24 * pop.scale)}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(15,23,42,0.88)';
    ctx.strokeText(pop.text, px, py);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, px, py);
    ctx.restore();
  }

  ctx.restore();
  ctx.restore();

  if (world.powerActive) {
    const vig = ctx.createRadialGradient(viewW / 2, viewH / 2, Math.min(viewW, viewH) * 0.34, viewW / 2, viewH / 2, Math.max(viewW, viewH) * 0.72);
    vig.addColorStop(0, 'rgba(250,204,21,0)');
    vig.addColorStop(1, `rgba(250,204,21,${0.2 + Math.sin(t * 10) * 0.05})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, viewW, viewH);
  }

  if (world.flash > 0) {
    ctx.save();
    ctx.globalAlpha = world.flash;
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.restore();
  }

  if (celebrateT > 0) {
    drawConfettiOverlay(ctx, viewW, viewH, celebrateT, 42);
  }
}
