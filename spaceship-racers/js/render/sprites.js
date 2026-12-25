// Procedural Canvas 2D starfighter sprites, Barrel Roll 360° spin,
// Leroy Interceptor, villain pods/drones/asteroids, Warp Rings & Ceremony.

import { getShip } from '../data/ships.js';

function rRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStar(ctx, cx, cy, spikes, outerR, innerR, color) {
  ctx.save(); ctx.beginPath();
  let rot = -Math.PI / 2;
  const step = Math.PI / spikes;
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR); rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR); rot += step;
  }
  ctx.closePath(); ctx.fillStyle = color; ctx.fill(); ctx.restore();
}

export function drawStarfighter(ctx, ship, sx, sy, scale, timeMs) {
  const def = ship.def || getShip(ship.id);
  const s = scale;
  if (s <= 0.04) return;

  ctx.save();
  ctx.translate(sx, sy);

  // Hover shadow on road
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.beginPath(); ctx.ellipse(0, 6 * s, 44 * s, 10 * s, 0, 0, Math.PI * 2); ctx.fill();

  const hover = Math.sin(timeMs * 0.008 + sx * 0.02) * 4 * s;
  ctx.translate(0, -24 * s + hover);

  // Banking tilt or full 360° Barrel Roll spin!
  if ((ship.rollT || 0) > 0) {
    const p = 1 - ship.rollT / 0.45;
    ctx.rotate((ship.rollDir || 1) * p * Math.PI * 2);
  } else {
    ctx.rotate(ship.bankAngle || 0);
  }

  // Twin plasma engine flames + wingtip plasma ribbon trails when boosting/warping
  const fl = (ship.warpT > 0 ? 36 : ship.boosting ? 28 : 18) + Math.sin(timeMs * 0.06) * 6;
  [-15, 15].forEach(ex => {
    ctx.fillStyle = ship.warpT > 0 ? '#fde047' : ship.boosting ? '#38bdf8' : def.glow;
    ctx.beginPath(); ctx.ellipse(ex * s, 10 * s, 7 * s, fl * 0.45 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(ex * s, 7 * s, 3.5 * s, fl * 0.25 * s, 0, 0, Math.PI * 2); ctx.fill();
  });
  if (ship.boosting || ship.warpT > 0) {
    ctx.strokeStyle = ship.warpT > 0 ? 'rgba(253,224,71,0.7)' : 'rgba(56,189,248,0.6)';
    ctx.lineWidth = Math.max(1.5, 3 * s);
    [-46, 46].forEach(wx => {
      ctx.beginPath(); ctx.moveTo(wx * s, 12 * s); ctx.lineTo(wx * s * 1.04, (28 + Math.random() * 14) * s); ctx.stroke();
    });
  }

  // 4 bespoke starfighter silhouettes!
  ctx.fillStyle = def.wing;
  if (def.id === 'lilo') {
    // Swept crescent hibiscus wings
    ctx.beginPath();
    ctx.moveTo(0, -28 * s);
    ctx.quadraticCurveTo(58 * s, -8 * s, 50 * s, 18 * s);
    ctx.lineTo(24 * s, 10 * s);
    ctx.lineTo(0, 14 * s);
    ctx.lineTo(-24 * s, 10 * s);
    ctx.lineTo(-50 * s, 18 * s);
    ctx.quadraticCurveTo(-58 * s, -8 * s, 0, -28 * s);
    ctx.closePath(); ctx.fill();
  } else if (def.id === 'angel') {
    // Sleek twin-blade forward-swept interceptor
    ctx.beginPath();
    ctx.moveTo(0, -30 * s); ctx.lineTo(26 * s, -4 * s); ctx.lineTo(56 * s, -16 * s);
    ctx.lineTo(42 * s, 16 * s); ctx.lineTo(0, 4 * s); ctx.lineTo(-42 * s, 16 * s);
    ctx.lineTo(-56 * s, -16 * s); ctx.lineTo(-26 * s, -4 * s);
    ctx.closePath(); ctx.fill();
  } else if (def.id === 'jumba') {
    // Heavy armored twin-pod cruiser
    ctx.beginPath();
    ctx.moveTo(-26 * s, -22 * s); ctx.lineTo(26 * s, -22 * s);
    ctx.lineTo(52 * s, 0); ctx.lineTo(48 * s, 20 * s);
    ctx.lineTo(18 * s, 18 * s); ctx.lineTo(-18 * s, 18 * s);
    ctx.lineTo(-48 * s, 20 * s); ctx.lineTo(-52 * s, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#312e81';
    ctx.fillRect(-44 * s, -10 * s, 14 * s, 24 * s);
    ctx.fillRect(30 * s, -10 * s, 14 * s, 24 * s);
  } else {
    // Stitch: twin forward canards + swept delta wings
    ctx.beginPath();
    ctx.moveTo(0, -24 * s); ctx.lineTo(54 * s, 12 * s); ctx.lineTo(34 * s, 18 * s);
    ctx.lineTo(0, 4 * s); ctx.lineTo(-34 * s, 18 * s); ctx.lineTo(-54 * s, 12 * s);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-10 * s, -24 * s); ctx.lineTo(-28 * s, -14 * s); ctx.lineTo(-12 * s, -8 * s);
    ctx.moveTo(10 * s, -24 * s); ctx.lineTo(28 * s, -14 * s); ctx.lineTo(12 * s, -8 * s);
    ctx.closePath(); ctx.fill();
  }

  // Main fuselage hull
  ctx.fillStyle = def.hull;
  ctx.beginPath();
  ctx.moveTo(0, -34 * s);
  ctx.lineTo(22 * s, 10 * s);
  ctx.lineTo(14 * s, 18 * s);
  ctx.lineTo(-14 * s, 18 * s);
  ctx.lineTo(-22 * s, 10 * s);
  ctx.closePath();
  ctx.fill();

  // Glowing canopy dome
  ctx.fillStyle = 'rgba(186, 230, 253, 0.85)';
  ctx.beginPath(); ctx.ellipse(0, -8 * s, 11 * s, 15 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.beginPath(); ctx.ellipse(-3 * s, -12 * s, 3 * s, 6 * s, -0.3, 0, Math.PI * 2); ctx.fill();

  // Stun ring
  if ((ship.stunT || 0) > 0) {
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = Math.max(1.5, 3 * s);
    ctx.beginPath(); ctx.arc(0, -2 * s, 46 * s, 0, Math.PI * 2); ctx.stroke();
  }

  // Barrel Roll deflect halo!
  if ((ship.rollT || 0) > 0) {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.88)';
    ctx.lineWidth = Math.max(2, 4 * s);
    ctx.beginPath(); ctx.arc(0, -2 * s, 56 * s, 0, Math.PI * 2); ctx.stroke();
  }

  ctx.restore();
}

export function drawShipPortrait(canvas, shipId) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  const def = getShip(shipId);
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.35, 6, w * 0.5, h * 0.5, w * 0.65);
  bg.addColorStop(0, def.accent); bg.addColorStop(1, '#09091f');
  ctx.fillStyle = bg; rRect(ctx, 0, 0, w, h, 18); ctx.fill();
  drawStarfighter(ctx, { id: shipId, def, bankAngle: -0.15, rollT: 0, warpT: 0 }, w * 0.5, h * 0.68, w / 128, 1000);
}

export function drawLeroyInterceptor(ctx, leroy, sx, sy, scale, timeMs) {
  const s = scale * 1.15;
  if (s < 0.05) return;
  ctx.save();
  ctx.translate(sx, sy - 32 * s);

  // Lock-on laser telegraph warning glow (zero ctx.filter for iOS speed!)
  if ((leroy.telegraphT || 0) > 0) {
    const pulse = 0.45 + 0.45 * Math.sin(timeMs * 0.04);
    ctx.strokeStyle = `rgba(239, 68, 68, ${pulse})`;
    ctx.lineWidth = Math.max(2, 5 * s);
    ctx.beginPath(); ctx.moveTo(0, 8 * s); ctx.lineTo(0, 120 * s); ctx.stroke();
    ctx.fillStyle = `rgba(254, 202, 202, ${pulse})`;
    ctx.beginPath(); ctx.arc(0, 10 * s, 16 * s, 0, Math.PI * 2); ctx.fill();
  }

  // Menacing crimson wings (direct white hit-flash fill!)
  ctx.fillStyle = leroy.flashT > 0 ? '#ffffff' : '#991b1b';
  ctx.beginPath();
  ctx.moveTo(0, -24 * s); ctx.lineTo(66 * s, -4 * s); ctx.lineTo(44 * s, 20 * s);
  ctx.lineTo(0, 8 * s); ctx.lineTo(-44 * s, 20 * s); ctx.lineTo(-66 * s, -4 * s);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#fde047'; ctx.lineWidth = Math.max(1.5, 2.5 * s); ctx.stroke();
  // Glowing red core eyes
  ctx.fillStyle = '#fde047';
  ctx.beginPath(); ctx.arc(-14 * s, 0, 6 * s, 0, Math.PI * 2); ctx.arc(14 * s, 0, 6 * s, 0, Math.PI * 2); ctx.fill();
  // HP pips above Leroy
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < leroy.hp ? '#ef4444' : 'rgba(255,255,255,0.25)';
    ctx.fillRect((-22 + i * 16) * s, -38 * s, 12 * s, 5 * s);
  }
  ctx.restore();
}

export function drawSpaceEnemy(ctx, en, sx, sy, scale, timeMs) {
  const s = scale * 46;
  if (s < 3) return;
  ctx.save();
  ctx.translate(sx, sy - s * 0.65);
  if (en.type === 'asteroid') {
    ctx.rotate(timeMs * 0.002 + en.sway);
    ctx.fillStyle = '#475569';
    ctx.beginPath(); ctx.arc(0, 0, s * 0.48, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#334155'; ctx.beginPath(); ctx.arc(-s * 0.14, -s * 0.1, s * 0.16, 0, Math.PI * 2); ctx.fill();
  } else if (en.type === 'drone') {
    ctx.fillStyle = '#a855f7'; ctx.beginPath(); ctx.arc(0, 0, s * 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = Math.max(1.5, s * 0.08); ctx.stroke();
    ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(0, 0, s * 0.16, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#f97316';
    rRect(ctx, -s * 0.44, -s * 0.3, s * 0.88, s * 0.6, s * 0.14); ctx.fill();
    ctx.fillStyle = '#fde047'; ctx.fillRect(-s * 0.3, -s * 0.08, s * 0.6, s * 0.16);
  }
  ctx.restore();
}

export function drawWarpRing(ctx, sx, sy, scale, timeMs) {
  const r = scale * 58;
  if (r < 5) return;
  ctx.save();
  ctx.translate(sx, sy - r * 0.85);
  const hue = (timeMs * 0.35 + sx) % 360;
  ctx.strokeStyle = `hsl(${hue}, 100%, 66%)`;
  ctx.lineWidth = Math.max(2, r * 0.16);
  ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.78, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = Math.max(1, r * 0.05);
  ctx.stroke();
  ctx.restore();
}

export function drawAmmoPickup(ctx, sx, sy, scale, timeMs) {
  const s = scale * 30;
  if (s < 3) return;
  const bob = Math.sin(timeMs * 0.006 + sx * 0.03) * s * 0.2;
  ctx.save();
  ctx.translate(sx, sy - s * 0.7 + bob);
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath(); ctx.arc(0, 0, s * 0.48, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1.5, s * 0.1); ctx.stroke();
  ctx.fillStyle = '#fde047'; ctx.font = `900 ${Math.round(s * 0.56)}px sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('✦', 0, 1);
  ctx.restore();
}

export function drawChampionCeremony(canvas, shipId, timeMs) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#09001f'); bg.addColorStop(0.55, '#3b0764'); bg.addColorStop(1, '#db2777');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);

  // Hash-scattered confetti (no diagonal lattice!)
  for (let i = 0; i < 42; i++) {
    const rx = Math.abs(Math.sin(i * 127.1 + 311.7) * 43758.5453) % 1;
    const ry = Math.abs(Math.sin(i * 269.5 + 183.3) * 43758.5453) % 1;
    const cx = (rx * w + Math.sin(timeMs * 0.002 + i) * 14 + w) % w;
    const cy = (ry * h + timeMs * (0.028 + (i % 4) * 0.012)) % h;
    ctx.fillStyle = ['#fde047', '#38bdf8', '#f472b6', '#4ade80'][i % 4];
    ctx.fillRect(cx, cy, 6, 4);
  }
  const my = h * 0.28 + Math.sin(timeMs * 0.004) * 4;
  drawStar(ctx, w * 0.5, my, 10, 34, 18, '#facc15');
  drawStar(ctx, w * 0.5, my, 10, 18, 10, '#fff7cc');
  drawStarfighter(ctx, { id: shipId, def: getShip(shipId), bankAngle: Math.sin(timeMs * 0.004) * 0.18, rollT: 0, warpT: 1 }, w * 0.5, h * 0.78, 1.35, timeMs);
}
