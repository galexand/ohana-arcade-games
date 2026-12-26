// Rich multi-layer parallax backdrops for all 12 Super Jumper 3 worlds.

function hash01(i, salt = 0) {
  return Math.abs(Math.sin(i * 127.1 + salt * 311.7) * 43758.5453) % 1;
}

export function drawWorldBackdrop(ctx, meta, camX, w, h, timeMs) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, meta.skyA);
  sky.addColorStop(1, meta.skyB);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Sun / Moon glow
  if (meta.biome === 'ruins' || meta.biome === 'crater' || meta.biome === 'school') {
    const mx = w * 0.78, my = h * 0.22;
    ctx.fillStyle = meta.biome === 'crater' ? '#fb923c' : '#fef3c7';
    ctx.beginPath(); ctx.arc(mx, my, 32, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 28; i++) {
      const sx = hash01(i, 1) * w;
      const sy = hash01(i, 2) * h * 0.5;
      const sz = i % 5 === 0 ? 2.6 : 1.8;
      ctx.fillStyle = `rgba(255,255,255,${0.3 + 0.6 * Math.abs(Math.sin(timeMs * 0.002 + i * 1.3))})`;
      ctx.fillRect(sx, sy, sz, sz);
    }
  } else {
    const sx = w * 0.82, sy = h * 0.2;
    const sg = ctx.createRadialGradient(sx, sy, 8, sx, sy, 90);
    sg.addColorStop(0, 'rgba(255,250,210,0.95)'); sg.addColorStop(1, 'transparent');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sx, sy, 90, 0, Math.PI * 2); ctx.fill();
  }

  // Far parallax mountains / Kauaʻi ridges / classroom chalkboard / living room wall
  if (meta.biome === 'house') {
    ctx.fillStyle = 'rgba(255, 245, 220, 0.22)';
    for (let i = -1; i < 5; i++) {
      const wx = i * 260 - ((camX * 0.12) % 260);
      ctx.fillRect(wx + 40, h * 0.18, 120, h * 0.34);
    }
  } else if (meta.biome === 'school') {
    // Giant green chalkboard with parallax Stitch chalk doodles scaled to viewport!
    const boardShift = -((camX * 0.04) % (w * 0.16));
    const bx = w * 0.08, by = h * 0.16, bw = w * 0.84, bh = h * 0.42;
    ctx.fillStyle = 'rgba(6, 78, 59, 0.68)';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = '#d97706'; ctx.lineWidth = Math.max(3, Math.round(h * 0.025));
    ctx.strokeRect(bx, by, bw, bh);
    ctx.save();
    ctx.beginPath(); ctx.rect(bx + 4, by + 4, bw - 8, bh - 8); ctx.clip();
    const fSize = Math.max(7, Math.min(20, Math.round(bh * 0.28)));
    ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.font = `bold ${fSize}px "Comic Sans MS", cursive, sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.fillText('OHANA = FAMILY ♥', bx + bw * 0.08 + boardShift, by + bh * 0.34);
    ctx.fillText('626 + 01 = ★', bx + bw * 0.46 + boardShift, by + bh * 0.72);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)'; ctx.lineWidth = Math.max(1, h * 0.01);
    ctx.beginPath(); ctx.arc(bx + bw * 0.82 + boardShift, by + bh * 0.42, bh * 0.18, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  } else if (meta.biome === 'reef') {
    // Hash-scattered underwater bubbles
    ctx.fillStyle = 'rgba(224, 242, 254, 0.36)';
    for (let i = 0; i < 24; i++) {
      const bx = (((hash01(i, 3) * w - camX * 0.18) % w) + w) % w;
      const by = (((hash01(i, 4) * h - timeMs * (0.025 + hash01(i, 5) * 0.02)) % h) + h) % h;
      ctx.beginPath(); ctx.arc(bx, by, 3.5 + (i % 4) * 2.8, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    // Fluffy drifting clouds
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    for (let i = 0; i < 6; i++) {
      const cx = (((i * 220 - camX * 0.08 + timeMs * 0.008) % (w + 180)) + w + 180) % (w + 180) - 90;
      const cy = h * (0.14 + (i % 3) * 0.09);
      ctx.beginPath();
      ctx.ellipse(cx, cy, 46, 16, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - 24, cy + 6, 28, 12, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 26, cy + 6, 30, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Volcanic hills silhouette layer
  ctx.fillStyle = meta.biome === 'crater' ? 'rgba(69,10,10,0.65)'
    : meta.biome === 'ruins' ? 'rgba(30,27,75,0.65)'
    : meta.biome === 'trail' ? 'rgba(88,28,135,0.48)'
    : 'rgba(15, 118, 110, 0.28)';
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let i = -1; i <= 6; i++) {
    const px = i * (w / 4) - ((camX * 0.22) % (w / 4));
    ctx.quadraticCurveTo(px + w / 8, h * (0.50 + (i % 2) * 0.07), px + w / 4, h * 0.68);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Midground palm silhouettes on tropical worlds
  if (['town', 'backyard', 'shoreline', 'pier', 'bluffs'].includes(meta.biome)) {
    ctx.strokeStyle = 'rgba(20, 83, 45, 0.35)';
    ctx.fillStyle = 'rgba(20, 83, 45, 0.35)';
    for (let i = -1; i <= 7; i++) {
      const tx = i * 190 - ((camX * 0.38) % 190);
      const base = h * 0.85;
      ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(tx, base); ctx.quadraticCurveTo(tx + 10, base - 58, tx + 22, base - 95); ctx.stroke();
      for (let a = 0; a < 5; a++) {
        ctx.save(); ctx.translate(tx + 22, base - 95); ctx.rotate(-2.2 + a * 0.85);
        ctx.beginPath(); ctx.ellipse(18, 0, 22, 6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }
  }
}
