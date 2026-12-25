import { drawHibiscus } from './ingredients.js';

export function drawCapyChef(ctx, x, y, scale, mood = 'chill', time = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const bob = mood === 'celebrate' ? Math.abs(Math.sin(time * 9)) * 8 : Math.sin(time * 2.5) * 2.5;
  ctx.translate(0, -bob);

  const BODY = '#9a6b45';
  const BELLY = '#b88459';
  const DARK = '#6b4423';

  // Arms
  for (const s of [-1, 1]) {
    const swing = mood === 'busy' ? Math.sin(time * 12) * 0.45 : mood === 'celebrate' ? -0.9 : Math.sin(time * 3) * 0.12;
    ctx.save();
    ctx.translate(s * 24, -2);
    ctx.rotate(s * (0.45 + swing));
    ctx.fillStyle = BODY;
    ctx.beginPath(); ctx.ellipse(0, 12, 8, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // Ears
  for (const s of [-1, 1]) {
    ctx.fillStyle = DARK;
    ctx.beginPath(); ctx.ellipse(s * 17, -36, 6, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = BODY;
    ctx.beginPath(); ctx.ellipse(s * 17, -35, 3.5, 4, 0, 0, Math.PI * 2); ctx.fill();
  }

  // Round body/head
  ctx.fillStyle = BODY;
  ctx.beginPath(); ctx.ellipse(0, -6, 28, 27, 0, 0, Math.PI * 2); ctx.fill();

  // Apron trim
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.ellipse(0, 18, 20, 12, 0, Math.PI, Math.PI * 2); ctx.fill();

  // Signature blunt muzzle
  ctx.fillStyle = BELLY;
  ctx.beginPath(); ctx.roundRect(-16, -2, 32, 20, 10); ctx.fill();

  // Eyes (reflect mood!)
  ctx.fillStyle = '#1e293b';
  if (mood === 'happy' || mood === 'celebrate') {
    ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 2.6;
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.arc(s * 10, -12, 4, Math.PI, Math.PI * 2); ctx.stroke();
    }
  } else {
    ctx.beginPath();
    ctx.ellipse(-10, -13, 3, mood === 'nervous' ? 4.2 : 3.2, 0, 0, Math.PI * 2);
    ctx.ellipse(10, -13, 3, mood === 'nervous' ? 4.2 : 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-9, -14.5, 1.1, 0, Math.PI * 2); ctx.arc(11, -14.5, 1.1, 0, Math.PI * 2); ctx.fill();
  }

  // Big dark nose & gentle smile
  ctx.fillStyle = DARK;
  ctx.beginPath(); ctx.ellipse(0, -1, 5.8, 4.2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = DARK; ctx.lineWidth = 1.8;
  ctx.beginPath();
  if (mood === 'nervous') ctx.arc(0, 7, 5, Math.PI + 0.3, Math.PI * 2 - 0.3);
  else ctx.arc(0, 4, 6, 0.25, Math.PI - 0.25);
  ctx.stroke();

  // Hibiscus flower by ear
  drawHibiscus(ctx, -22, -24, 9);

  // Tall puffy chef toque
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.roundRect(-18, -42, 36, 9, 4); ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(-9, -49, 8, 11, 0, 0, Math.PI * 2);
  ctx.ellipse(0, -54, 9.5, 13, 0, 0, Math.PI * 2);
  ctx.ellipse(9, -49, 8, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawCustomer(ctx, who, x, y, scale, bounce = 0) {
  ctx.save();
  ctx.translate(x, y - bounce);
  ctx.scale(scale, scale);

  // Friendly shoulders / shirt silhouette so customer never floats
  const shirt = who === 'stitch' ? '#0284c7' : who === 'pleakley' ? '#84cc16' : who === 'jumba' ? '#7c2d12' : who === 'nani' ? '#0d9488' : '#ef4444';
  ctx.fillStyle = shirt;
  ctx.beginPath();
  ctx.roundRect(-24, 16, 48, 36, 16);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.arc(0, 26, 6, 0, Math.PI * 2);
  ctx.fill();

  if (who === 'stitch') {
    ctx.fillStyle = '#2563eb';
    for (const s of [-1, 1]) {
      ctx.save(); ctx.translate(s * 14, -18); ctx.rotate(s * -0.5);
      ctx.beginPath(); ctx.ellipse(0, -10, 6, 14, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f472b6'; ctx.beginPath(); ctx.ellipse(0, -9, 3.2, 9, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2563eb'; ctx.restore();
    }
    ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#bae6fd'; ctx.beginPath(); ctx.ellipse(0, 12, 12, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(-7, -3, 3.4, 0, Math.PI * 2); ctx.arc(7, -3, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, 3, 5, 3.5, 0, 0, Math.PI * 2); ctx.fill();
  } else if (who === 'pleakley') {
    ctx.fillStyle = '#d9f99d'; ctx.beginPath(); ctx.ellipse(0, 2, 15, 22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#eab308'; ctx.beginPath(); ctx.arc(0, -5, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#365314'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(0, -5, 3.2, 0, Math.PI * 2); ctx.fill();
  } else if (who === 'jumba') {
    ctx.fillStyle = '#9f1239'; ctx.beginPath(); ctx.ellipse(0, 2, 23, 24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(-8, -4, 4, 0, Math.PI * 2); ctx.arc(8, -4, 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(0, 8, 9, 0.2, Math.PI - 0.2); ctx.stroke();
  } else if (who === 'nani') {
    ctx.fillStyle = '#291711'; ctx.beginPath(); ctx.arc(0, -2, 23, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d9976a'; ctx.beginPath(); ctx.ellipse(0, 3, 17, 18, 0, 0, Math.PI * 2); ctx.fill();
    drawHibiscus(ctx, -14, -10, 7);
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(-6, 1, 2.2, 0, Math.PI * 2); ctx.arc(6, 1, 2.2, 0, Math.PI * 2); ctx.fill();
  } else {
    // Lilo
    ctx.fillStyle = '#18181b'; ctx.beginPath(); ctx.arc(0, -2, 23, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d9976a'; ctx.beginPath(); ctx.ellipse(0, 3, 17, 18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#18181b'; ctx.beginPath(); ctx.ellipse(0, -10, 20, 10, 0, Math.PI, Math.PI * 2); ctx.fill();
    drawHibiscus(ctx, 14, -10, 7);
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(-6, 2, 2.2, 0, Math.PI * 2); ctx.arc(6, 2, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 8, 5, 0.25, Math.PI - 0.25); ctx.stroke();
  }

  ctx.restore();
}
