// Original procedural Canvas 2D portraits for all 16 heroes and crests for all 4 factions.
// Inspired-by designs drawn completely in code per REFERENCES.md.

import { getFaction } from '../data/factions.js';

function drawRoundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function drawFactionCrest(ctx, factionId, x, y, size) {
  const fac = getFaction(factionId);
  ctx.save();
  ctx.translate(x, y);
  const s = size / 2;

  // Shield silhouette
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.92);
  ctx.lineTo(s * 0.82, -s * 0.58);
  ctx.lineTo(s * 0.72, s * 0.25);
  ctx.quadraticCurveTo(s * 0.45, s * 0.75, 0, s * 0.96);
  ctx.quadraticCurveTo(-s * 0.45, s * 0.75, -s * 0.72, s * 0.25);
  ctx.lineTo(-s * 0.82, -s * 0.58);
  ctx.closePath();

  const grad = ctx.createLinearGradient(0, -s, 0, s);
  grad.addColorStop(0, fac.primary);
  grad.addColorStop(1, '#111827');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = Math.max(2, size * 0.065);
  ctx.strokeStyle = fac.secondary;
  ctx.stroke();

  // Emblem
  ctx.fillStyle = fac.secondary;
  ctx.strokeStyle = fac.secondary;
  if (factionId === 'ohana') {
    // 5-petal hibiscus flower
    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / 5 - Math.PI / 2);
      ctx.fillStyle = '#ff6b8b';
      ctx.beginPath();
      ctx.ellipse(0, -s * 0.28, s * 0.2, s * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.14, 0, Math.PI * 2);
    ctx.fill();
  } else if (factionId === 'experiments') {
    // Plasma pod / ear silhouette
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.ellipse(-s * 0.26, -s * 0.16, s * 0.14, s * 0.34, -0.45, 0, Math.PI * 2);
    ctx.ellipse(s * 0.26, -s * 0.16, s * 0.14, s * 0.34, 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.arc(0, s * 0.1, s * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e1b4b';
    ctx.beginPath();
    ctx.arc(0, s * 0.1, s * 0.13, 0, Math.PI * 2);
    ctx.fill();
  } else if (factionId === 'federation') {
    // Orbital star ring
    ctx.lineWidth = Math.max(1.5, size * 0.06);
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.5, s * 0.2, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.45);
    ctx.lineTo(s * 0.14, -s * 0.1);
    ctx.lineTo(s * 0.45, 0);
    ctx.lineTo(s * 0.14, s * 0.1);
    ctx.lineTo(0, s * 0.45);
    ctx.lineTo(-s * 0.14, s * 0.1);
    ctx.lineTo(-s * 0.45, 0);
    ctx.lineTo(-s * 0.14, -s * 0.1);
    ctx.closePath();
    ctx.fill();
  } else {
    // Hämsterviel lightning crown / gear
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.moveTo(-s * 0.42, s * 0.28);
    ctx.lineTo(-s * 0.35, -s * 0.28);
    ctx.lineTo(-s * 0.12, 0);
    ctx.lineTo(0, -s * 0.4);
    ctx.lineTo(s * 0.12, 0);
    ctx.lineTo(s * 0.35, -s * 0.28);
    ctx.lineTo(s * 0.42, s * 0.28);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

const PORTRAIT_THEMES = {
  lilo:         { bg1: '#15803d', bg2: '#38bdf8', skin: '#c98a5f', hair: '#1c1917', shirt: '#dc2626', style: 'humanGirl' },
  nani:         { bg1: '#0369a1', bg2: '#f59e0b', skin: '#c98a5f', hair: '#292524', shirt: '#16a34a', style: 'humanWoman' },
  david:        { bg1: '#0ea5e9', bg2: '#0f766e', skin: '#c68652', hair: '#1c1917', shirt: '#eab308', style: 'humanMan' },
  cobraBubbles: { bg1: '#334155', bg2: '#0f172a', skin: '#6b4226', hair: '#09090b', shirt: '#111827', style: 'shadesMan' },
  stitch626:    { bg1: '#4c1d95', bg2: '#2563eb', fur: '#2563eb', innerEar: '#f472b6', nose: '#1e1b4b', style: 'alienEars' },
  jumba:        { bg1: '#581c87', bg2: '#ea580c', skin: '#b4537c', hair: '#27272a', shirt: '#f97316', style: 'fourEyes' },
  angel624:     { bg1: '#be185d', bg2: '#a855f7', fur: '#f472b6', innerEar: '#fdf2f8', nose: '#9d174d', style: 'alienAntenna' },
  reuben625:    { bg1: '#d97706', bg2: '#7c2d12', fur: '#f59e0b', innerEar: '#fef08a', nose: '#78350f', style: 'alienEars' },
  councilwoman: { bg1: '#1d4ed8', bg2: '#0f172a', skin: '#94a3b8', hair: '#e2e8f0', shirt: '#f8fafc', style: 'tallAlien' },
  pleakley:     { bg1: '#0284c7', bg2: '#15803d', skin: '#a3b13b', hair: '#365314', shirt: '#e2e8f0', style: 'cyclops' },
  gantu:        { bg1: '#1e3a8a', bg2: '#0f172a', skin: '#475569', hair: '#1e293b', shirt: '#cbd5e1', style: 'bruiser' },
  commander608: { bg1: '#1e40af', bg2: '#ea580c', fur: '#ea580c', innerEar: '#fed7aa', nose: '#7c2d12', style: 'koalaAlien' },
  hamsterviel:  { bg1: '#991b1b', bg2: '#1f2937', fur: '#f8fafc', innerEar: '#fca5a5', shirt: '#dc2626', style: 'hamster' },
  leroy:        { bg1: '#7f1d1d', bg2: '#450a0a', fur: '#dc2626', innerEar: '#fecaca', nose: '#450a0a', style: 'alienEarsAngry' },
  mertle:       { bg1: '#b91c1c', bg2: '#f59e0b', skin: '#f3d0b5', hair: '#ea580c', shirt: '#ec4899', style: 'glassesGirl' },
  cyberHamster: { bg1: '#374151', bg2: '#991b1b', fur: '#cbd5e1', innerEar: '#ef4444', shirt: '#111827', style: 'cyberHamster' },
};

export function drawHeroPortrait(ctx, key, x, y, size) {
  const th = PORTRAIT_THEMES[key] || PORTRAIT_THEMES.stitch626;
  ctx.save();
  drawRoundRect(ctx, x, y, size, size, size * 0.16);
  ctx.clip();

  // Backdrop gradient
  const grad = ctx.createLinearGradient(x, y, x + size, y + size);
  grad.addColorStop(0, th.bg1);
  grad.addColorStop(1, th.bg2);
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, size, size);

  const cx = x + size * 0.5;
  const cy = y + size * 0.56;
  const r = size * 0.28;

  // Shoulders
  ctx.fillStyle = th.shirt || '#334155';
  ctx.beginPath();
  ctx.ellipse(cx, y + size * 0.98, size * 0.44, size * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();

  const st = th.style;
  if (st === 'alienEars' || st === 'alienEarsAngry' || st === 'alienAntenna' || st === 'koalaAlien') {
    // Big floppy ears
    const earTilt = st === 'alienEarsAngry' ? -0.9 : (st === 'koalaAlien' ? 0.2 : -0.55);
    const earW = st === 'koalaAlien' ? r * 0.65 : r * 0.48;
    const earH = st === 'koalaAlien' ? r * 0.72 : r * 1.15;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(cx + side * r * 0.9, cy - r * 0.35);
      ctx.rotate(side * earTilt);
      ctx.fillStyle = th.fur;
      ctx.beginPath();
      ctx.ellipse(0, -earH * 0.3, earW, earH, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = th.innerEar;
      ctx.beginPath();
      ctx.ellipse(0, -earH * 0.28, earW * 0.55, earH * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    if (st === 'alienAntenna') {
      ctx.strokeStyle = th.fur;
      ctx.lineWidth = Math.max(2, size * 0.05);
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.25, cy - r * 0.8);
      ctx.quadraticCurveTo(cx - r * 0.9, cy - r * 1.65, cx - r * 0.4, cy - r * 1.35);
      ctx.moveTo(cx + r * 0.25, cy - r * 0.8);
      ctx.quadraticCurveTo(cx + r * 0.9, cy - r * 1.65, cx + r * 0.4, cy - r * 1.35);
      ctx.stroke();
    }
    // Head
    ctx.fillStyle = th.fur;
    ctx.beginPath();
    ctx.ellipse(cx, cy, r * 1.05, r * 0.88, 0, 0, Math.PI * 2);
    ctx.fill();
    // Eyes
    for (const side of [-1, 1]) {
      ctx.fillStyle = st === 'alienEarsAngry' ? '#111' : '#0f172a';
      ctx.beginPath();
      ctx.ellipse(cx + side * r * 0.42, cy - r * 0.06, r * 0.24, r * 0.3, side * 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = st === 'alienEarsAngry' ? '#fef08a' : '#fff';
      ctx.beginPath();
      ctx.arc(cx + side * r * 0.38, cy - r * 0.16, r * 0.08, 0, Math.PI * 2);
      ctx.fill();
    }
    // Big nose
    ctx.fillStyle = th.nose;
    ctx.beginPath();
    ctx.ellipse(cx, cy + r * 0.2, r * 0.24, r * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
    // Grin
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = Math.max(1.5, size * 0.03);
    ctx.beginPath();
    ctx.arc(cx, cy + r * 0.36, r * 0.45, 0.2, Math.PI - 0.2);
    ctx.stroke();
  } else if (st === 'hamster' || st === 'cyberHamster') {
    // Round hamster ears
    for (const side of [-1, 1]) {
      ctx.fillStyle = th.fur;
      ctx.beginPath();
      ctx.arc(cx + side * r * 0.68, cy - r * 0.72, r * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = th.innerEar;
      ctx.beginPath();
      ctx.arc(cx + side * r * 0.68, cy - r * 0.72, r * 0.18, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = th.fur;
    ctx.beginPath();
    ctx.ellipse(cx, cy, r * 0.96, r * 0.92, 0, 0, Math.PI * 2);
    ctx.fill();
    // Eyes (cyber visor for cyberHamster)
    if (st === 'cyberHamster') {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(cx - r * 0.7, cy - r * 0.28, r * 1.4, r * 0.34);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(cx - r * 0.56, cy - r * 0.18, r * 1.12, r * 0.12);
    } else {
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#111827';
        ctx.beginPath();
        ctx.arc(cx + side * r * 0.35, cy - r * 0.12, r * 0.13, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Pink nose + cheeks
    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.ellipse(cx, cy + r * 0.18, r * 0.18, r * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
    // Cape collar
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.9, y + size * 0.85);
    ctx.lineTo(cx, y + size * 0.96);
    ctx.lineTo(cx + r * 0.9, y + size * 0.85);
    ctx.lineTo(cx + r * 1.05, y + size);
    ctx.lineTo(cx - r * 1.05, y + size);
    ctx.closePath();
    ctx.fill();
  } else if (st === 'fourEyes') {
    ctx.fillStyle = th.skin;
    ctx.beginPath();
    ctx.ellipse(cx, cy, r * 1.02, r * 0.95, 0, 0, Math.PI * 2);
    ctx.fill();
    // Four eyes
    for (const [ex, ey] of [[-0.42, -0.18], [0.42, -0.18], [-0.26, 0.08], [0.26, 0.08]]) {
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(cx + ex * r, cy + ey * r, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111';
      ctx.beginPath();
      ctx.arc(cx + ex * r, cy + ey * r, r * 0.06, 0, Math.PI * 2);
      ctx.fill();
    }
    // Big goofy smile
    ctx.strokeStyle = '#3b0764';
    ctx.lineWidth = Math.max(2, size * 0.03);
    ctx.beginPath();
    ctx.arc(cx, cy + r * 0.3, r * 0.42, 0.1, Math.PI - 0.1);
    ctx.stroke();
  } else if (st === 'cyclops') {
    // Antennae
    ctx.strokeStyle = th.skin;
    ctx.lineWidth = Math.max(2, size * 0.04);
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.3, cy - r * 0.7);
    ctx.lineTo(cx - r * 0.55, cy - r * 1.3);
    ctx.moveTo(cx + r * 0.3, cy - r * 0.7);
    ctx.lineTo(cx + r * 0.55, cy - r * 1.3);
    ctx.stroke();
    ctx.fillStyle = th.skin;
    ctx.beginPath();
    ctx.ellipse(cx, cy, r * 0.76, r * 0.95, 0, 0, Math.PI * 2);
    ctx.fill();
    // One big eye
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.1, r * 0.38, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#14532d';
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.1, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
  } else if (st === 'bruiser') {
    ctx.fillStyle = th.skin;
    ctx.beginPath();
    ctx.ellipse(cx, cy - r * 0.05, r * 0.95, r * 1.05, 0, 0, Math.PI * 2);
    ctx.fill();
    // Stern brow
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(cx - r * 0.65, cy - r * 0.3, r * 1.3, r * 0.16);
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(cx + side * r * 0.35, cy - r * 0.04, r * 0.13, 0, Math.PI * 2);
      ctx.fill();
    }
    // Wide jaw
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.ellipse(cx, cy + r * 0.45, r * 0.55, r * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (st === 'tallAlien') {
    ctx.fillStyle = th.hair;
    ctx.beginPath();
    ctx.ellipse(cx, cy - r * 0.3, r * 0.95, r * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = th.skin;
    ctx.beginPath();
    ctx.ellipse(cx, cy + r * 0.04, r * 0.72, r * 0.9, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.ellipse(cx + side * r * 0.28, cy - r * 0.04, r * 0.13, r * 0.18, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Tiara
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.56, r * 0.18, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Human heroes (Lilo, Nani, David, Cobra Bubbles, Mertle)
    ctx.fillStyle = th.hair;
    ctx.beginPath();
    ctx.ellipse(cx, cy - r * 0.1, r * 1.0, r * 1.08, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = th.skin;
    ctx.beginPath();
    ctx.ellipse(cx, cy + r * 0.02, r * 0.78, r * 0.86, 0, 0, Math.PI * 2);
    ctx.fill();
    // Hair fringe
    ctx.fillStyle = th.hair;
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.3, r * 0.78, Math.PI, Math.PI * 2);
    ctx.fill();

    if (st === 'shadesMan') {
      ctx.fillStyle = '#09090b';
      ctx.fillRect(cx - r * 0.62, cy - r * 0.18, r * 0.52, r * 0.28);
      ctx.fillRect(cx + r * 0.1, cy - r * 0.18, r * 0.52, r * 0.28);
      ctx.fillRect(cx - r * 0.12, cy - r * 0.12, r * 0.24, r * 0.08);
    } else if (st === 'glassesGirl') {
      ctx.strokeStyle = '#7c2d12';
      ctx.lineWidth = Math.max(1.5, size * 0.035);
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.arc(cx + side * r * 0.3, cy - r * 0.04, r * 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#111';
        ctx.beginPath();
        ctx.arc(cx + side * r * 0.3, cy - r * 0.04, r * 0.08, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#1c1917';
        ctx.beginPath();
        ctx.arc(cx + side * r * 0.3, cy - r * 0.04, r * 0.11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(cx + side * r * 0.27, cy - r * 0.08, r * 0.04, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Smile
    ctx.strokeStyle = st === 'shadesMan' ? '#292524' : '#7f1d1d';
    ctx.lineWidth = Math.max(1.5, size * 0.03);
    ctx.beginPath();
    if (st === 'shadesMan') {
      ctx.moveTo(cx - r * 0.25, cy + r * 0.36);
      ctx.lineTo(cx + r * 0.25, cy + r * 0.36);
    } else {
      ctx.arc(cx, cy + r * 0.26, r * 0.28, 0.2, Math.PI - 0.2);
    }
    ctx.stroke();

    // Hibiscus hair flower for Lilo
    if (key === 'lilo') {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(cx + r * 0.62, cy - r * 0.56, r * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(cx + r * 0.62, cy - r * 0.56, r * 0.08, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Soft gold frame inner glow
  ctx.strokeStyle = 'rgba(255,245,200,0.35)';
  ctx.lineWidth = Math.max(1.5, size * 0.04);
  drawRoundRect(ctx, x + 1, y + 1, size - 2, size - 2, size * 0.16);
  ctx.stroke();

  ctx.restore();
}

export function renderMiniPortraitCanvas(canvas, portraitKey) {
  if (!canvas) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = canvas.width || 64;
  const h = canvas.height || 64;
  if (canvas.dataset.portrait !== portraitKey) {
    canvas.dataset.portrait = portraitKey;
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);
    drawHeroPortrait(ctx, portraitKey, 0, 0, Math.min(w, h));
    ctx.restore();
  }
  void dpr;
}

export function renderMiniCrestCanvas(canvas, factionId) {
  if (!canvas) return;
  const w = canvas.width || 64;
  const h = canvas.height || 64;
  if (canvas.dataset.crest !== factionId) {
    canvas.dataset.crest = factionId;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    drawFactionCrest(ctx, factionId, w / 2, h / 2, Math.min(w, h) * 0.9);
  }
}
