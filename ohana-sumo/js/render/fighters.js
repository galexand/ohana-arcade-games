import { getFighterDef } from '../data/fighters.js';
import { DASH_CHARGE_MAX } from '../engine/world.js';

function drawArmPair(ctx, r, xBase, extend, alpha, fill, stroke) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(xBase, s * r * 0.56);
    ctx.rotate(s * (0.85 - extend * 0.35));
    const len = r * (0.52 + extend * 0.42);
    ctx.beginPath();
    ctx.roundRect(-r * 0.1, -r * 0.14, len + r * 0.1, r * 0.28, r * 0.12);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(len, 0, r * 0.17, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawStitch(ctx, f, def) {
  const r = f.r;
  drawArmPair(ctx, r, -r * 0.08, 0.15 + f.armT * 0.35, 1, def.color, def.dark);
  // Mawashi sumo belt
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(-r * 0.08, 0, r * 0.92, r * 0.96, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Round stout body
  ctx.fillStyle = def.color;
  ctx.strokeStyle = def.dark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.04, r * 0.9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Turquoise belly
  ctx.fillStyle = def.belly;
  ctx.beginPath();
  ctx.ellipse(r * 0.2, 0, r * 0.5, r * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  // Iconic pointed ears
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(r * 0.24, s * r * 0.7);
    ctx.rotate(s * 0.6);
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.32, r * 0.2, r * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.3, r * 0.1, r * 0.29, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Head
  ctx.fillStyle = def.color;
  ctx.beginPath();
  ctx.ellipse(r * 0.64, 0, r * 0.48, r * 0.44, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Eyes & nose
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.ellipse(r * 0.8, -r * 0.16, r * 0.09, r * 0.13, 0, 0, Math.PI * 2);
  ctx.ellipse(r * 0.8, r * 0.16, r * 0.09, r * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1e3a8a';
  ctx.beginPath();
  ctx.ellipse(r * 1.0, 0, r * 0.13, r * 0.09, 0, 0, Math.PI * 2);
  ctx.fill();
  // Extra 2 arms extend while pushing!
  if (f.armT > 0.04) drawArmPair(ctx, r, r * 0.1, f.armT, f.armT, def.color, def.dark);
}

function drawReuben(ctx, f, def) {
  const r = f.r;
  drawArmPair(ctx, r, -r * 0.06, 0.15 + f.armT * 0.35, 1, def.color, def.dark);
  // Chubby body
  ctx.fillStyle = def.color;
  ctx.strokeStyle = def.dark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.08, r * 0.98, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Belly
  ctx.fillStyle = def.belly;
  ctx.beginPath();
  ctx.ellipse(r * 0.16, 0, r * 0.56, r * 0.52, 0, 0, Math.PI * 2);
  ctx.fill();
  // Floppy ears
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(-r * 0.08, s * r * 0.82);
    ctx.rotate(s * 1.05);
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.ellipse(-r * 0.25, r * 0.05, r * 0.32, r * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  // Head
  ctx.fillStyle = def.color;
  ctx.beginPath();
  ctx.ellipse(r * 0.58, 0, r * 0.5, r * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Googly eyes
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(r * 0.78, s * r * 0.17, r * 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(r * 0.84, s * r * 0.17, r * 0.075, 0, Math.PI * 2);
    ctx.fill();
  }
  // 3 antennae
  ctx.strokeStyle = def.dark;
  ctx.lineWidth = 1.6;
  for (const s of [-0.6, 0, 0.6]) {
    ctx.beginPath();
    ctx.moveTo(r * 0.5, -r * 0.36);
    ctx.lineTo(r * 0.56 + s * r * 0.12, -r * 0.62);
    ctx.stroke();
  }
  if (f.armT > 0.04) drawArmPair(ctx, r, r * 0.12, f.armT, f.armT, def.color, def.dark);
  // Sandwich break visual!
  if (f.snackT > 0) {
    ctx.fillStyle = '#e8c07a';
    ctx.fillRect(r * 0.38, -r * 0.66, r * 0.56, r * 0.25);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(r * 0.4, -r * 0.58, r * 0.52, r * 0.06);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(r * 0.4, -r * 0.48, r * 0.52, r * 0.05);
  }
}

function drawAngel(ctx, f, def) {
  const r = f.r;
  drawArmPair(ctx, r, -r * 0.05, 0.18 + f.armT * 0.4, 1, def.color, def.dark);
  // Sleek rose body
  ctx.fillStyle = def.color;
  ctx.strokeStyle = def.dark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.0, r * 0.86, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Soft pink belly
  ctx.fillStyle = def.belly;
  ctx.beginPath();
  ctx.ellipse(r * 0.18, 0, r * 0.48, r * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  // Long sweeping antennae
  for (const s of [-1, 1]) {
    ctx.strokeStyle = def.dark;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(r * 0.32, s * r * 0.5);
    ctx.quadraticCurveTo(-r * 0.2, s * r * 1.12, -r * 0.95, s * r * 0.72);
    ctx.stroke();
    ctx.strokeStyle = def.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  // Head
  ctx.fillStyle = def.color;
  ctx.beginPath();
  ctx.ellipse(r * 0.62, 0, r * 0.46, r * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Sparkly eyes
  ctx.fillStyle = '#1e1b4b';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(r * 0.78, s * r * 0.16, r * 0.1, r * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(r * 0.82, s * r * 0.14 - 1, r * 0.04, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e1b4b';
  }
  if (f.armT > 0.04) drawArmPair(ctx, r, r * 0.1, f.armT, f.armT, def.accent, def.dark);
}

function drawGantu(ctx, f, def) {
  const r = f.r;
  drawArmPair(ctx, r, -r * 0.05, 0.2 + f.armT * 0.45, 1, def.color, def.dark);
  // Massive armored shoulders
  ctx.fillStyle = def.color;
  ctx.strokeStyle = def.dark;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(-r * 0.04, 0, r * 1.05, r * 1.06, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Red Galactic armor stripes
  ctx.fillStyle = '#b91c1c';
  ctx.beginPath();
  ctx.roundRect(-r * 0.45, -r * 0.85, r * 0.34, r * 1.7, 6);
  ctx.fill();
  // Silver chest plate
  ctx.fillStyle = def.belly;
  ctx.beginPath();
  ctx.ellipse(r * 0.16, 0, r * 0.52, r * 0.56, 0, 0, Math.PI * 2);
  ctx.fill();
  // Shark fin on back
  ctx.fillStyle = def.dark;
  ctx.beginPath();
  ctx.moveTo(-r * 0.2, 0);
  ctx.lineTo(-r * 0.92, -r * 0.22);
  ctx.lineTo(-r * 0.92, r * 0.22);
  ctx.closePath();
  ctx.fill();
  // Broad head
  ctx.fillStyle = def.color;
  ctx.beginPath();
  ctx.ellipse(r * 0.62, 0, r * 0.52, r * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Intense eyes (glow crimson while charging!)
  const eyeColor = f.charging || f.dashing ? '#ef4444' : '#f8fafc';
  for (const s of [-1, 1]) {
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.ellipse(r * 0.84, s * r * 0.2, r * 0.09, r * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (f.armT > 0.04) drawArmPair(ctx, r, r * 0.12, f.armT, f.armT, '#ef4444', '#7f1d1d');
}

export function drawFighter(ctx, f, effR, time) {
  const def = getFighterDef(f.id);

  // Dodge ghost trail
  for (const g of f.ghostTrail) {
    ctx.save();
    ctx.globalAlpha = (g.life / g.maxLife) * 0.36;
    ctx.fillStyle = def.accent;
    ctx.beginPath();
    ctx.arc(g.x, g.y, f.r * 0.92, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(f.x, f.y);

  // Power-up aura rings
  if (f.megaTimer > 0) {
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, f.r + 10 + Math.sin(time * 10) * 3, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (f.turboTimer > 0) {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
    ctx.lineWidth = 3.5;
    ctx.setLineDash([8, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, f.r + 8, time * 5, time * 5 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Edge warning pulse
  if (Math.hypot(f.x, f.y) > effR * 0.82 && !f.tumbling) {
    ctx.strokeStyle = `rgba(239, 68, 68, ${0.4 + Math.sin(time * 18) * 0.35})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, f.r + 6, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Charge aiming arrow + arc
  if (f.charging && !f.dashing) {
    const frac = Math.min(1, f.chargeT / DASH_CHARGE_MAX);
    const cAng = Math.atan2(f.chargeDirY, f.chargeDirX);
    ctx.save();
    ctx.strokeStyle = frac > 0.75 ? '#ef4444' : '#facc15';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, f.r + 13, cAng - Math.PI * frac, cAng + Math.PI * frac);
    ctx.stroke();
    ctx.rotate(cAng);
    const arrowLen = f.r + 18 + frac * 34;
    ctx.fillStyle = frac > 0.75 ? '#ef4444' : '#facc15';
    ctx.beginPath();
    ctx.moveTo(arrowLen + 10, 0);
    ctx.lineTo(arrowLen - 6, -9);
    ctx.lineTo(arrowLen - 6, 9);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Drop shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, f.r * 0.52, f.r * 1.05, f.r * 0.52, 0, 0, Math.PI * 2);
  ctx.fill();

  const spd = Math.hypot(f.vx, f.vy);
  const bob = f.tumbling ? 0 : Math.sin(f.walkPhase) * Math.min(3.5, spd * 0.015);
  ctx.translate(0, -bob);
  const angle = f.tumbling ? f.tumbleAngle : f.facing;
  const wig = f.charging ? Math.sin(time * 40) * 0.08 * (f.chargeT / DASH_CHARGE_MAX) : 0;
  ctx.rotate(angle + wig);

  if (f.dodgeIframes > 0) ctx.globalAlpha = 0.68;
  if (f.staggerT > 0) {
    ctx.translate((Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4);
  }

  const stretch = f.dashing ? 1.24 : 1 + Math.min(0.18, spd * 0.0005);
  ctx.scale(stretch, 1 / stretch);

  if (f.id === 'reuben') drawReuben(ctx, f, def);
  else if (f.id === 'angel') drawAngel(ctx, f, def);
  else if (f.id === 'gantu') drawGantu(ctx, f, def);
  else drawStitch(ctx, f, def);

  ctx.restore();

  // Dizzy stagger stars
  if (f.staggerT > 0) {
    ctx.save();
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    for (let i = 0; i < 3; i++) {
      const a = time * 8 + (i * Math.PI * 2) / 3;
      ctx.fillText('⭐', f.x + Math.cos(a) * (f.r * 0.9), f.y - f.r - 4 + Math.sin(a) * 6);
    }
    ctx.restore();
  }
}
