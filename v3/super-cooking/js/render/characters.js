import { drawHibiscus } from './ingredients.js';

function drawChefToque(ctx, yTop = -42, scaleX = 1.0) {
  ctx.save();
  ctx.scale(scaleX, 1);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(-18, yTop, 36, 9, 4);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(-9, yTop - 7, 8, 11, 0, 0, Math.PI * 2);
  ctx.moveTo(9.5, yTop - 12);
  ctx.ellipse(0, yTop - 12, 9.5, 13, 0, 0, Math.PI * 2);
  ctx.moveTo(17, yTop - 7);
  ctx.ellipse(9, yTop - 7, 8, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawCapyChef(ctx, x, y, scale, mood = 'chill', time = 0) {
  drawChef(ctx, 'capy', x, y, scale, mood, time);
}

export function drawChef(ctx, chefId, x, y, scale, mood = 'chill', time = 0, feverActive = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const bob = mood === 'celebrate' ? Math.abs(Math.sin(time * 9)) * 8 : Math.sin(time * 2.5) * 2.5;
  ctx.translate(0, -bob);

  if (feverActive) {
    ctx.fillStyle = 'rgba(250, 204, 21, 0.24)';
    ctx.beginPath();
    ctx.arc(0, -10, 48 + Math.sin(time * 12) * 4, 0, Math.PI * 2);
    ctx.fill();
  }

  const STYLES = {
    capy: { body: '#9a6b45', belly: '#b88459', dark: '#6b4423' },
    reuben: { body: '#eab308', belly: '#fef08a', dark: '#a16207' },
    pleakley: { body: '#84cc16', belly: '#d9f99d', dark: '#3f6212' },
    stitch: { body: '#2563eb', belly: '#93c5fd', dark: '#1e3a8a' },
  };
  const st = STYLES[chefId] || STYLES.capy;

  // Arms (Stitch gets 4 dynamic sous-chef arms!)
  const armPairs = chefId === 'stitch' ? [[-24, -4], [24, -4], [-22, 10], [22, 10]] : [[-24, -2], [24, -2]];
  armPairs.forEach(([ax, ay], idx) => {
    const s = ax < 0 ? -1 : 1;
    const swing = mood === 'busy'
      ? Math.sin(time * 12 + idx) * 0.45
      : mood === 'celebrate'
        ? -0.9
        : Math.sin(time * 3 + idx) * 0.12;
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(s * (0.45 + swing));
    ctx.fillStyle = st.body;
    ctx.beginPath();
    ctx.ellipse(0, 12, 7.5, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // Ears
  if (chefId === 'stitch' || chefId === 'reuben') {
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(s * 24, -20);
      ctx.rotate(s * (chefId === 'reuben' ? 0.65 : -0.38));
      ctx.fillStyle = st.body;
      ctx.beginPath();
      ctx.ellipse(0, -10, 7, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = chefId === 'stitch' ? '#f472b6' : '#fde047';
      ctx.beginPath();
      ctx.ellipse(0, -10, 3.8, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (chefId === 'capy') {
    for (const s of [-1, 1]) {
      ctx.fillStyle = st.dark;
      ctx.beginPath();
      ctx.ellipse(s * 17, -36, 6, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = st.body;
      ctx.beginPath();
      ctx.ellipse(s * 17, -35, 3.5, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Round body/head
  ctx.fillStyle = st.body;
  ctx.beginPath();
  ctx.ellipse(0, -6, chefId === 'pleakley' ? 22 : 28, 27, 0, 0, Math.PI * 2);
  ctx.fill();

  // Apron trim
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(0, 18, 20, 12, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  // Muzzle / belly patch
  ctx.fillStyle = st.belly;
  ctx.beginPath();
  ctx.roundRect(-16, -2, 32, 20, 10);
  ctx.fill();

  // Eyes (Pleakley has 1 big expressive cyclops eye!)
  if (chefId === 'pleakley') {
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(0, -12, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = st.dark;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, -12, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(1.5, -13.5, 1.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (mood === 'happy' || mood === 'celebrate') {
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.6;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(s * 10, -12, 4, Math.PI, Math.PI * 2);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.ellipse(-10, -13, 3.2, mood === 'nervous' ? 4.4 : 3.4, 0, 0, Math.PI * 2);
    ctx.ellipse(10, -13, 3.2, mood === 'nervous' ? 4.4 : 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-9, -14.5, 1.1, 0, Math.PI * 2);
    ctx.arc(11, -14.5, 1.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // Nose & smile
  if (chefId !== 'pleakley') {
    ctx.fillStyle = st.dark;
    ctx.beginPath();
    ctx.ellipse(0, -1, 5.8, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = st.dark;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  if (mood === 'nervous') ctx.arc(0, 7, 5, Math.PI + 0.3, Math.PI * 2 - 0.3);
  else ctx.arc(0, 4, 6, 0.25, Math.PI - 0.25);
  ctx.stroke();

  if (chefId === 'capy') drawHibiscus(ctx, -22, -24, 9);
  drawChefToque(ctx, -42, chefId === 'pleakley' ? 0.88 : 1.0);

  ctx.restore();
}

export function drawCustomer(ctx, who, x, y, scale, bounce = 0, tipMeter = 1.0) {
  ctx.save();
  ctx.translate(x, y - bounce);
  ctx.scale(scale, scale);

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
    ctx.fillStyle = '#18181b'; ctx.beginPath(); ctx.arc(0, -2, 23, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d9976a'; ctx.beginPath(); ctx.ellipse(0, 3, 17, 18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#18181b'; ctx.beginPath(); ctx.ellipse(0, -10, 20, 10, 0, Math.PI, Math.PI * 2); ctx.fill();
    drawHibiscus(ctx, 14, -10, 7);
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(-6, 2, 2.2, 0, Math.PI * 2); ctx.arc(6, 2, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 8, 5, 0.25, Math.PI - 0.25); ctx.stroke();
  }

  // Customer Patience & Golden Tip Meter badge below customer
  const pct = Math.max(0, Math.min(1, tipMeter));
  const goldReady = pct >= 0.55;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
  ctx.beginPath();
  ctx.roundRect(-28, 56, 56, 10, 5);
  ctx.fill();
  ctx.fillStyle = goldReady ? '#facc15' : '#94a3b8';
  ctx.beginPath();
  ctx.roundRect(-26, 58, 52 * pct, 6, 3);
  ctx.fill();

  ctx.restore();
}
