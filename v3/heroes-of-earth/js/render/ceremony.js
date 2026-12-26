// Animated Victory / Defeat Ceremony canvas renderer with Grand Councilwoman praise,
// rising crest banner, hero medallion, confetti/ash particles & stat cards.

import { drawFactionCrest, drawHeroPortrait } from './portraits.js';
import { t } from '../i18n.js';

export function renderCeremonyCanvas(ctx, info, timeMs = 0) {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  const timeSec = timeMs * 0.001;
  const victory = Boolean(info.victory);

  // Backdrop gradient
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  if (victory) {
    bg.addColorStop(0, '#0c4a6e');
    bg.addColorStop(0.5, '#1e3a8a');
    bg.addColorStop(1, '#14532d');
  } else {
    bg.addColorStop(0, '#1f0a0a');
    bg.addColorStop(0.55, '#3b1c1c');
    bg.addColorStop(1, '#111827');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Radiant light rays on victory
  if (victory) {
    ctx.save();
    ctx.translate(w * 0.5, h * 0.42);
    ctx.rotate(timeSec * 0.16);
    for (let i = 0; i < 12; i++) {
      ctx.rotate((Math.PI * 2) / 12);
      ctx.fillStyle = 'rgba(253, 224, 71, 0.08)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-28, -Math.max(w, h));
      ctx.lineTo(28, -Math.max(w, h));
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Confetti (victory) or slow ash embers (defeat)
  for (let i = 0; i < 36; i++) {
    const px = ((i * 73 + Math.sin(timeSec + i) * 18) % w + w) % w;
    const speed = victory ? (38 + (i % 5) * 12) : (16 + (i % 4) * 6);
    const py = ((timeSec * speed + i * 29) % (h + 20)) - 10;
    if (victory) {
      const cols = ['#fde047', '#fb7185', '#38bdf8', '#4ade80', '#f97316'];
      ctx.fillStyle = cols[i % cols.length];
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(timeSec * 2 + i);
      ctx.fillRect(-4, -2.5, 8, 5);
      ctx.restore();
    } else {
      ctx.fillStyle = 'rgba(248, 113, 113, 0.45)';
      ctx.beginPath();
      ctx.arc(px, h - py, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Rising crest & hero portrait medallion
  const bob = Math.sin(timeSec * 2.2) * 3;
  drawFactionCrest(ctx, info.factionId || 'ohana', w * 0.5 - 64, h * 0.34 + bob, 92);
  ctx.save();
  ctx.beginPath();
  ctx.arc(w * 0.5 + 64, h * 0.34 + bob, 44, 0, Math.PI * 2);
  ctx.fillStyle = '#f5c555';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(w * 0.5 + 64, h * 0.34 + bob, 40, 0, Math.PI * 2);
  ctx.clip();
  drawHeroPortrait(ctx, info.portrait || 'stitch626', w * 0.5 + 24, h * 0.34 - 40 + bob, 80);
  ctx.restore();

  // Heading
  ctx.fillStyle = victory ? '#fde047' : '#f87171';
  ctx.font = '900 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(victory ? t('ceremonyVictory') : t('ceremonyDefeat'), w * 0.5, h * 0.60);

  // Stat cards row
  const stats = [
    { label: t('statDays'), val: info.days || 1 },
    { label: t('statCastles'), val: info.castles || 0 },
    { label: t('statHeroLv'), val: info.heroLevel || 1 },
    { label: t('statArtifacts'), val: info.artifacts || 0 },
  ];
  const cardW = Math.min(130, (w - 60) / 4);
  const startX = w * 0.5 - (cardW * 4 + 24) * 0.5;
  stats.forEach((st, i) => {
    const cx = startX + i * (cardW + 8);
    const cy = h * 0.72;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.strokeStyle = victory ? 'rgba(253, 224, 71, 0.6)' : 'rgba(248, 113, 113, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.fillRect(cx, cy, cardW, 54);
    ctx.strokeRect(cx, cy, cardW, 54);
    ctx.fillStyle = '#fde68a';
    ctx.font = '900 20px sans-serif';
    ctx.fillText(String(st.val), cx + cardW * 0.5, cy + 22);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 10.5px sans-serif';
    ctx.fillText(st.label, cx + cardW * 0.5, cy + 41);
  });
}
