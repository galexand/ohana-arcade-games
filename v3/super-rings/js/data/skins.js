export const SKINS = [
  {
    id: 'classic',
    unlockLevel: 1,
    labelKey: 'skin_classic',
    perkKey: 'perk_classic',
    ringTolBonus: 0.1,
    gravMult: 1.0,
    speedMult: 1.0,
    padMult: 1.0,
    magnetR: 0,
    dashCdMult: 1.0,
    scoreMult: 1.0,
    goldMult: 3,
    airJumps: 1,
    extraHearts: 0,
  },
  {
    id: 'beach',
    unlockLevel: 2,
    labelKey: 'skin_beach',
    perkKey: 'perk_beach',
    ringTolBonus: 0.05,
    gravMult: 0.86,
    speedMult: 1.02,
    padMult: 1.0,
    magnetR: 0,
    dashCdMult: 1.0,
    scoreMult: 1.0,
    goldMult: 3,
    airJumps: 1,
    extraHearts: 0,
  },
  {
    id: 'soccer',
    unlockLevel: 4,
    labelKey: 'skin_soccer',
    perkKey: 'perk_soccer',
    ringTolBonus: 0,
    gravMult: 1.0,
    speedMult: 1.14,
    padMult: 1.0,
    magnetR: 0,
    dashCdMult: 0.92,
    scoreMult: 1.0,
    goldMult: 3,
    airJumps: 1,
    extraHearts: 0,
  },
  {
    id: 'watermelon',
    unlockLevel: 6,
    labelKey: 'skin_watermelon',
    perkKey: 'perk_watermelon',
    ringTolBonus: 0,
    gravMult: 1.0,
    speedMult: 1.0,
    padMult: 1.15,
    magnetR: 0,
    dashCdMult: 1.0,
    scoreMult: 1.0,
    goldMult: 3,
    airJumps: 1,
    extraHearts: 0,
  },
  {
    id: 'planet',
    unlockLevel: 9,
    labelKey: 'skin_planet',
    perkKey: 'perk_planet',
    ringTolBonus: 0.08,
    gravMult: 1.0,
    speedMult: 1.0,
    padMult: 1.0,
    magnetR: 42,
    dashCdMult: 1.0,
    scoreMult: 1.0,
    goldMult: 3,
    airJumps: 1,
    extraHearts: 0,
  },
  {
    id: 'galaxy',
    unlockLevel: 12,
    labelKey: 'skin_galaxy',
    perkKey: 'perk_galaxy',
    ringTolBonus: 0.05,
    gravMult: 0.94,
    speedMult: 1.05,
    padMult: 1.0,
    magnetR: 18,
    dashCdMult: 0.72,
    scoreMult: 1.0,
    goldMult: 3,
    airJumps: 1,
    extraHearts: 0,
  },
  {
    id: 'gold',
    unlockLevel: 16,
    labelKey: 'skin_gold',
    perkKey: 'perk_gold',
    ringTolBonus: 0.05,
    gravMult: 1.0,
    speedMult: 1.04,
    padMult: 1.0,
    magnetR: 20,
    dashCdMult: 1.0,
    scoreMult: 1.25,
    goldMult: 4,
    airJumps: 1,
    extraHearts: 0,
  },
  {
    id: 'stitch',
    unlockLevel: 20,
    labelKey: 'skin_stitch',
    perkKey: 'perk_stitch',
    ringTolBonus: 0.08,
    gravMult: 0.95,
    speedMult: 1.08,
    padMult: 1.05,
    magnetR: 24,
    dashCdMult: 0.82,
    scoreMult: 1.1,
    goldMult: 3,
    airJumps: 2,
    extraHearts: 1,
  },
];

export const SKIN_MAP = Object.fromEntries(SKINS.map((s) => [s.id, s]));

export function getSkinDef(id) {
  return SKIN_MAP[id] || SKINS[0];
}

function hexToRgb(h) {
  const s = h.replace('#', '');
  return {
    r: parseInt(s.slice(0, 2), 16),
    g: parseInt(s.slice(2, 4), 16),
    b: parseInt(s.slice(4, 6), 16),
  };
}

export function mixColor(a, b, t) {
  const pa = hexToRgb(a);
  const pb = hexToRgb(b);
  const r = Math.round(pa.r + (pb.r - pa.r) * t);
  const g = Math.round(pa.g + (pb.g - pa.g) * t);
  const bl = Math.round(pa.b + (pb.b - pa.b) * t);
  return `rgb(${r},${g},${bl})`;
}

export function lighten(hex, amt) { return mixColor(hex, '#ffffff', amt); }
export function darken(hex, amt) { return mixColor(hex, '#000000', amt); }

function drawBallBase(ctx, r, baseColor) {
  const grad = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.14, 0, 0, r);
  grad.addColorStop(0, lighten(baseColor, 0.5));
  grad.addColorStop(0.58, baseColor);
  grad.addColorStop(1, darken(baseColor, 0.38));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
}

function ballHighlight(ctx, r) {
  ctx.fillStyle = 'rgba(255,255,255,0.58)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.32, -r * 0.38, r * 0.24, r * 0.14, -0.55, 0, Math.PI * 2);
  ctx.fill();
}

function drawPentagon(ctx, cx, cy, rr, rot) {
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = rot + (i * Math.PI * 2) / 5 - Math.PI / 2;
    const x = cx + Math.cos(a) * rr;
    const y = cy + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

export function drawSkin(ctx, id, r, spin = 0) {
  if (id === 'beach') {
    drawBallBase(ctx, r, '#f8fafc');
    const cols = ['#f43f5e', '#facc15', '#38bdf8'];
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = cols[i % 3];
      ctx.save();
      ctx.rotate(spin + (i * Math.PI) / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r, -0.26, 0.26);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    ballHighlight(ctx, r);
    return;
  }

  if (id === 'soccer') {
    drawBallBase(ctx, r, '#f1f5f9');
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = '#0f172a';
    for (let i = 0; i < 5; i++) {
      const ang = spin + (i * Math.PI * 2) / 5;
      drawPentagon(ctx, Math.cos(ang) * r * 0.45, Math.sin(ang) * r * 0.45, r * 0.24, ang);
    }
    drawPentagon(ctx, 0, 0, r * 0.22, spin);
    ctx.restore();
    ballHighlight(ctx, r);
    return;
  }

  if (id === 'watermelon') {
    drawBallBase(ctx, r, '#22c55e');
    ctx.strokeStyle = 'rgba(20, 83, 45, 0.6)';
    ctx.lineWidth = Math.max(1.5, r * 0.09);
    for (let i = 0; i < 7; i++) {
      ctx.save();
      ctx.rotate(spin + i * 0.45);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.22, r, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    ballHighlight(ctx, r);
    return;
  }

  if (id === 'planet') {
    drawBallBase(ctx, r, '#d97706');
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = 'rgba(120, 53, 15, 0.4)';
    ctx.lineWidth = r * 0.14;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(-r, i * r * 0.4);
      ctx.lineTo(r, i * r * 0.4 + 4);
      ctx.stroke();
    }
    ctx.restore();
    ctx.save();
    ctx.rotate(0.45);
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = Math.max(2, r * 0.13);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.55, r * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ballHighlight(ctx, r);
    return;
  }

  if (id === 'galaxy') {
    drawBallBase(ctx, r, '#31105c');
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();
    let seed = 99;
    const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    for (let i = 0; i < 24; i++) {
      const a = rnd() * Math.PI * 2 + spin * 0.3;
      const rr = rnd() * r;
      ctx.fillStyle = i % 5 === 0 ? '#f472b6' : `rgba(255,255,255,${0.35 + rnd() * 0.65})`;
      ctx.fillRect(Math.cos(a) * rr, Math.sin(a) * rr, 1.8, 1.8);
    }
    ctx.restore();
    ballHighlight(ctx, r);
    return;
  }

  if (id === 'gold') {
    drawBallBase(ctx, r, '#facc15');
    ctx.strokeStyle = 'rgba(254, 249, 195, 0.72)';
    ctx.lineWidth = Math.max(1.5, r * 0.06);
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.rotate(spin + i * 1.05);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.88, r, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    ballHighlight(ctx, r);
    return;
  }

  if (id === 'stitch') {
    drawBallBase(ctx, r, '#3b82f6');
    ctx.save();
    ctx.rotate(spin * 0.12);
    ctx.fillStyle = '#0ea5e9';
    ctx.beginPath();
    ctx.ellipse(-r * 0.82, -r * 0.32, r * 0.44, r * 0.2, -0.5, 0, Math.PI * 2);
    ctx.ellipse(r * 0.82, -r * 0.32, r * 0.44, r * 0.2, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.ellipse(-r * 0.28, -r * 0.06, r * 0.23, r * 0.27, 0, 0, Math.PI * 2);
    ctx.ellipse(r * 0.28, -r * 0.06, r * 0.23, r * 0.27, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(-r * 0.26, 0, r * 0.1, 0, Math.PI * 2);
    ctx.arc(r * 0.26, 0, r * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e3a8a';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.28, r * 0.18, r * 0.11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ballHighlight(ctx, r);
    return;
  }

  // Classic
  drawBallBase(ctx, r, '#38bdf8');
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = Math.max(1.5, r * 0.065);
  for (let i = -1; i <= 1; i++) {
    ctx.save();
    ctx.rotate(spin + i * 1.05);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * Math.abs(Math.cos(i)) * 0.8 + r * 0.18, r, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  ballHighlight(ctx, r);
}
