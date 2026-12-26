// Expressive animated Canvas 2D sprites for Jazz, Spaz, Lori, 8 enemies,
// 6 bosses (incl. 3-phase Devan Shell Mecha), pickups & Princess Eva.

import { getCharacter } from '../data/characters.js';
import { getWeaponDef } from '../data/weapons.js';

export function drawRabbitSprite(ctx, charId, cx, cy, size = 44, opts = {}) {
  const ch = getCharacter(charId);
  const facing = opts.facing ?? 1;
  const animTime = opts.animTime ?? 0;
  const isMoving = Boolean(opts.isMoving);
  const isAir = Boolean(opts.isAir);
  const isStomping = Boolean(opts.isStomping);
  const isDucking = Boolean(opts.isDucking);
  const isSpecial = Boolean(opts.isSpecial);
  const isSugar = Boolean(opts.isSugar);
  const isHelicopter = Boolean(opts.isHelicopter);
  const weaponId = opts.weaponId || 'blaster';
  const shield = opts.shield || null;
  const frozen = Boolean(opts.frozen);

  const s = size * 0.46;
  const bob = isMoving && !isAir && !isDucking ? Math.abs(Math.sin(animTime * 14)) * -3.5 : 0;

  ctx.save();
  ctx.translate(cx, cy + bob + (isDucking ? s * 0.24 : 0));

  // Signature ground-special visual aura!
  if (isSpecial) {
    const specCol = charId === 'jazz' ? 'rgba(74,222,128,0.45)' : (charId === 'spaz' ? 'rgba(34,211,238,0.5)' : 'rgba(250,204,21,0.5)');
    ctx.strokeStyle = specCol;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, s * 1.45, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Rainbow Sugar Rush aura
  if (isSugar) {
    const hue = (animTime * 360) % 360;
    ctx.fillStyle = `hsla(${hue}, 95%, 60%, 0.35)`;
    ctx.beginPath(); ctx.arc(0, 0, s * 1.48, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = `hsl(${(hue + 120) % 360}, 95%, 65%)`;
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  ctx.scale(facing, 1);
  if (isStomping) ctx.scale(1.18, 0.78);
  else if (isDucking) ctx.scale(1.14, 0.68);
  else if (isSpecial && charId === 'lori') ctx.rotate(animTime * 22);
  else if (isSpecial && charId === 'spaz') ctx.rotate(0.28);

  // Flowing bandana tail
  const tailWave = Math.sin(animTime * 12) * s * 0.14;
  ctx.strokeStyle = ch.bandana;
  ctx.lineWidth = Math.max(3, s * 0.22);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-s * 0.28, -s * 0.42);
  ctx.quadraticCurveTo(-s * 0.72, -s * 0.45 + tailWave, -s * 0.96, -s * 0.24 - tailWave);
  ctx.stroke();

  // Legs
  const stride = isMoving && !isAir ? Math.sin(animTime * 14) * s * 0.34 : 0;
  ctx.fillStyle = ch.color;
  ctx.fillRect(-s * 0.32 + stride, s * 0.42, s * 0.28, s * 0.56);
  ctx.fillRect(s * 0.04 - stride, s * 0.42, s * 0.28, s * 0.56);
  // Sneakers
  ctx.fillStyle = '#fff';
  ctx.fillRect(-s * 0.34 + stride, s * 0.86, s * 0.4, s * 0.18);
  ctx.fillRect(s * 0.02 - stride, s * 0.86, s * 0.4, s * 0.18);

  // Torso & belly
  ctx.fillStyle = isSugar ? `hsl(${(animTime * 420) % 360}, 90%, 60%)` : ch.color;
  ctx.beginPath(); ctx.ellipse(0, s * 0.18, s * 0.48, s * 0.52, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = ch.belly;
  ctx.beginPath(); ctx.ellipse(s * 0.1, s * 0.24, s * 0.24, s * 0.34, 0, 0, Math.PI * 2); ctx.fill();

  // Ears (spin wide when Jazz helicopter gliding!)
  if (isHelicopter) {
    const spin = Math.cos(animTime * 30);
    ctx.fillStyle = ch.color;
    ctx.beginPath(); ctx.ellipse(-s * 0.45 * spin, -s * 0.88, s * 0.65, s * 0.16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(s * 0.45 * spin, -s * 0.88, s * 0.65, s * 0.16, 0, 0, Math.PI * 2); ctx.fill();
  } else {
    const earSway = isMoving ? -0.25 : 0;
    for (const [ex, tilt] of [[-0.22, -0.28 + earSway], [0.16, 0.06 + earSway]]) {
      ctx.save();
      ctx.translate(ex * s, -s * 0.58);
      ctx.rotate(tilt);
      ctx.fillStyle = ch.color;
      ctx.beginPath(); ctx.ellipse(0, -s * 0.46, s * 0.18, s * 0.54, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fda4af';
      ctx.beginPath(); ctx.ellipse(0, -s * 0.44, s * 0.08, s * 0.34, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  // Head
  ctx.fillStyle = ch.color;
  ctx.beginPath(); ctx.ellipse(s * 0.06, -s * 0.34, s * 0.44, s * 0.38, 0, 0, Math.PI * 2); ctx.fill();

  // Headband
  ctx.fillStyle = ch.bandana;
  ctx.fillRect(-s * 0.34, -s * 0.54, s * 0.82, s * 0.18);

  // Expressive Eye & Smile
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.ellipse(s * 0.24, -s * 0.32, s * 0.14, s * 0.16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath(); ctx.arc(s * 0.29, -s * 0.32, s * 0.075, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f472b6';
  ctx.beginPath(); ctx.arc(s * 0.46, -s * 0.24, s * 0.07, 0, Math.PI * 2); ctx.fill();

  // Held weapon matching active weapon!
  const wDef = getWeaponDef(weaponId);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(s * 0.18, s * 0.08, s * 0.68, s * 0.22);
  ctx.fillStyle = wDef.color;
  ctx.fillRect(s * 0.72, s * 0.06, s * 0.22, s * 0.26);

  // Ice block overlay when frozen
  if (frozen) {
    ctx.fillStyle = 'rgba(125, 211, 252, 0.55)';
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 2;
    ctx.fillRect(-s * 0.85, -s * 1.1, s * 1.7, s * 2.15);
    ctx.strokeRect(-s * 0.85, -s * 1.1, s * 1.7, s * 2.15);
  }

  // Orbiting shield bubble
  if (shield) {
    const col = shield === 'fire' ? 'rgba(251,146,60,0.65)' : (shield === 'water' ? 'rgba(56,189,248,0.65)' : 'rgba(192,132,252,0.65)');
    ctx.strokeStyle = col;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, s * 1.28, 0, Math.PI * 2); ctx.stroke();
  }

  ctx.restore();
}

export function drawEnemySprite(ctx, e, timeSec = 0) {
  const cx = e.x + e.w * 0.5;
  const cy = e.y + e.h * 0.5;
  const s = e.w * 0.48;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(e.dir || -1, 1);

  if (e.type === 'turtle' || e.type === 'helmetTurtle') {
    ctx.fillStyle = e.type === 'helmetTurtle' ? '#475569' : '#15803d';
    ctx.beginPath(); ctx.arc(0, s * 0.1, s * 0.85, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.fillRect(-s * 0.85, s * 0.08, s * 1.7, s * 0.28);
    ctx.fillStyle = '#22c55e';
    ctx.beginPath(); ctx.arc(s * 0.65, -s * 0.05, s * 0.36, 0, Math.PI * 2); ctx.fill();
    if (e.type === 'helmetTurtle') {
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath(); ctx.arc(s * 0.65, -s * 0.18, s * 0.38, Math.PI, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ef4444'; ctx.fillRect(s * 0.5, -s * 0.62, s * 0.22, s * 0.24);
    }
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(s * 0.78, -s * 0.08, s * 0.09, 0, Math.PI * 2); ctx.fill();
  } else if (e.type === 'bee') {
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.ellipse(0, 0, s * 0.8, s * 0.58, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#111827';
    ctx.fillRect(-s * 0.35, -s * 0.52, s * 0.22, s * 1.04);
    ctx.fillRect(s * 0.12, -s * 0.52, s * 0.22, s * 1.04);
    const flap = Math.sin(timeSec * 24) * 0.3;
    ctx.fillStyle = 'rgba(224,242,254,0.75)';
    ctx.beginPath(); ctx.ellipse(0, -s * 0.62, s * 0.5, s * 0.28 + flap * 6, 0, 0, Math.PI * 2); ctx.fill();
  } else if (e.type === 'bat') {
    ctx.fillStyle = '#7e22ce';
    const flap = Math.sin(timeSec * 16) * s * 0.32;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-s * 1.15, -s * 0.4 + flap); ctx.lineTo(-s * 0.65, s * 0.4); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(s * 1.15, -s * 0.4 + flap); ctx.lineTo(s * 0.65, s * 0.4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#581c87';
    ctx.beginPath(); ctx.arc(0, 0, s * 0.46, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath(); ctx.arc(s * 0.18, -s * 0.08, s * 0.1, 0, Math.PI * 2); ctx.fill();
  } else if (e.type === 'lizard') {
    ctx.fillStyle = '#16a34a';
    ctx.beginPath(); ctx.ellipse(0, s * 0.1, s * 0.85, s * 0.52, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#84cc16';
    ctx.beginPath(); ctx.arc(s * 0.62, -s * 0.18, s * 0.36, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath(); ctx.arc(s * 0.72, -s * 0.24, s * 0.1, 0, Math.PI * 2); ctx.fill();
  } else if (e.type === 'turret') {
    ctx.fillStyle = '#334155';
    ctx.fillRect(-s * 0.65, -s * 0.2, s * 1.3, s * 1.0);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(s * 0.1, -s * 0.45, s * 0.85, s * 0.26);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.arc(0, -s * 0.25, s * 0.25, 0, Math.PI * 2); ctx.fill();
  } else if (e.type === 'drone') {
    ctx.fillStyle = '#0ea5e9';
    ctx.beginPath(); ctx.ellipse(0, 0, s * 0.82, s * 0.42, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath(); ctx.arc(0, 0, s * 0.22, 0, Math.PI * 2); ctx.fill();
  } else {
    // frostKnight
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(-s * 0.55, -s * 0.45, s * 1.1, s * 1.25);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(-s * 0.35, -s * 0.78, s * 0.7, s * 0.45);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(s * 0.15, -s * 0.62, s * 0.42, s * 0.16);
  }

  // Climbable Ice Block overlay!
  if (e.frozenTimer > 0) {
    ctx.fillStyle = 'rgba(125, 211, 252, 0.58)';
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 2.4;
    ctx.fillRect(-e.w * 0.52, -e.h * 0.52, e.w * 1.04, e.h * 1.04);
    ctx.strokeRect(-e.w * 0.52, -e.h * 0.52, e.w * 1.04, e.h * 1.04);
  }
  ctx.restore();
}

export function drawBossSprite(ctx, b, timeSec = 0) {
  const cx = b.x + b.w * 0.5;
  const cy = b.y + b.h * 0.5;
  const s = b.w * 0.48;
  ctx.save();
  ctx.translate(cx, cy);

  // Phase telegraph aura
  const auraCol = b.phase === 3 ? 'rgba(239,68,68,0.42)' : (b.phase === 2 ? 'rgba(249,115,22,0.34)' : 'rgba(250,204,21,0.22)');
  ctx.fillStyle = auraCol;
  ctx.beginPath(); ctx.arc(0, 0, s * (1.28 + Math.sin(timeSec * 6) * 0.08), 0, Math.PI * 2); ctx.fill();

  ctx.scale(b.dir || -1, 1);

  if (b.type === 'roboTurtle') {
    ctx.fillStyle = '#15803d'; ctx.beginPath(); ctx.arc(0, s * 0.1, s * 0.9, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#475569'; ctx.fillRect(-s * 0.85, s * 0.08, s * 1.7, s * 0.55);
    ctx.fillStyle = '#ef4444'; ctx.fillRect(s * 0.35, -s * 0.35, s * 0.65, s * 0.25);
    ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(s * 0.45, -s * 0.48, s * 0.14, 0, Math.PI * 2); ctx.fill();
  } else if (b.type === 'crystalSpider') {
    ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 4;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(i * s * 0.48, s * 0.88); ctx.stroke();
    }
    ctx.fillStyle = '#7e22ce'; ctx.beginPath(); ctx.ellipse(0, 0, s * 0.78, s * 0.62, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(s * 0.32, -s * 0.12, s * 0.22, 0, Math.PI * 2); ctx.fill();
  } else if (b.type === 'cyberSentinel') {
    ctx.fillStyle = '#1e3a8a'; ctx.fillRect(-s * 0.72, -s * 0.72, s * 1.44, s * 1.44);
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(-s * 0.45, -s * 0.35, s * 0.9, s * 0.28);
    ctx.fillStyle = '#f43f5e'; ctx.beginPath(); ctx.arc(s * 0.68, s * 0.12, s * 0.24, 0, Math.PI * 2); ctx.fill();
  } else if (b.type === 'tikiGolem') {
    ctx.fillStyle = '#78350f'; ctx.fillRect(-s * 0.78, -s * 0.88, s * 1.56, s * 1.72);
    ctx.fillStyle = '#84cc16'; ctx.fillRect(-s * 0.52, -s * 0.42, s * 1.04, s * 0.24);
    ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(-s * 0.28, -s * 0.3, s * 0.12, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(s * 0.28, -s * 0.3, s * 0.12, 0, Math.PI * 2); ctx.fill();
  } else if (b.type === 'frostBoss') {
    ctx.fillStyle = '#0369a1'; ctx.beginPath(); ctx.ellipse(0, 0, s * 0.88, s * 0.82, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath(); ctx.moveTo(-s * 0.4, -s * 0.72); ctx.lineTo(-s * 0.18, -s * 1.15); ctx.lineTo(0, -s * 0.78); ctx.lineTo(s * 0.22, -s * 1.15); ctx.lineTo(s * 0.45, -s * 0.72); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#7dd3fc'; ctx.fillRect(s * 0.12, -s * 0.18, s * 0.65, s * 0.22);
  } else {
    // 3-phase Devan Shell Mecha!
    ctx.fillStyle = b.phase === 3 ? '#7f1d1d' : '#18181b';
    ctx.strokeStyle = b.phase === 3 ? '#facc15' : '#ef4444';
    ctx.lineWidth = 3;
    ctx.fillRect(-s * 0.82, -s * 0.78, s * 1.64, s * 1.56);
    ctx.strokeRect(-s * 0.82, -s * 0.78, s * 1.64, s * 1.56);
    // Cockpit green turtle dome
    ctx.fillStyle = '#22c55e';
    ctx.beginPath(); ctx.arc(0, -s * 0.66, s * 0.44, Math.PI, Math.PI * 2); ctx.fill();
    // Shoulder plasma cannons
    ctx.fillStyle = '#52525b';
    ctx.fillRect(-s * 1.0, -s * 0.52, s * 0.32, s * 0.62);
    ctx.fillRect(s * 0.68, -s * 0.52, s * 0.32, s * 0.62);
    ctx.fillStyle = b.phase === 3 ? '#fde047' : '#ef4444';
    ctx.fillRect(-s * 0.52, -s * 0.25, s * 1.04, s * 0.22);
  }

  ctx.restore();
}

export function drawPickupSprite(ctx, pk, timeSec = 0) {
  const bob = Math.sin(timeSec * 4.5 + pk.x * 0.05) * 3.5;
  const cx = pk.x + 12;
  const cy = pk.y + 12 + bob;
  ctx.save();
  ctx.translate(cx, cy);

  if (pk.kind === 'gem') {
    const col = pk.color === 'gold' ? '#facc15' : (pk.color === 'purple' ? '#c084fc' : (pk.color === 'green' ? '#4ade80' : '#22d3ee'));
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(9, 0); ctx.lineTo(0, 11); ctx.lineTo(-9, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(4, -2); ctx.lineTo(0, 1); ctx.lineTo(-4, -2); ctx.closePath(); ctx.fill();
  } else if (pk.kind === 'carrot' || pk.kind === 'goldenCarrot') {
    ctx.fillStyle = pk.kind === 'goldenCarrot' ? '#facc15' : '#f97316';
    ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(-7, -5); ctx.lineTo(7, -5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#22c55e';
    ctx.beginPath(); ctx.ellipse(-3, -9, 3, 6, -0.4, 0, Math.PI * 2); ctx.ellipse(3, -9, 3, 6, 0.4, 0, Math.PI * 2); ctx.fill();
  } else if (pk.kind === 'sugar') {
    ctx.font = '20px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🍭', 0, 0);
  } else if (pk.kind === 'shield') {
    const col = pk.shieldType === 'fire' ? '#fb923c' : (pk.shieldType === 'water' ? '#38bdf8' : '#c084fc');
    ctx.strokeStyle = col; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = col; ctx.globalAlpha = 0.25; ctx.fill();
  } else if (pk.kind === 'rapid') {
    ctx.font = '19px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('⚡', 0, 0);
  } else if (pk.kind === 'weapon') {
    const w = getWeaponDef(pk.weaponId);
    ctx.fillStyle = 'rgba(15,23,42,0.88)';
    ctx.strokeStyle = w.color;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.font = '14px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(w.icon, 0, 1);
  }
  ctx.restore();
}

export function drawPrincessEvaSprite(ctx, cx, cy, size = 46, opts = {}) {
  const caged = Boolean(opts.caged);
  const timeSec = opts.timeSec || 0;
  const s = size * 0.44;
  ctx.save();
  ctx.translate(cx, cy + (caged ? 0 : Math.abs(Math.sin(timeSec * 5)) * -4));

  // Royal gown
  ctx.fillStyle = '#ec4899';
  ctx.beginPath();
  ctx.moveTo(-s * 0.42, s * 0.12);
  ctx.lineTo(s * 0.42, s * 0.12);
  ctx.lineTo(s * 0.68, s * 0.96);
  ctx.lineTo(-s * 0.68, s * 0.96);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#fbcfe8';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Mint-green rabbit ears
  for (const [ex, tilt] of [[-0.22, -0.22], [0.22, 0.22]]) {
    ctx.save();
    ctx.translate(ex * s, -s * 0.56);
    ctx.rotate(tilt);
    ctx.fillStyle = '#6ee7b7';
    ctx.beginPath(); ctx.ellipse(0, -s * 0.44, s * 0.16, s * 0.48, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fbcfe8';
    ctx.beginPath(); ctx.ellipse(0, -s * 0.42, s * 0.08, s * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // Head
  ctx.fillStyle = '#6ee7b7';
  ctx.beginPath(); ctx.ellipse(0, -s * 0.26, s * 0.42, s * 0.38, 0, 0, Math.PI * 2); ctx.fill();
  // Eyes & smile
  ctx.fillStyle = '#0f172a';
  ctx.beginPath(); ctx.arc(-s * 0.14, -s * 0.28, s * 0.065, 0, Math.PI * 2); ctx.arc(s * 0.14, -s * 0.28, s * 0.065, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ec4899';
  ctx.beginPath(); ctx.arc(0, -s * 0.18, s * 0.06, 0, Math.PI * 2); ctx.fill();

  // Golden crown
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.moveTo(-s * 0.24, -s * 0.58);
  ctx.lineTo(-s * 0.28, -s * 0.88);
  ctx.lineTo(-s * 0.08, -s * 0.72);
  ctx.lineTo(0, -s * 0.94);
  ctx.lineTo(s * 0.08, -s * 0.72);
  ctx.lineTo(s * 0.28, -s * 0.88);
  ctx.lineTo(s * 0.24, -s * 0.58);
  ctx.closePath();
  ctx.fill();

  // Holographic laser cage bars while Devan still lives!
  if (caged) {
    ctx.strokeStyle = `rgba(248, 113, 113, ${(0.7 + Math.sin(timeSec * 12) * 0.25).toFixed(2)})`;
    ctx.lineWidth = 3;
    ctx.strokeRect(-s * 0.85, -s * 1.12, s * 1.7, s * 2.18);
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * s * 0.32, -s * 1.12);
      ctx.lineTo(i * s * 0.32, s * 1.06);
      ctx.stroke();
    }
  } else {
    // Floating rescue hearts!
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('💖', -s * 0.5, -s * 1.05 - Math.abs(Math.sin(timeSec * 4)) * 6);
    ctx.fillText('💖', s * 0.52, -s * 1.12 - Math.abs(Math.cos(timeSec * 4)) * 6);
  }

  ctx.restore();
}

export function renderMiniRabbitCanvas(canvas, charId) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawRabbitSprite(ctx, charId, canvas.width * 0.5, canvas.height * 0.58, Math.min(canvas.width, canvas.height) * 0.85, { facing: 1, animTime: 0.4 });
}
