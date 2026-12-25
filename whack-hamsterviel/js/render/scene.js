import { OCCUPANTS } from '../engine/world.js';

const KEY_HINTS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPalm(ctx, x, y, scale, flip, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip ? -scale : scale, scale);
  const sway = Math.sin(t * 1.1 + x * 0.01) * 0.05;

  // Trunk
  ctx.strokeStyle = '#7c4a21';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(18, -70, 8, -145);
  ctx.stroke();

  ctx.strokeStyle = '#a1622e';
  ctx.lineWidth = 5;
  for (let i = 1; i <= 5; i++) {
    const py = -i * 24;
    ctx.beginPath();
    ctx.moveTo(2 + i * 1.2, py);
    ctx.lineTo(15 + i * 1.1, py + 4);
    ctx.stroke();
  }

  ctx.translate(8, -145);
  ctx.rotate(sway);

  const fronds = [-2.5, -1.85, -1.1, -0.35, 0.35, 1.0];
  fronds.forEach((ang, i) => {
    ctx.save();
    ctx.rotate(ang);
    ctx.fillStyle = i % 2 === 0 ? '#15803d' : '#22c55e';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(36, -16, 76, 6);
    ctx.quadraticCurveTo(34, 8, 0, 0);
    ctx.fill();
    ctx.restore();
  });

  // Coconuts
  ctx.fillStyle = '#5c3415';
  ctx.beginPath();
  ctx.arc(-5, 6, 6, 0, Math.PI * 2);
  ctx.arc(6, 7, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBeachBackground(ctx, w, h, t, world) {
  const horizonY = Math.max(82, Math.min(148, h * 0.2));

  // Sky gradient (shifts warm gold/magenta during Fever!)
  const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
  if (world.feverActive) {
    sky.addColorStop(0, '#c026d3');
    sky.addColorStop(0.55, '#f97316');
    sky.addColorStop(1, '#fde047');
  } else if (world.freezeTimer > 0) {
    sky.addColorStop(0, '#0284c7');
    sky.addColorStop(0.6, '#38bdf8');
    sky.addColorStop(1, '#bae6fd');
  } else {
    sky.addColorStop(0, '#0ea5e9');
    sky.addColorStop(0.55, '#38bdf8');
    sky.addColorStop(1, '#fef08a');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, horizonY + 12);

  // Tropical sun
  const sunX = w * 0.8;
  const sunY = horizonY * 0.48;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, 92);
  sunGlow.addColorStop(0, world.freezeTimer > 0 ? 'rgba(224,242,254,0.95)' : 'rgba(254,249,195,0.95)');
  sunGlow.addColorStop(0.45, world.feverActive ? 'rgba(253,224,71,0.45)' : 'rgba(253,224,71,0.32)');
  sunGlow.addColorStop(1, 'rgba(253,224,71,0)');
  ctx.fillStyle = sunGlow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 92, 0, Math.PI * 2);
  ctx.fill();

  // Clouds
  ctx.fillStyle = 'rgba(255,255,255,0.68)';
  for (let i = 0; i < 4; i++) {
    const cx = ((w * (0.14 + i * 0.25) + t * (9 + i * 2)) % (w + 160)) - 80;
    const cy = horizonY * (0.28 + (i % 2) * 0.22);
    ctx.beginPath();
    ctx.ellipse(cx, cy, 38, 12, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 18, cy + 3, 22, 10, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 20, cy + 3, 24, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ocean strip
  const seaTop = horizonY - 4;
  const seaBot = horizonY + 34;
  const seaGrad = ctx.createLinearGradient(0, seaTop, 0, seaBot);
  if (world.feverActive) {
    seaGrad.addColorStop(0, '#7c3aed');
    seaGrad.addColorStop(1, '#0891b2');
  } else {
    seaGrad.addColorStop(0, '#0284c7');
    seaGrad.addColorStop(1, '#06b6d4');
  }
  ctx.fillStyle = seaGrad;
  ctx.fillRect(0, seaTop, w, seaBot - seaTop);

  // Sparkling water ripples
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 10; i++) {
    const rx = (i * 137 + t * 28) % (w + 60) - 30;
    const ry = seaTop + 8 + (i % 3) * 8;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + 26, ry);
    ctx.stroke();
  }

  // Gentle foam wave line
  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.beginPath();
  ctx.moveTo(0, seaBot);
  for (let x = 0; x <= w; x += 28) {
    const wy = seaBot - 4 + Math.sin(x * 0.025 + t * 2.2) * 3.5;
    ctx.lineTo(x, wy);
  }
  ctx.lineTo(w, seaBot + 14);
  ctx.lineTo(0, seaBot + 14);
  ctx.closePath();
  ctx.fill();

  // Warm beach sand meadow
  const sandGrad = ctx.createLinearGradient(0, seaBot - 2, 0, h);
  if (world.feverActive) {
    sandGrad.addColorStop(0, '#fde68a');
    sandGrad.addColorStop(0.5, '#fbbf24');
    sandGrad.addColorStop(1, '#f59e0b');
  } else if (world.freezeTimer > 0) {
    sandGrad.addColorStop(0, '#e0f2fe');
    sandGrad.addColorStop(0.5, '#f0f9ff');
    sandGrad.addColorStop(1, '#bae6fd');
  } else {
    sandGrad.addColorStop(0, '#fef08a');
    sandGrad.addColorStop(0.42, '#fcd34d');
    sandGrad.addColorStop(1, '#d97706');
  }
  ctx.fillStyle = sandGrad;
  ctx.fillRect(0, seaBot - 2, w, h - seaBot + 2);

  // Grass tuft rim bordering the beach playfield
  ctx.fillStyle = world.freezeTimer > 0 ? 'rgba(56,189,248,0.22)' : 'rgba(22,163,74,0.16)';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.56, w * 0.48, h * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();

  // Decorative seashells / pebbles / hibiscus dots outside burrows
  ctx.save();
  for (let i = 0; i < 14; i++) {
    const px = ((i * 193) % Math.max(100, w - 60)) + 30;
    const py = seaBot + 36 + ((i * 127) % Math.max(100, h - seaBot - 60));
    if (px > w * 0.14 && px < w * 0.86 && py > h * 0.22 && py < h * 0.88) continue;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(244,114,182,0.55)' : 'rgba(255,251,235,0.55)';
    ctx.beginPath();
    ctx.ellipse(px, py, 7, 4, (i % 4) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Swaying palms at top corners
  const palmScale = Math.max(0.55, Math.min(0.95, w / 950));
  drawPalm(ctx, 26, seaBot + 24, palmScale, false, t);
  drawPalm(ctx, w - 26, seaBot + 24, palmScale, true, t + 1.4);
}

function drawHamsterBody(ctx, r, { golden = false, armored = false, cracked = false, bonked = false, wobble = 0 }) {
  const wobbleAng = Math.sin(wobble * 24) * 0.18 * wobble;
  ctx.rotate(wobbleAng);

  // Red/gold villain cape behind shoulders
  ctx.fillStyle = golden ? '#b45309' : '#dc2626';
  ctx.beginPath();
  ctx.moveTo(-r * 0.86, r * 0.55);
  ctx.quadraticCurveTo(-r * 0.92, -r * 0.15, -r * 0.42, -r * 0.34);
  ctx.lineTo(r * 0.42, -r * 0.34);
  ctx.quadraticCurveTo(r * 0.92, -r * 0.15, r * 0.86, r * 0.55);
  ctx.closePath();
  ctx.fill();

  // Tall hamster ears
  const earColor = golden ? '#facc15' : '#f8fafc';
  const earInner = golden ? '#fef08a' : '#fda4af';
  [-1, 1].forEach((s) => {
    ctx.fillStyle = earColor;
    ctx.strokeStyle = golden ? '#a16207' : '#334155';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(s * r * 0.48, -r * 0.92, r * 0.24, r * 0.36, s * 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = earInner;
    ctx.beginPath();
    ctx.ellipse(s * r * 0.48, -r * 0.9, r * 0.13, r * 0.22, s * 0.18, 0, Math.PI * 2);
    ctx.fill();
  });

  // Head + torso
  const bodyGrad = ctx.createRadialGradient(-r * 0.2, -r * 0.45, r * 0.1, 0, -r * 0.15, r * 0.98);
  if (golden) {
    bodyGrad.addColorStop(0, '#fef9c3');
    bodyGrad.addColorStop(0.55, '#facc15');
    bodyGrad.addColorStop(1, '#ca8a04');
  } else {
    bodyGrad.addColorStop(0, '#ffffff');
    bodyGrad.addColorStop(0.7, '#f1f5f9');
    bodyGrad.addColorStop(1, '#cbd5e1');
  }
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = golden ? '#92400e' : '#334155';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.15, r * 0.68, r * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Fluffy cheeks
  ctx.fillStyle = golden ? 'rgba(254,240,138,0.85)' : 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.34, -r * 0.04, r * 0.28, r * 0.22, 0, 0, Math.PI * 2);
  ctx.ellipse(r * 0.34, -r * 0.04, r * 0.28, r * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes
  if (bonked) {
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 3;
    [-r * 0.22, r * 0.22].forEach((ex) => {
      ctx.beginPath();
      ctx.moveTo(ex - 7, -r * 0.34 - 6);
      ctx.lineTo(ex + 7, -r * 0.34 + 6);
      ctx.moveTo(ex + 7, -r * 0.34 - 6);
      ctx.lineTo(ex - 7, -r * 0.34 + 6);
      ctx.stroke();
    });
  } else {
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(-r * 0.22, -r * 0.34, r * 0.11, 0, Math.PI * 2);
    ctx.arc(r * 0.22, -r * 0.34, r * 0.11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = golden ? '#fef08a' : '#ef4444';
    ctx.beginPath();
    ctx.arc(-r * 0.22, -r * 0.34, r * 0.045, 0, Math.PI * 2);
    ctx.arc(r * 0.22, -r * 0.34, r * 0.045, 0, Math.PI * 2);
    ctx.fill();

    // Angry brows
    ctx.strokeStyle = golden ? '#78350f' : '#1e293b';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r * 0.4, -r * 0.52);
    ctx.lineTo(-r * 0.08, -r * 0.4);
    ctx.moveTo(r * 0.4, -r * 0.52);
    ctx.lineTo(r * 0.08, -r * 0.4);
    ctx.stroke();
  }

  // Pink nose
  ctx.fillStyle = '#f43f5e';
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.16, r * 0.11, r * 0.08, 0, 0, Math.PI * 2);
  ctx.fill();

  // Grumpy mouth + buck teeth
  ctx.fillStyle = '#7f1d1d';
  ctx.beginPath();
  ctx.roundRect(-r * 0.2, -r * 0.02, r * 0.4, r * 0.18, 6);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-r * 0.11, -r * 0.02, r * 0.095, r * 0.11);
  ctx.fillRect(r * 0.015, -r * 0.02, r * 0.095, r * 0.11);

  // Golden crown
  if (golden) {
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.34, -r * 0.72);
    ctx.lineTo(-r * 0.4, -r * 1.12);
    ctx.lineTo(-r * 0.14, -r * 0.9);
    ctx.lineTo(0, -r * 1.2);
    ctx.lineTo(r * 0.14, -r * 0.9);
    ctx.lineTo(r * 0.4, -r * 1.12);
    ctx.lineTo(r * 0.34, -r * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Steel helmet for Armored Hämsterviel
  if (armored) {
    const helmGrad = ctx.createLinearGradient(-r * 0.7, -r * 1.1, r * 0.7, -r * 0.3);
    helmGrad.addColorStop(0, '#e2e8f0');
    helmGrad.addColorStop(0.45, '#94a3b8');
    helmGrad.addColorStop(1, '#334155');
    ctx.fillStyle = helmGrad;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, -r * 0.44, r * 0.68, Math.PI, 0, false);
    ctx.lineTo(r * 0.74, -r * 0.36);
    ctx.quadraticCurveTo(0, -r * 0.24, -r * 0.74, -r * 0.36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing cyan visor crest
    ctx.fillStyle = cracked ? '#fb923c' : '#38bdf8';
    ctx.beginPath();
    ctx.roundRect(-r * 0.14, -r * 1.0, r * 0.28, r * 0.34, 4);
    ctx.fill();

    // Rivets
    ctx.fillStyle = '#f8fafc';
    [-r * 0.46, r * 0.46].forEach((rx) => {
      ctx.beginPath();
      ctx.arc(rx, -r * 0.48, 3.2, 0, Math.PI * 2);
      ctx.fill();
    });

    if (cracked) {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-r * 0.26, -r * 0.98);
      ctx.lineTo(-r * 0.08, -r * 0.72);
      ctx.lineTo(-r * 0.24, -r * 0.56);
      ctx.lineTo(-r * 0.02, -r * 0.36);
      ctx.stroke();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }
}

function drawFreezeFlower(ctx, r, t) {
  ctx.save();
  ctx.translate(0, -r * 0.36);
  // Stem
  ctx.strokeStyle = '#0891b2';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(0, r * 0.3);
  ctx.lineTo(0, r * 0.95);
  ctx.stroke();

  // Pulsing frost halo
  const glow = ctx.createRadialGradient(0, 0, 8, 0, 0, r * 0.96);
  glow.addColorStop(0, 'rgba(186,230,253,0.9)');
  glow.addColorStop(1, 'rgba(56,189,248,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.96, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(t * 0.85);
  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 3);
    ctx.fillStyle = i % 2 === 0 ? '#67e8f9' : '#e0f2fe';
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.42, r * 0.22, r * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Center snowflake gem
  ctx.fillStyle = '#0ea5e9';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-r * 0.06, -r * 0.06, r * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShockwaveBot(ctx, r, t) {
  ctx.save();
  ctx.translate(0, -r * 0.34 + Math.sin(t * 6) * 3);

  // Orbiting electric halo
  ctx.strokeStyle = 'rgba(232,121,249,0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, r * 0.14, r * 0.84, r * 0.22, Math.sin(t * 4) * 0.15, 0, Math.PI * 2);
  ctx.stroke();

  // Antenna coil
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.52);
  ctx.lineTo(0, -r * 0.94);
  ctx.stroke();
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(0, -r * 0.98, r * 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Hover stem/thruster base emerging from burrow
  ctx.fillStyle = '#475569';
  drawRoundedRect(ctx, -r * 0.36, r * 0.32, r * 0.72, r * 0.58, 8);
  ctx.fill();
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.48, r * 0.24, r * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dome chassis
  const grad = ctx.createRadialGradient(-r * 0.2, -r * 0.2, 6, 0, 0, r * 0.68);
  grad.addColorStop(0, '#f5d0fe');
  grad.addColorStop(0.55, '#a855f7');
  grad.addColorStop(1, '#581c87');
  ctx.fillStyle = grad;
  ctx.strokeStyle = '#1e1b4b';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Visor + lightning bolt emblem
  ctx.fillStyle = '#0f172a';
  drawRoundedRect(ctx, -r * 0.4, -r * 0.22, r * 0.8, r * 0.34, 8);
  ctx.fill();

  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.moveTo(4, -r * 0.17);
  ctx.lineTo(-r * 0.12, r * 0.01);
  ctx.lineTo(0, r * 0.01);
  ctx.lineTo(-4, r * 0.11);
  ctx.lineTo(r * 0.14, -r * 0.03);
  ctx.lineTo(2, -r * 0.03);
  ctx.closePath();
  ctx.fill();

  // Tiny electric dots
  [-r * 0.24, r * 0.24].forEach((ex) => {
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(ex, -r * 0.05, r * 0.06, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

function drawStitch(ctx, r, wavePhase, bonked) {
  // Huge koala-alien ears
  [-1, 1].forEach((s) => {
    ctx.save();
    ctx.translate(s * r * 0.48, -r * 0.52);
    ctx.rotate(s * (-0.52 + Math.sin(wavePhase * 0.6) * 0.06));
    ctx.fillStyle = '#2563eb';
    ctx.strokeStyle = '#1e3a8a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.16, r * 0.24, r * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.14, r * 0.13, r * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Little blue shoulders tucked into burrow
  ctx.fillStyle = '#2563eb';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.42, r * 0.52, r * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();

  // Head
  ctx.fillStyle = '#3b82f6';
  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.16, r * 0.62, r * 0.58, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Light blue muzzle
  ctx.fillStyle = '#93c5fd';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.02, r * 0.36, r * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();

  // Big cute eyes
  ctx.fillStyle = '#dbeafe';
  ctx.beginPath();
  ctx.ellipse(-r * 0.22, -r * 0.24, r * 0.17, r * 0.2, -0.2, 0, Math.PI * 2);
  ctx.ellipse(r * 0.22, -r * 0.24, r * 0.17, r * 0.2, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = bonked ? '#ef4444' : '#0f172a';
  ctx.beginPath();
  ctx.arc(-r * 0.2, -r * 0.24, r * 0.11, 0, Math.PI * 2);
  ctx.arc(r * 0.2, -r * 0.24, r * 0.11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(-r * 0.23, -r * 0.29, r * 0.04, 0, Math.PI * 2);
  ctx.arc(r * 0.17, -r * 0.29, r * 0.04, 0, Math.PI * 2);
  ctx.fill();

  // Round nose
  ctx.fillStyle = '#1e3a8a';
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.06, r * 0.13, r * 0.09, 0, 0, Math.PI * 2);
  ctx.fill();

  // Waving paw
  ctx.save();
  ctx.translate(r * 0.6, r * 0.02);
  ctx.rotate(Math.sin(wavePhase) * 0.35 - 0.5);
  ctx.fillStyle = '#2563eb';
  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.18, r * 0.15, r * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawLilo(ctx, r, wavePhase, bonked) {
  // Hair backdrop
  ctx.fillStyle = '#1c1917';
  ctx.beginPath();
  ctx.arc(0, -r * 0.24, r * 0.64, Math.PI * 0.9, Math.PI * 2.1);
  ctx.lineTo(r * 0.66, r * 0.36);
  ctx.lineTo(-r * 0.66, r * 0.36);
  ctx.closePath();
  ctx.fill();

  // Red leaf dress shoulders
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.42, r * 0.56, r * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();

  // Face
  ctx.fillStyle = '#c68642';
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.16, r * 0.5, r * 0.52, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Bangs
  ctx.fillStyle = '#1c1917';
  ctx.beginPath();
  ctx.arc(0, -r * 0.34, r * 0.5, Math.PI, 0);
  ctx.fill();

  // Hibiscus flower in hair
  ctx.fillStyle = '#fb7185';
  ctx.beginPath();
  ctx.arc(r * 0.34, -r * 0.58, r * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(r * 0.34, -r * 0.58, r * 0.06, 0, Math.PI * 2);
  ctx.fill();

  // Eyes & smile
  ctx.fillStyle = bonked ? '#dc2626' : '#0f172a';
  ctx.beginPath();
  ctx.arc(-r * 0.18, -r * 0.16, r * 0.09, 0, Math.PI * 2);
  ctx.arc(r * 0.18, -r * 0.16, r * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7c2d12';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, -r * 0.02, r * 0.18, 0.15, Math.PI - 0.15);
  ctx.stroke();

  // Little wave hand
  ctx.save();
  ctx.translate(-r * 0.52, r * 0.1);
  ctx.rotate(Math.sin(wavePhase) * 0.3 + 0.4);
  ctx.fillStyle = '#c68642';
  ctx.beginPath();
  ctx.arc(0, -r * 0.18, r * 0.13, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawAngel(ctx, r, wavePhase, bonked) {
  // Long curled pink antennae
  [-1, 1].forEach((s) => {
    ctx.strokeStyle = '#db2777';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(s * r * 0.28, -r * 0.56);
    ctx.quadraticCurveTo(s * r * 0.72, -r * 0.98, s * r * 0.56, -r * 0.36 + Math.sin(wavePhase * 0.7) * 5);
    ctx.stroke();
  });

  // Pink shoulders tucked into burrow
  ctx.fillStyle = '#ec4899';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.42, r * 0.48, r * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();

  // Head
  ctx.fillStyle = '#f472b6';
  ctx.strokeStyle = '#9d174d';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.14, r * 0.58, r * 0.54, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Lighter snout
  ctx.fillStyle = '#fbcfe8';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.04, r * 0.34, r * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes
  ctx.fillStyle = bonked ? '#ef4444' : '#0f172a';
  ctx.beginPath();
  ctx.ellipse(-r * 0.21, -r * 0.22, r * 0.11, r * 0.14, 0, 0, Math.PI * 2);
  ctx.ellipse(r * 0.21, -r * 0.22, r * 0.11, r * 0.14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(-r * 0.24, -r * 0.27, r * 0.04, 0, Math.PI * 2);
  ctx.arc(r * 0.18, -r * 0.27, r * 0.04, 0, Math.PI * 2);
  ctx.fill();

  // Cute nose
  ctx.fillStyle = '#be185d';
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.04, r * 0.11, r * 0.08, 0, 0, Math.PI * 2);
  ctx.fill();

  // Small waving paw
  ctx.save();
  ctx.translate(r * 0.56, r * 0.04);
  ctx.rotate(Math.sin(wavePhase) * 0.32 - 0.5);
  ctx.fillStyle = '#f472b6';
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.16, r * 0.13, r * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBurrow(ctx, lay, hole, t, showKeyHint) {
  const { x, y, rx, ry, index } = lay;

  // Sand mound shadow & outer rim
  ctx.fillStyle = 'rgba(120,53,15,0.22)';
  ctx.beginPath();
  ctx.ellipse(x, y + 6, rx * 1.18, ry * 1.38, 0, 0, Math.PI * 2);
  ctx.fill();

  const moundGrad = ctx.createRadialGradient(x, y - 4, rx * 0.2, x, y + 4, rx * 1.16);
  moundGrad.addColorStop(0, '#fde68a');
  moundGrad.addColorStop(1, '#b45309');
  ctx.fillStyle = moundGrad;
  ctx.beginPath();
  ctx.ellipse(x, y, rx * 1.12, ry * 1.24, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dark inner pit
  const pitGrad = ctx.createRadialGradient(x, y + 4, 4, x, y, rx);
  pitGrad.addColorStop(0, '#1c0f08');
  pitGrad.addColorStop(1, '#451a03');
  ctx.fillStyle = pitGrad;
  ctx.beginPath();
  ctx.ellipse(x, y, rx * 0.94, ry * 0.92, 0, 0, Math.PI * 2);
  ctx.fill();

  // Clipped occupant emerging from the burrow
  if (hole.state !== 'empty' && hole.type) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - rx * 1.45, y - rx * 2.25, rx * 2.9, rx * 2.25);
    ctx.ellipse(x, y, rx * 0.94, ry * 0.92, 0, 0, Math.PI);
    ctx.clip();

    const charR = rx * 0.68;
    const popY = y + ry * 0.98 - hole.rise * (charR * 1.06);
    ctx.translate(x, popY);
    if (hole.state === 'bonked') {
      ctx.scale(1.18, 0.72);
    }

    if (hole.type === OCCUPANTS.HAMSTER) {
      drawHamsterBody(ctx, charR, { bonked: hole.state === 'bonked', wobble: hole.wobble });
    } else if (hole.type === OCCUPANTS.ARMORED) {
      drawHamsterBody(ctx, charR, { armored: true, cracked: hole.armorCracked, bonked: hole.state === 'bonked', wobble: hole.wobble });
    } else if (hole.type === OCCUPANTS.GOLDEN) {
      drawHamsterBody(ctx, charR, { golden: true, bonked: hole.state === 'bonked', wobble: hole.wobble });
    } else if (hole.type === OCCUPANTS.FREEZE) {
      drawFreezeFlower(ctx, charR, t);
    } else if (hole.type === OCCUPANTS.BOT) {
      drawShockwaveBot(ctx, charR, t);
    } else if (hole.type === OCCUPANTS.STITCH) {
      drawStitch(ctx, charR, hole.wavePhase, hole.state === 'bonked');
    } else if (hole.type === OCCUPANTS.LILO) {
      drawLilo(ctx, charR, hole.wavePhase, hole.state === 'bonked');
    } else if (hole.type === OCCUPANTS.ANGEL) {
      drawAngel(ctx, charR, hole.wavePhase, hole.state === 'bonked');
    }

    if (hole.flashTimer > 0) {
      ctx.globalAlpha = Math.min(0.6, hole.flashTimer * 2.5);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, -charR * 0.25, charR * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Front lip of the sand burrow so characters appear tucked inside
  const lipGrad = ctx.createLinearGradient(x, y, x, y + ry * 1.45);
  lipGrad.addColorStop(0, '#f59e0b');
  lipGrad.addColorStop(1, '#92400e');
  ctx.fillStyle = lipGrad;
  ctx.beginPath();
  ctx.ellipse(x, y + ry * 0.14, rx * 1.12, ry * 1.06, 0, 0.12, Math.PI - 0.12);
  ctx.ellipse(x, y + ry * 0.04, rx * 0.92, ry * 0.72, 0, Math.PI - 0.12, 0.12, true);
  ctx.closePath();
  ctx.fill();

  // Desktop keycap hint (1-9)
  if (showKeyHint) {
    ctx.save();
    ctx.fillStyle = 'rgba(15,23,42,0.52)';
    drawRoundedRect(ctx, x - 11, y + ry * 0.56, 22, 18, 5);
    ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.font = '700 11px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(KEY_HINTS[index], x, y + ry * 0.56 + 9.5);
    ctx.restore();
  }
}

function drawHammerface(ctx, hammer) {
  const p = Math.min(1, hammer.t / hammer.dur);
  // Quick slam down, brief bounce hold, snap back up
  let swing;
  if (p < 0.28) {
    swing = (p / 0.28) * 1.0;
  } else if (p < 0.52) {
    swing = 1.0 - Math.sin(((p - 0.28) / 0.24) * Math.PI) * 0.12;
  } else {
    swing = 1.0 - (p - 0.52) / 0.48;
  }
  const alpha = p > 0.72 ? Math.max(0, 1 - (p - 0.72) / 0.28) : 1;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(hammer.x + hammer.side * 68, hammer.y - 46);
  ctx.scale(hammer.side, 1);
  const angle = -1.05 + swing * 1.02;
  ctx.rotate(angle);

  // Hammerface (Experiment 033) wooden/teal cartoon body + giant T-head!
  ctx.fillStyle = '#0d9488';
  ctx.strokeStyle = '#115e59';
  ctx.lineWidth = 3;
  // Neck/body
  drawRoundedRect(ctx, -64, -10, 48, 22, 9);
  ctx.fill();
  ctx.stroke();

  // Giant hammer head
  const headColor = hammer.hitKind === 'golden' ? '#facc15' : hammer.hitKind === 'freeze' ? '#38bdf8' : hammer.hitKind === 'bot' ? '#c084fc' : '#14b8a6';
  ctx.fillStyle = headColor;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 3.2;
  drawRoundedRect(ctx, -84, -36, 30, 72, 10);
  ctx.fill();
  ctx.stroke();

  // Impact cheek highlights
  ctx.fillStyle = '#99f6e4';
  drawRoundedRect(ctx, -78, -28, 12, 18, 5);
  ctx.fill();

  // Cute fierce eyes on the side of the head
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(-66, -6, 4.2, 0, Math.PI * 2);
  ctx.arc(-66, 8, 4.2, 0, Math.PI * 2);
  ctx.fill();

  // Impact star burst at peak slam
  if (p >= 0.22 && p <= 0.48) {
    ctx.restore();
    ctx.save();
    ctx.translate(hammer.x, hammer.y - 26);
    ctx.strokeStyle = hammer.hitKind === 'clang' ? '#e2e8f0' : hammer.hitKind === 'friend' ? '#f87171' : '#fef08a';
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + p * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 14, Math.sin(a) * 14);
      ctx.lineTo(Math.cos(a) * 32, Math.sin(a) * 32);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  ctx.restore();
}

export function renderScene(ctx, world, t) {
  const w = world.viewW;
  const h = world.viewH;
  const showKeyHints = w >= 760;

  ctx.save();
  ctx.translate(world.shakeX, world.shakeY);

  drawBeachBackground(ctx, w, h, t, world);

  // Expanding shockwave / impact rings underneath burrows
  for (const ring of world.rings) {
    const a = Math.max(0, ring.life / ring.maxLife);
    ctx.save();
    ctx.globalAlpha = a * 0.85;
    ctx.strokeStyle = ring.color;
    ctx.lineWidth = ring.lineWidth * a;
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Draw 3x3 burrows in depth order (top row first)
  for (let i = 0; i < 9; i++) {
    drawBurrow(ctx, world.layout[i], world.holes[i], t, showKeyHints);
  }

  // Hammerface slam animations
  for (const hm of world.hammers) {
    drawHammerface(ctx, hm);
  }

  // Particles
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

  // Floating popups
  for (const pop of world.popups) {
    const a = Math.max(0, Math.min(1, (pop.life / pop.maxLife) * 1.4));
    const px = Math.max(76, Math.min(w - 76, pop.x));
    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = `900 ${Math.round(22 * pop.scale)}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(15,23,42,0.88)';
    ctx.strokeText(pop.text, px, pop.y);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, px, pop.y);
    ctx.restore();
  }

  ctx.restore();

  // Frost vignette during Freeze
  if (world.freezeTimer > 0) {
    const vig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.72);
    vig.addColorStop(0, 'rgba(56,189,248,0)');
    vig.addColorStop(1, `rgba(56,189,248,${0.32 + Math.sin(t * 8) * 0.06})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  }

  // Fever pulse vignette
  if (world.feverActive) {
    const vig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.32, w / 2, h / 2, Math.max(w, h) * 0.72);
    vig.addColorStop(0, 'rgba(250,204,21,0)');
    vig.addColorStop(1, `rgba(236,72,153,${0.26 + Math.sin(t * 14) * 0.08})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  }

  // Screen flash
  if (world.flashAlpha > 0 && world.flashColor) {
    ctx.save();
    ctx.globalAlpha = world.flashAlpha;
    ctx.fillStyle = world.flashColor;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
}
