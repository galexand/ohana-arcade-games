// 4-layer parallax backdrops for all 6 themed worlds.

export function drawWorldBackground(ctx, meta, camX, viewW, viewH, timeSec) {
  // Layer 0: Sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, viewH);
  sky.addColorStop(0, meta.skyTop);
  sky.addColorStop(0.55, meta.skyMid);
  sky.addColorStop(1, meta.skyBot);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, viewW, viewH);

  // World celestial accents
  if (meta.id === 'carrotus') {
    const sun = ctx.createRadialGradient(viewW * 0.78, viewH * 0.22, 6, viewW * 0.78, viewH * 0.22, 110);
    sun.addColorStop(0, 'rgba(254, 240, 138, 0.92)');
    sun.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = sun;
    ctx.beginPath(); ctx.arc(viewW * 0.78, viewH * 0.22, 110, 0, Math.PI * 2); ctx.fill();
  } else if (meta.id === 'diamondus' || meta.id === 'medivo') {
    for (let i = 0; i < 40; i++) {
      const hx = Math.abs(Math.sin(i * 127.1 + 311.7) * 43758.5453) % 1;
      const hy = Math.abs(Math.sin(i * 269.5 + 183.3) * 43758.5453) % 1;
      const sx = ((hx * viewW - camX * 0.04) % viewW + viewW) % viewW;
      const sy = hy * (viewH * 0.56);
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(timeSec * 2 + i));
      ctx.fillStyle = `rgba(255,255,255,${tw.toFixed(2)})`;
      ctx.fillRect(sx, sy, 2.0 + (i % 2) * 0.9, 2.0 + (i % 2) * 0.9);
    }
    if (meta.id === 'medivo') {
      // Aurora ribbon
      ctx.fillStyle = 'rgba(45, 212, 191, 0.16)';
      ctx.beginPath();
      ctx.moveTo(0, viewH * 0.22);
      for (let x = 0; x <= viewW; x += 60) {
        ctx.lineTo(x, viewH * 0.22 + Math.sin(x * 0.01 + timeSec * 0.8) * 26);
      }
      ctx.lineTo(viewW, viewH * 0.34);
      ctx.lineTo(0, viewH * 0.34);
      ctx.closePath(); ctx.fill();
    }
  } else if (meta.id === 'devan_fortress') {
    // Rising magma embers
    for (let i = 0; i < 26; i++) {
      const hx = Math.abs(Math.sin(i * 113.7 + 71.3) * 43758.5453) % 1;
      const hy = Math.abs(Math.sin(i * 191.3 + 43.9) * 43758.5453) % 1;
      const ex = ((hx * viewW - camX * 0.08) % viewW + viewW) % viewW;
      const ey = viewH - ((timeSec * 45 + hy * viewH) % viewH);
      ctx.fillStyle = 'rgba(251, 146, 60, 0.68)';
      ctx.beginPath(); ctx.arc(ex, ey, 2.2 + (i % 2) * 0.8, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Layer 1: Distant silhouette range / skyline
  const p1 = -(camX * 0.12) % 320;
  ctx.fillStyle = meta.id === 'carrotus' ? '#0f4c2f'
    : meta.id === 'diamondus' ? '#240b4d'
    : meta.id === 'tubeopolis' ? '#0f172a'
    : meta.id === 'jungleville' ? '#1c2b12'
    : meta.id === 'medivo' ? '#1e3a5f'
    : '#2b0909';

  for (let x = p1 - 320; x < viewW + 320; x += 160) {
    if (meta.id === 'tubeopolis') {
      const bh = 140 + ((Math.abs(Math.round(x - p1)) * 17) % 120);
      ctx.fillRect(x, viewH - bh - 80, 96, bh + 80);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
      for (let wy = viewH - bh - 60; wy < viewH - 95; wy += 22) {
        ctx.fillRect(x + 14, wy, 14, 8);
        ctx.fillRect(x + 42, wy, 14, 8);
        ctx.fillRect(x + 70, wy, 14, 8);
      }
      ctx.fillStyle = '#0f172a';
    } else if (meta.id === 'diamondus') {
      ctx.beginPath();
      ctx.moveTo(x, viewH); ctx.lineTo(x + 45, viewH * 0.42); ctx.lineTo(x + 90, viewH * 0.68);
      ctx.lineTo(x + 130, viewH * 0.34); ctx.lineTo(x + 170, viewH); ctx.closePath(); ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(x - 10, viewH);
      ctx.quadraticCurveTo(x + 80, viewH * 0.42, x + 170, viewH);
      ctx.closePath(); ctx.fill();
    }
  }

  // Layer 2: Mid hills / glowing waterfall ribbons
  const p2 = -(camX * 0.28) % 240;
  ctx.fillStyle = meta.id === 'carrotus' ? '#166534'
    : meta.id === 'diamondus' ? '#3b0764'
    : meta.id === 'tubeopolis' ? '#172554'
    : meta.id === 'jungleville' ? '#365314'
    : meta.id === 'medivo' ? '#334155'
    : '#450a0a';

  for (let x = p2 - 240; x < viewW + 240; x += 240) {
    ctx.beginPath();
    ctx.moveTo(x, viewH);
    ctx.quadraticCurveTo(x + 120, viewH * 0.64, x + 245, viewH);
    ctx.closePath();
    ctx.fill();

    if (meta.id === 'carrotus') {
      // Shimmering waterfall strip
      ctx.fillStyle = 'rgba(125, 211, 252, 0.32)';
      ctx.fillRect(x + 106, viewH * 0.68, 22, viewH * 0.32);
      ctx.fillStyle = '#166534';
    }
  }

  // Layer 3: Subtle snow / sparkle foreground dots
  if (meta.id === 'medivo') {
    ctx.fillStyle = 'rgba(241, 245, 249, 0.72)';
    for (let i = 0; i < 24; i++) {
      const fx = ((i * 71 + timeSec * 18 - camX * 0.4) % viewW + viewW) % viewW;
      const fy = ((i * 49 + timeSec * 55) % viewH);
      ctx.beginPath(); ctx.arc(fx, fy, 2.2, 0, Math.PI * 2); ctx.fill();
    }
  }
}
