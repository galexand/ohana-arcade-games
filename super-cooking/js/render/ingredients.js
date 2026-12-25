export function drawIngredient(ctx, id, x, y, r = 28) {
  ctx.save();
  ctx.translate(x, y);
  const s = r / 28;
  ctx.scale(s, s);

  switch (id) {
    case 'pineapple':
      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(0, 6, 15, 19, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-10, -2); ctx.lineTo(10, 14);
      ctx.moveTo(-10, 14); ctx.lineTo(10, -2);
      ctx.stroke();
      ctx.fillStyle = '#16a34a';
      for (const a of [-0.55, 0, 0.55]) {
        ctx.beginPath(); ctx.ellipse(Math.sin(a) * 6, -18, 4.2, 11, a, 0, Math.PI * 2); ctx.fill();
      }
      break;
    case 'sugar':
      ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-14, -16); ctx.lineTo(14, -16); ctx.lineTo(11, 18); ctx.lineTo(-11, 18); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#38bdf8'; ctx.fillRect(-14, -19, 28, 6);
      ctx.fillStyle = '#0284c7'; ctx.font = '900 9px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillText('SUGAR', 0, 6);
      break;
    case 'flour':
      ctx.fillStyle = '#fef3c7'; ctx.strokeStyle = '#d6d3d1'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.roundRect(-14, -16, 28, 34, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#dc2626'; ctx.font = '900 13px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('F', 0, 2);
      break;
    case 'egg':
      ctx.fillStyle = '#fffbeb'; ctx.strokeStyle = '#d97706'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.ellipse(0, 2, 13, 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.arc(-4, -4, 3, 0, Math.PI * 2); ctx.fill();
      break;
    case 'milk':
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-9, -19); ctx.lineTo(9, -19); ctx.lineTo(13, -7); ctx.lineTo(13, 19); ctx.lineTo(-13, 19); ctx.lineTo(-13, -7); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0ea5e9'; ctx.fillRect(-13, 0, 26, 8);
      break;
    case 'bread':
      ctx.fillStyle = '#d97706'; ctx.strokeStyle = '#92400e'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-16, 12); ctx.lineTo(-16, -4); ctx.quadraticCurveTo(0, -22, 16, -4); ctx.lineTo(16, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.roundRect(-13, 2, 26, 8, 3); ctx.fill();
      break;
    case 'cheese':
      ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#ca8a04'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-16, 14); ctx.lineTo(0, -16); ctx.lineTo(16, 14); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ca8a04';
      ctx.beginPath(); ctx.arc(-4, 6, 2.3, 0, Math.PI * 2); ctx.arc(4, 0, 2.6, 0, Math.PI * 2); ctx.fill();
      break;
    case 'tomato':
      ctx.fillStyle = '#ef4444'; ctx.strokeStyle = '#b91c1c'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(0, 3, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#16a34a';
      ctx.beginPath(); ctx.arc(0, -11, 5, 0, Math.PI * 2); ctx.fill();
      break;
    case 'onion':
      ctx.fillStyle = '#e9d5ff'; ctx.strokeStyle = '#9333ea'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(0, 4, 15, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#a855f7'; ctx.beginPath(); ctx.moveTo(-6, -10); ctx.quadraticCurveTo(0, 4, -4, 18); ctx.stroke();
      break;
    case 'carrot':
      ctx.fillStyle = '#f97316'; ctx.strokeStyle = '#c2410c'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-11, -10); ctx.lineTo(11, -10); ctx.lineTo(0, 20); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#16a34a';
      for (const a of [-0.45, 0, 0.45]) ctx.beginPath(), ctx.ellipse(Math.sin(a) * 5, -16, 3.2, 8.5, a, 0, Math.PI * 2), ctx.fill();
      break;
    case 'butter':
      ctx.fillStyle = '#fde047'; ctx.strokeStyle = '#ca8a04'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(-16, -8, 32, 16, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e2e8f0'; ctx.beginPath(); ctx.ellipse(0, 12, 19, 5, 0, 0, Math.PI * 2); ctx.fill();
      break;
    case 'spaghetti':
      ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath(); ctx.moveTo(i * 5, -16); ctx.quadraticCurveTo(i * 5 + 5, 0, i * 5, 16); ctx.stroke();
      }
      ctx.fillStyle = '#ef4444'; ctx.fillRect(-15, -4, 30, 6);
      break;
    default:
      ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
      break;
  }
  ctx.restore();
}

export function drawHibiscus(ctx, x, y, r = 14) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#f43f5e';
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * r * 0.48, Math.sin(a) * r * 0.48, r * 0.42, r * 0.52, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fde047';
  ctx.beginPath(); ctx.arc(0, 0, r * 0.25, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
