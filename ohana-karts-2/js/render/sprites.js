// Expressive procedural Canvas 2D sprites for all 6 Ohana drivers & karts,
// portraits, rotating item boxes, hazards, roadside props & Podium Ceremony.

import { getRacer } from '../data/racers.js';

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
  ctx.save();
  ctx.beginPath();
  let rot = -Math.PI / 2;
  const step = Math.PI / spikes;
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawDriverHead(ctx, id, r, frontFacing = false) {
  const def = getRacer(id);
  ctx.save();
  if (id === 'lilo') {
    // Black flowing hair & red hibiscus
    ctx.fillStyle = def.hair;
    ctx.beginPath(); ctx.ellipse(0, -r * 0.05, r * 1.08, r * 1.04, 0, 0, Math.PI * 2); ctx.fill();
    if (frontFacing) {
      ctx.fillStyle = def.skin;
      ctx.beginPath(); ctx.ellipse(0, r * 0.14, r * 0.72, r * 0.66, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.arc(-r * 0.25, r * 0.08, r * 0.13, 0, Math.PI * 2); ctx.arc(r * 0.25, r * 0.08, r * 0.13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(-r * 0.29, r * 0.04, r * 0.05, 0, Math.PI * 2); ctx.arc(r * 0.21, r * 0.04, r * 0.05, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = Math.max(1.5, r * 0.09); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, r * 0.30, r * 0.24, 0.2, Math.PI - 0.2); ctx.stroke();
    } else {
      // Back of Lilo's dark hair with gentle wave
      ctx.fillStyle = '#2d2420';
      ctx.beginPath(); ctx.arc(-r * 0.25, -r * 0.2, r * 0.35, 0, Math.PI * 2); ctx.fill();
    }
    // Hibiscus flower
    drawStar(ctx, r * 0.58, -r * 0.55, 5, r * 0.36, r * 0.16, '#fb7185');
    ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(r * 0.58, -r * 0.55, r * 0.1, 0, Math.PI * 2); ctx.fill();
  } else {
    // Stitch / Angel / Reuben / Jumba / Leroy alien heads
    const earTilt = id === 'reuben' ? 0.95 : 0.62;
    const earLen = id === 'angel' ? r * 1.15 : id === 'jumba' ? r * 0.58 : r * 0.96;
    const earW = id === 'jumba' ? r * 0.28 : r * 0.36;

    // Ears (left & right)
    [-1, 1].forEach(side => {
      ctx.save();
      ctx.translate(side * r * 0.66, -r * 0.42);
      ctx.rotate(side * earTilt);
      ctx.fillStyle = def.fur;
      ctx.beginPath(); ctx.ellipse(0, -earLen * 0.42, earW, earLen * 0.62, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = def.earInner;
      ctx.beginPath(); ctx.ellipse(0, -earLen * 0.38, earW * 0.55, earLen * 0.42, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });

    // Head shape
    ctx.fillStyle = def.fur;
    ctx.beginPath(); ctx.ellipse(0, 0, r * 0.96, r * 0.84, 0, 0, Math.PI * 2); ctx.fill();

    if (id === 'angel') {
      // Cute antennae
      ctx.strokeStyle = def.fur; ctx.lineWidth = Math.max(2, r * 0.12);
      ctx.beginPath(); ctx.moveTo(-r * 0.25, -r * 0.72); ctx.quadraticCurveTo(-r * 0.55, -r * 1.35, -r * 0.15, -r * 1.35); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(r * 0.25, -r * 0.72); ctx.quadraticCurveTo(r * 0.55, -r * 1.35, r * 0.15, -r * 1.35); ctx.stroke();
    }
    if (id === 'stitch' || id === 'leroy') {
      // Tuft on top
      ctx.fillStyle = def.fur;
      ctx.beginPath(); ctx.moveTo(-r * 0.2, -r * 0.78); ctx.lineTo(0, -r * 1.15); ctx.lineTo(r * 0.22, -r * 0.78); ctx.closePath(); ctx.fill();
    }

    if (frontFacing) {
      ctx.fillStyle = def.furLight;
      ctx.beginPath(); ctx.ellipse(-r * 0.36, -r * 0.08, r * 0.32, r * 0.36, -0.15, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(r * 0.36, -r * 0.08, r * 0.32, r * 0.36, 0.15, 0, Math.PI * 2); ctx.fill();
      if (id === 'jumba') {
        // 4 eyes + scientist goggles!
        ctx.fillStyle = '#0f172a';
        ctx.beginPath(); ctx.arc(-r * 0.42, -r * 0.15, r * 0.15, 0, Math.PI * 2); ctx.arc(r * 0.42, -r * 0.15, r * 0.15, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(-r * 0.20, -r * 0.25, r * 0.1, 0, Math.PI * 2); ctx.arc(r * 0.20, -r * 0.25, r * 0.1, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(-r * 0.45, -r * 0.19, r * 0.05, 0, Math.PI * 2); ctx.arc(r * 0.39, -r * 0.19, r * 0.05, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = '#0f172a';
        ctx.beginPath(); ctx.ellipse(-r * 0.34, -r * 0.10, r * 0.21, r * 0.26, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(r * 0.34, -r * 0.10, r * 0.21, r * 0.26, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(-r * 0.40, -r * 0.18, r * 0.08, 0, Math.PI * 2); ctx.arc(r * 0.28, -r * 0.18, r * 0.08, 0, Math.PI * 2); ctx.fill();
      }
      // Cute nose
      ctx.fillStyle = id === 'leroy' ? '#450a0a' : '#0f172a';
      ctx.beginPath(); ctx.ellipse(0, r * 0.16, r * 0.24, r * 0.16, 0, 0, Math.PI * 2); ctx.fill();
      // Smile
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = Math.max(1.5, r * 0.08); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, r * 0.28, r * 0.35, 0.25, Math.PI - 0.25); ctx.stroke();
    } else {
      // Back markings (darker oval patch)
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath(); ctx.ellipse(0, -r * 0.08, r * 0.48, r * 0.36, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

export function drawDriverPortrait(canvas, racerId) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  const def = getRacer(racerId);
  ctx.clearRect(0, 0, w, h);

  const bg = ctx.createRadialGradient(w * 0.5, h * 0.35, w * 0.06, w * 0.5, h * 0.5, w * 0.62);
  bg.addColorStop(0, def.accent);
  bg.addColorStop(1, '#0f172a');
  ctx.fillStyle = bg;
  rRect(ctx, 0, 0, w, h, w * 0.22);
  ctx.fill();

  ctx.save();
  ctx.translate(w * 0.5, h * 0.58);
  drawDriverHead(ctx, racerId, w * 0.29, true);
  ctx.restore();
}

export function drawRacerKart(ctx, racer, sx, sy, scale, timeMs, isFocus = false) {
  const def = racer.def;
  const shrinkScale = racer.shrinkT > 0 ? 0.62 : 1.0;
  const s = scale * shrinkScale;
  if (s <= 0.04) return;

  ctx.save();
  ctx.translate(sx, sy);

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 48 * s, 11 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Offset kart up during jumps/hops
  const liftY = -(racer.y || 0) * 0.65 * s;
  ctx.translate(0, liftY);

  // Spin-out rotation wobble or sideways drift slide yaw!
  if (racer.spinT > 0) {
    ctx.rotate(Math.sin(timeMs * 0.032) * 0.32);
    ctx.scale(Math.cos(timeMs * 0.022) * 0.4 + 0.6, 1);
  } else if (racer.driftActive) {
    // Visible power-slide rubber skid streaks + sideways drift yaw
    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.fillRect(-44 * s - racer.driftDir * 14 * s, -2 * s, 16 * s, 26 * s);
    ctx.fillRect(28 * s - racer.driftDir * 14 * s, -2 * s, 16 * s, 26 * s);
    ctx.translate(racer.driftDir * 5 * s, 0);
    ctx.rotate((racer.steerVis || 0) * 0.14);
  } else {
    ctx.rotate((racer.steerVis || 0) * 0.09);
  }

  // Star Rush rainbow glow behind kart
  if (racer.starT > 0) {
    const hue = (timeMs * 0.55) % 360;
    const rg = ctx.createRadialGradient(0, -28 * s, 6 * s, 0, -28 * s, 72 * s);
    rg.addColorStop(0, `hsla(${hue}, 100%, 70%, 0.7)`);
    rg.addColorStop(0.6, `hsla(${(hue + 90) % 360}, 100%, 60%, 0.28)`);
    rg.addColorStop(1, 'transparent');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(0, -28 * s, 72 * s, 0, Math.PI * 2); ctx.fill();
  }

  // Exhaust turbo flames
  const boosting = racer.boostT > 0 || racer.starT > 0;
  if (boosting) {
    const fl = (22 + Math.sin(timeMs * 0.05) * 9) * s;
    [-16, 16].forEach(ex => {
      ctx.fillStyle = racer.starT > 0 ? `hsl(${(timeMs * 0.9) % 360}, 100%, 65%)` : '#38bdf8';
      ctx.beginPath(); ctx.moveTo((ex - 7) * s, -8 * s); ctx.lineTo(ex * s, (-8 + fl) * s * 0.55); ctx.lineTo((ex + 7) * s, -8 * s); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath(); ctx.moveTo((ex - 4) * s, -9 * s); ctx.lineTo(ex * s, (-9 + fl * 0.65) * s * 0.55); ctx.lineTo((ex + 4) * s, -9 * s); ctx.closePath(); ctx.fill();
    });
  }

  // 3-tier Drift Sparks behind rear tires
  if (racer.driftActive && racer.driftTier >= 1) {
    const tierCol = racer.driftTier === 3 ? `hsl(${(timeMs * 0.8) % 360}, 100%, 65%)`
      : racer.driftTier === 2 ? '#fb923c' : '#38bdf8';
    [-34, 34].forEach(wx => {
      for (let i = 0; i < 3; i++) {
        const jx = (Math.sin(timeMs * 0.04 + i * 2.1 + wx) * 14) * s;
        const jy = (-4 - Math.abs(Math.cos(timeMs * 0.05 + i * 1.7)) * 16) * s;
        drawStar(ctx, wx * s + jx, jy, 4, (7 + racer.driftTier * 2.5) * s, 2.5 * s, tierCol);
      }
    });
  }

  // Rear tires
  const tireShake = Math.sin(timeMs * 0.04) * (racer.speed > 500 ? 1.2 * s : 0);
  ctx.fillStyle = '#0f172a';
  rRect(ctx, -44 * s, -22 * s + tireShake, 18 * s, 22 * s, 5 * s); ctx.fill();
  rRect(ctx, 26 * s, -22 * s - tireShake, 18 * s, 22 * s, 5 * s); ctx.fill();
  // Tire tread accents
  ctx.fillStyle = '#334155';
  ctx.fillRect(-41 * s, -15 * s, 12 * s, 4 * s);
  ctx.fillRect(29 * s, -15 * s, 12 * s, 4 * s);

  // Twin exhaust pipes
  ctx.fillStyle = '#94a3b8';
  rRect(ctx, -22 * s, -20 * s, 10 * s, 12 * s, 3 * s); ctx.fill();
  rRect(ctx, 12 * s, -20 * s, 10 * s, 12 * s, 3 * s); ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath(); ctx.arc(-17 * s, -12 * s, 3.5 * s, 0, Math.PI * 2); ctx.arc(17 * s, -12 * s, 3.5 * s, 0, Math.PI * 2); ctx.fill();

  // Kart body chassis
  const bodyCol = racer.starT > 0 ? `hsl(${(timeMs * 0.7) % 360}, 95%, 58%)` : def.kartColor;
  ctx.fillStyle = bodyCol;
  rRect(ctx, -32 * s, -34 * s, 64 * s, 24 * s, 8 * s); ctx.fill();
  // Highlight trim stripe
  ctx.fillStyle = def.kartTrim;
  ctx.fillRect(-28 * s, -29 * s, 56 * s, 5 * s);

  // Number plate on rear bumper
  ctx.fillStyle = '#fff';
  rRect(ctx, -14 * s, -22 * s, 28 * s, 12 * s, 3 * s); ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.font = `900 ${Math.max(7, Math.round(9.5 * s))}px -apple-system, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(def.number, 0, -15.5 * s);

  // Driver shoulders + head (behind-kart view!)
  ctx.fillStyle = def.fur || '#ef4444';
  rRect(ctx, -16 * s, -47 * s, 32 * s, 16 * s, 6 * s); ctx.fill();
  ctx.save();
  ctx.translate((racer.steerVis || 0) * 4 * s, -54 * s);
  drawDriverHead(ctx, racer.id, 19 * s, false);
  ctx.restore();

  // Bubble Shield dome
  if (racer.shield) {
    ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.85)';
    ctx.lineWidth = Math.max(1.5, 3 * s);
    ctx.beginPath(); ctx.arc(0, -34 * s, 56 * s, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.ellipse(-18 * s, -58 * s, 14 * s, 7 * s, -0.5, 0, Math.PI * 2); ctx.fill();
  }

  // Overtake taunt bubble for focus or nearby rival
  if (racer.tauntT > 0 && racer.tauntMsg && (isFocus || s > 0.45)) {
    const bw = Math.max(74, racer.tauntMsg.length * 7.2) * Math.min(1.1, Math.max(0.7, s));
    const bh = 22 * Math.min(1.1, Math.max(0.7, s));
    const bx = 0, by = -94 * s;
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    rRect(ctx, bx - bw / 2, by - bh / 2, bw, bh, 9);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.font = `900 ${Math.round(11 * Math.min(1.1, Math.max(0.75, s)))}px -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(racer.tauntMsg, bx, by + 0.5);
  }

  ctx.restore();
}

export function drawItemBox(ctx, sx, sy, scale, timeMs) {
  const s = scale * 38;
  if (s < 3) return;
  const bob = Math.sin(timeMs * 0.005 + sx * 0.03) * s * 0.16;
  ctx.save();
  ctx.translate(sx, sy - s * 0.72 + bob);
  ctx.rotate(Math.sin(timeMs * 0.003 + sy * 0.02) * 0.18);
  const hue = (timeMs * 0.25 + sx) % 360;
  ctx.fillStyle = `hsla(${hue}, 95%, 64%, 0.85)`;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(1.5, s * 0.09);
  rRect(ctx, -s * 0.5, -s * 0.5, s, s, s * 0.18);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${Math.round(s * 0.68)}px -apple-system, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', 0, s * 0.04);
  ctx.restore();
}

export function drawWorldHazard(ctx, hazard, sx, sy, scale, timeMs) {
  const s = scale * 36;
  if (s < 2.5) return;
  ctx.save();
  ctx.translate(sx, sy - s * 0.4);
  if (hazard.type === 'sandwich') {
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(0, s * 0.35, s * 0.62, s * 0.18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#eab308'; rRect(ctx, -s * 0.55, -s * 0.25, s * 1.1, s * 0.55, s * 0.14); ctx.fill();
    ctx.fillStyle = '#78350f'; ctx.fillRect(-s * 0.5, -s * 0.02, s * 1.0, s * 0.15);
    ctx.fillStyle = '#fde047'; rRect(ctx, -s * 0.58, -s * 0.38, s * 1.16, s * 0.22, s * 0.1); ctx.fill();
  } else if (hazard.type === 'coconut') {
    ctx.rotate(timeMs * 0.015);
    ctx.fillStyle = '#22c55e';
    ctx.beginPath(); ctx.arc(0, 0, s * 0.52, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#86efac'; ctx.lineWidth = Math.max(1.5, s * 0.1); ctx.stroke();
    ctx.fillStyle = '#dcfce7';
    ctx.beginPath(); ctx.arc(-s * 0.15, -s * 0.15, s * 0.16, 0, Math.PI * 2); ctx.fill();
  } else {
    // Homing red Experiment Orb
    const pulse = 1 + Math.sin(timeMs * 0.02) * 0.14;
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.arc(0, 0, s * 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fef08a'; ctx.lineWidth = Math.max(1.5, s * 0.11); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-s * 0.16, -s * 0.16, s * 0.15, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function drawTrackProp(ctx, propType, sx, sy, scale, timeMs) {
  const s = scale * 92;
  if (s < 4) return;
  ctx.save();
  ctx.translate(sx, sy);

  switch (propType) {
    case 'palm': {
      const sway = Math.sin(timeMs * 0.002 + sx * 0.02) * s * 0.06;
      ctx.strokeStyle = '#78350f'; ctx.lineWidth = Math.max(2, s * 0.14); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(s * 0.12, -s * 0.7, sway, -s * 1.45); ctx.stroke();
      ctx.translate(sway, -s * 1.45);
      for (let i = 0; i < 6; i++) {
        ctx.save(); ctx.rotate(-2.4 + i * 0.85);
        ctx.fillStyle = i % 2 ? '#16a34a' : '#22c55e';
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(s * 0.36, -s * 0.18, s * 0.65, s * 0.08); ctx.quadraticCurveTo(s * 0.32, 0, 0, 0); ctx.fill();
        ctx.restore();
      }
      break;
    }
    case 'umbrella': {
      ctx.fillStyle = '#78350f'; ctx.fillRect(-s * 0.04, -s * 0.9, s * 0.08, s * 0.9);
      ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(0, -s * 0.88, s * 0.52, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#fef9c3'; ctx.beginPath(); ctx.arc(0, -s * 0.88, s * 0.28, Math.PI, 0); ctx.fill();
      break;
    }
    case 'surfboard': {
      ctx.rotate(0.18);
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath(); ctx.ellipse(0, -s * 0.58, s * 0.2, s * 0.62, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fde047'; ctx.fillRect(-s * 0.04, -s * 1.15, s * 0.08, s * 1.1);
      break;
    }
    case 'tiki': {
      ctx.fillStyle = '#78350f'; rRect(ctx, -s * 0.24, -s * 1.05, s * 0.48, s * 1.05, s * 0.08); ctx.fill();
      ctx.fillStyle = '#facc15'; ctx.fillRect(-s * 0.16, -s * 0.78, s * 0.12, s * 0.1); ctx.fillRect(s * 0.04, -s * 0.78, s * 0.12, s * 0.1);
      // Flame on top
      ctx.fillStyle = '#f97316';
      ctx.beginPath(); ctx.arc(0, -s * 1.12, s * 0.18 + Math.sin(timeMs * 0.015) * s * 0.04, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'fern': {
      for (let i = -2; i <= 2; i++) {
        ctx.save(); ctx.rotate(i * 0.42);
        ctx.fillStyle = i % 2 === 0 ? '#15803d' : '#22c55e';
        ctx.beginPath(); ctx.ellipse(0, -s * 0.42, s * 0.12, s * 0.45, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      break;
    }
    case 'lamp': {
      ctx.fillStyle = '#78350f'; ctx.fillRect(-s * 0.07, -s * 1.25, s * 0.14, s * 1.25);
      ctx.fillStyle = '#fde68a';
      ctx.beginPath(); ctx.moveTo(-s * 0.36, -s * 1.0); ctx.lineTo(-s * 0.22, -s * 1.45); ctx.lineTo(s * 0.22, -s * 1.45); ctx.lineTo(s * 0.36, -s * 1.0); ctx.closePath(); ctx.fill();
      break;
    }
    case 'bookshelf': {
      ctx.fillStyle = '#78350f'; rRect(ctx, -s * 0.42, -s * 1.35, s * 0.84, s * 1.35, s * 0.06); ctx.fill();
      for (let r = 0; r < 3; r++) {
        for (let b = 0; b < 4; b++) {
          ctx.fillStyle = ['#ef4444', '#38bdf8', '#22c55e', '#facc15'][(r + b) % 4];
          ctx.fillRect((-0.34 + b * 0.18) * s, (-1.22 + r * 0.4) * s, s * 0.13, s * 0.28);
        }
      }
      break;
    }
    case 'plant': {
      ctx.fillStyle = '#c2410c'; ctx.fillRect(-s * 0.22, -s * 0.4, s * 0.44, s * 0.4);
      ctx.fillStyle = '#22c55e';
      ctx.beginPath(); ctx.arc(0, -s * 0.65, s * 0.35, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'crystal':
    case 'crystalTeal': {
      ctx.fillStyle = propType === 'crystalTeal' ? '#22d3ee' : '#e879f9';
      ctx.beginPath(); ctx.moveTo(-s * 0.24, 0); ctx.lineTo(0, -s * 1.28); ctx.lineTo(s * 0.26, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath(); ctx.moveTo(-s * 0.08, 0); ctx.lineTo(0, -s * 1.2); ctx.lineTo(s * 0.08, 0); ctx.closePath(); ctx.fill();
      break;
    }
    case 'alienTree': {
      ctx.fillStyle = '#4c1d95'; ctx.fillRect(-s * 0.08, -s * 1.1, s * 0.16, s * 1.1);
      ctx.fillStyle = '#c084fc'; ctx.beginPath(); ctx.arc(0, -s * 1.18, s * 0.42, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'asteroid': {
      ctx.fillStyle = '#475569';
      ctx.beginPath(); ctx.arc(0, -s * 0.6, s * 0.38, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#334155';
      ctx.beginPath(); ctx.arc(-s * 0.12, -s * 0.68, s * 0.12, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'beacon': {
      ctx.fillStyle = '#64748b'; ctx.fillRect(-s * 0.07, -s * 1.35, s * 0.14, s * 1.35);
      ctx.fillStyle = Math.sin(timeMs * 0.01 + sx) > 0 ? '#38bdf8' : '#a855f7';
      ctx.beginPath(); ctx.arc(0, -s * 1.4, s * 0.22, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'satRing': {
      ctx.strokeStyle = '#fde047'; ctx.lineWidth = Math.max(2, s * 0.09);
      ctx.beginPath(); ctx.arc(0, -s * 0.9, s * 0.42, 0, Math.PI * 2); ctx.stroke();
      break;
    }
    case 'starPost': {
      ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = Math.max(1.5, s * 0.06);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -s * 1.15); ctx.stroke();
      drawStar(ctx, 0, -s * 1.25, 5, s * 0.34, s * 0.15, `hsl(${(timeMs * 0.3 + sx) % 360}, 100%, 70%)`);
      break;
    }
    default: break;
  }
  ctx.restore();
}

export function drawCoin(ctx, sx, sy, scale, timeMs) {
  const s = scale * 22;
  if (s < 2.2) return;
  const spinX = Math.max(0.22, Math.abs(Math.cos(timeMs * 0.0055 + sx * 0.04)));
  const bob = Math.sin(timeMs * 0.006 + sx * 0.05) * s * 0.18;
  ctx.save();
  ctx.translate(sx, sy - s * 0.95 + bob);
  ctx.scale(spinX, 1);
  ctx.fillStyle = '#facc15';
  ctx.strokeStyle = '#b45309';
  ctx.lineWidth = Math.max(1.5, s * 0.12);
  ctx.beginPath(); ctx.arc(0, 0, s * 0.56, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fef9c3';
  ctx.beginPath(); ctx.ellipse(-s * 0.14, -s * 0.14, s * 0.16, s * 0.24, -0.3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawTurnSign(ctx, sx, sy, scale, dir) {
  const s = scale * 58;
  if (s < 4) return;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.fillStyle = '#475569';
  ctx.fillRect(-s * 0.08, -s * 1.1, s * 0.16, s * 1.1);
  ctx.fillStyle = '#0f172a';
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = Math.max(2, s * 0.09);
  rRect(ctx, -s * 0.45, -s * 1.48, s * 0.9, s * 0.62, s * 0.1);
  ctx.fill(); ctx.stroke();
  // Bright chevron pointing into the turn
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = Math.max(2, s * 0.12);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  if (dir > 0) {
    ctx.moveTo(-s * 0.16, -s * 1.32);
    ctx.lineTo(s * 0.18, -s * 1.17);
    ctx.lineTo(-s * 0.16, -s * 1.02);
  } else {
    ctx.moveTo(s * 0.16, -s * 1.32);
    ctx.lineTo(-s * 0.18, -s * 1.17);
    ctx.lineTo(s * 0.16, -s * 1.02);
  }
  ctx.stroke();
  ctx.restore();
}

export function drawTrackObstacle(ctx, type, sx, sy, scale, timeMs) {
  const s = scale * 44;
  if (s < 3) return;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath(); ctx.ellipse(0, 0, s * 0.65, s * 0.18, 0, 0, Math.PI * 2); ctx.fill();

  switch (type) {
    case 'crab': {
      // Cute scuttling red beach crab
      const bob = Math.sin(timeMs * 0.012) * s * 0.06;
      ctx.translate(0, -s * 0.34 + bob);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.ellipse(0, 0, s * 0.56, s * 0.34, 0, 0, Math.PI * 2); ctx.fill();
      // Claws
      ctx.beginPath(); ctx.arc(-s * 0.62, -s * 0.22, s * 0.22, 0, Math.PI * 2); ctx.arc(s * 0.62, -s * 0.22, s * 0.22, 0, Math.PI * 2); ctx.fill();
      // Eye stalks
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(-s * 0.2, -s * 0.36, s * 0.12, 0, Math.PI * 2); ctx.arc(s * 0.2, -s * 0.36, s * 0.12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.arc(-s * 0.2, -s * 0.36, s * 0.06, 0, Math.PI * 2); ctx.arc(s * 0.2, -s * 0.36, s * 0.06, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'log': {
      ctx.fillStyle = '#78350f';
      rRect(ctx, -s * 0.68, -s * 0.44, s * 1.36, s * 0.44, s * 0.18); ctx.fill();
      ctx.fillStyle = '#d97706';
      ctx.beginPath(); ctx.ellipse(s * 0.58, -s * 0.22, s * 0.16, s * 0.22, 0, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'blocks': {
      ctx.fillStyle = '#3b82f6'; rRect(ctx, -s * 0.55, -s * 0.46, s * 0.52, s * 0.46, s * 0.08); ctx.fill();
      ctx.fillStyle = '#facc15'; rRect(ctx, s * 0.02, -s * 0.46, s * 0.52, s * 0.46, s * 0.08); ctx.fill();
      ctx.fillStyle = '#ef4444'; rRect(ctx, -s * 0.26, -s * 0.88, s * 0.52, s * 0.46, s * 0.08); ctx.fill();
      break;
    }
    case 'drone':
    case 'mine': {
      ctx.translate(0, -s * 0.52 + Math.sin(timeMs * 0.008) * s * 0.12);
      ctx.fillStyle = type === 'drone' ? '#a855f7' : '#475569';
      ctx.beginPath(); ctx.arc(0, 0, s * 0.42, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath(); ctx.arc(0, 0, s * 0.18, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fde047'; ctx.lineWidth = Math.max(1.5, s * 0.08); ctx.stroke();
      break;
    }
    default: {
      // Glowing rainbow comet
      ctx.translate(0, -s * 0.44);
      ctx.fillStyle = `hsl(${(timeMs * 0.4) % 360}, 100%, 64%)`;
      ctx.beginPath(); ctx.arc(0, 0, s * 0.45, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(-s * 0.12, -s * 0.12, s * 0.15, 0, Math.PI * 2); ctx.fill();
      break;
    }
  }
  ctx.restore();
}

export function drawPodiumCeremony(canvas, results, isCupGold, timeMs) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Festive tropical twilight stage
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#1e1b4b'); bg.addColorStop(0.55, '#6b21a8'); bg.addColorStop(1, '#db2777');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);

  // Fireworks / confetti
  for (let i = 0; i < 28; i++) {
    const cx = ((i * 73 + timeMs * 0.02 * (i % 3 + 1)) % (w + 40)) - 20;
    const cy = ((i * 41 + timeMs * 0.06 * (i % 2 + 1)) % (h + 20)) - 10;
    ctx.fillStyle = ['#fde047', '#38bdf8', '#f472b6', '#4ade80', '#fb923c'][i % 5];
    ctx.fillRect(cx, cy, 8, 5);
  }

  // Podium blocks: 2nd (left), 1st (center), 3rd (right)
  const slots = [
    { place: 2, x: w * 0.25, bh: h * 0.24, col: '#94a3b8', label: '2' },
    { place: 1, x: w * 0.50, bh: h * 0.36, col: '#facc15', label: '1' },
    { place: 3, x: w * 0.75, bh: h * 0.18, col: '#d97706', label: '3' },
  ];
  slots.forEach(sl => {
    const entry = results[sl.place - 1];
    const py = h - sl.bh;
    ctx.fillStyle = sl.col;
    rRect(ctx, sl.x - w * 0.11, py, w * 0.22, sl.bh + 10, 12); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.font = `900 ${Math.round(h * 0.12)}px -apple-system, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(sl.label, sl.x, py + sl.bh * 0.52);

    if (entry) {
      const bob = Math.sin(timeMs * 0.005 + sl.place) * 5;
      ctx.save();
      ctx.translate(sl.x, py - 46 + bob);
      drawDriverHead(ctx, entry.id, 38, true);
      ctx.restore();
    }
  });

  // Grand Councilwoman Golden Medal shining overhead
  if (isCupGold) {
    const my = h * 0.18 + Math.sin(timeMs * 0.004) * 4;
    const mg = ctx.createRadialGradient(w * 0.5, my, 4, w * 0.5, my, 64);
    mg.addColorStop(0, 'rgba(255,240,140,0.85)'); mg.addColorStop(1, 'transparent');
    ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(w * 0.5, my, 64, 0, Math.PI * 2); ctx.fill();
    drawStar(ctx, w * 0.5, my, 10, 32, 18, '#facc15');
    drawStar(ctx, w * 0.5, my, 10, 18, 10, '#fff7cc');
  }
}
