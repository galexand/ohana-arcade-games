import { drawConfettiOverlay, hash01 } from '../../../shared/engine.js';
import { stepVessel } from '../data/recipes.js';
import { t } from '../i18n.js';
import { drawChef, drawCustomer } from './characters.js';
import { drawHibiscus, drawIngredient } from './ingredients.js';

export function getCounterRects(counter, viewW, viewH) {
  const cols = Math.min(3, Math.max(1, counter.length));
  const rows = Math.ceil(counter.length / cols);
  const top = viewH * 0.66;
  const areaW = Math.min(680, viewW * 0.9);
  const left = (viewW - areaW) * 0.5;
  const cw = areaW / cols;
  const ch = Math.min(106, (viewH * 0.28) / rows);
  return counter.map((item, i) => {
    const r = Math.floor(i / cols);
    const c = i % cols;
    const x = left + c * cw + 6;
    const y = top + r * ch + 5;
    return { ...item, x, y, w: cw - 12, h: ch - 10, cx: x + (cw - 12) * 0.5, cy: y + (ch - 10) * 0.5 };
  });
}

function drawBackdrop(ctx, viewW, viewH, time, feverActive) {
  const grad = ctx.createLinearGradient(0, 0, 0, viewH);
  grad.addColorStop(0, feverActive ? '#38bdf8' : '#7dd3fc');
  grad.addColorStop(0.45, '#e0f2fe');
  grad.addColorStop(0.58, '#fef3c7');
  grad.addColorStop(1, feverActive ? '#fde047' : '#fcd34d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, viewW, viewH);

  // Hawaiian ocean window
  const wx = viewW * 0.5;
  const wy = Math.max(198, viewH * 0.28);
  const ww = Math.min(340, viewW * 0.42);
  const wh = Math.min(138, viewH * 0.19);
  ctx.save();
  ctx.fillStyle = '#0ea5e9';
  ctx.fillRect(wx - ww * 0.5, wy - wh * 0.5, ww, wh);
  ctx.fillStyle = '#bae6fd';
  ctx.fillRect(wx - ww * 0.5, wy - wh * 0.5, ww, wh * 0.52);
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(wx + ww * 0.3, wy - wh * 0.2, 22, 0, Math.PI * 2);
  ctx.fill();

  const sway = Math.sin(time * 1.4) * 5;
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(wx - ww * 0.34, wy + wh * 0.5);
  ctx.quadraticCurveTo(wx - ww * 0.38, wy, wx - ww * 0.28 + sway, wy - wh * 0.28);
  ctx.stroke();
  ctx.fillStyle = '#16a34a';
  for (let i = 0; i < 4; i++) {
    const a = -Math.PI * 0.5 + (i - 1.5) * 0.55;
    ctx.beginPath();
    ctx.ellipse(wx - ww * 0.28 + sway + Math.cos(a) * 18, wy - wh * 0.28 + Math.sin(a) * 10, 20, 6, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 10;
  ctx.strokeRect(wx - ww * 0.5, wy - wh * 0.5, ww, wh);
  ctx.restore();

  // Wooden counter slab
  const cty = viewH * 0.60;
  ctx.fillStyle = '#92400e';
  ctx.fillRect(0, cty, viewW, viewH - cty);
  ctx.fillStyle = '#b45309';
  ctx.fillRect(0, cty, viewW, 20);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.fillRect(0, cty, viewW, 4);
  ctx.strokeStyle = 'rgba(69, 26, 3, 0.25)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 6; i++) {
    const px = (viewW / 6) * i;
    ctx.beginPath();
    ctx.moveTo(px, cty + 20);
    ctx.lineTo(px, viewH);
    ctx.stroke();
  }
}

function drawVessel(ctx, vessel, cx, cy, s, burnerOn, time) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);

  if (burnerOn) {
    // Smooth procedural gas flame (zero Math.random() flicker!)
    ctx.fillStyle = 'rgba(56, 189, 248, 0.74)';
    for (let i = -4; i <= 4; i++) {
      const fl = 14 + Math.sin(time * 22 + i * 1.9) * 4;
      ctx.beginPath();
      ctx.ellipse(i * 18, 42, 7, fl, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(251, 146, 60, 0.68)';
    for (let i = -3; i <= 3; i++) {
      const fl = 10 + Math.cos(time * 26 + i * 2.3) * 3;
      ctx.beginPath();
      ctx.ellipse(i * 22, 46, 5, fl, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (vessel === 'board') {
    ctx.fillStyle = '#d97706'; ctx.strokeStyle = '#78350f'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(-130, -26, 260, 68, 16); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath(); ctx.roundRect(-118, -18, 236, 50, 12); ctx.fill();
  } else if (vessel === 'pot') {
    ctx.fillStyle = '#64748b'; ctx.strokeStyle = '#334155'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(-95, -24, 190, 86, 18); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#475569';
    ctx.beginPath(); ctx.ellipse(0, -22, 95, 22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath(); ctx.ellipse(0, -22, 82, 16, 0, 0, Math.PI * 2); ctx.fill();
  } else if (vessel === 'pan') {
    ctx.fillStyle = '#1e293b';
    ctx.beginPath(); ctx.roundRect(80, 0, 96, 14, 7); ctx.fill();
    ctx.fillStyle = '#334155'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(0, 12, 106, 40, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#475569';
    ctx.beginPath(); ctx.ellipse(0, 6, 86, 30, 0, 0, Math.PI * 2); ctx.fill();
  } else if (vessel === 'plate') {
    ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(0, 14, 106, 40, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, 14, 78, 28, 0, 0, Math.PI * 2); ctx.stroke();
  } else {
    ctx.fillStyle = '#f1f5f9'; ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(0, -6, 96, 62, 0, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath(); ctx.ellipse(0, -6, 96, 30, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath(); ctx.ellipse(0, -6, 78, 22, 0, 0, Math.PI * 2); ctx.fill();
  }

  ctx.restore();
}

function drawBanner(ctx, viewW, title, sub, feverActive = false) {
  const bw = Math.min(580, viewW * 0.9);
  const bx = (viewW - bw) * 0.5;
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
  ctx.strokeStyle = feverActive ? '#facc15' : 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = feverActive ? 2.2 : 1.5;
  ctx.beginPath(); ctx.roundRect(bx, 68, bw, 56, 16); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fde047';
  ctx.font = '900 18px system-ui,sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(title, viewW * 0.5, 86);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 13px system-ui,sans-serif';
  ctx.fillText(sub, viewW * 0.5, 108);
  ctx.restore();
}

export function renderKitchen(ctx, state, viewW, viewH, celebrateT = 0) {
  drawBackdrop(ctx, viewW, viewH, state.time, state.feverActive);

  const cx = viewW * 0.5;
  const cy = viewH * 0.53;
  const s = Math.min(1.18, Math.max(0.75, Math.min(viewW, viewH) / 620));

  drawChef(ctx, state.chef || 'capy', cx, viewH * 0.42, s * 1.15, state.capyMood, state.time, state.feverActive);

  const custX = Math.max(66, viewW * 0.14);
  const custY = viewH * 0.36;
  const bounce = state.phase === 'intro' ? Math.abs(Math.sin(state.time * 6)) * 7 : 0;
  drawCustomer(ctx, state.recipe.customer, custX, custY, s * 0.92, bounce, state.tipMeter ?? 1.0);

  if (state.phase === 'title') return;

  const vessel = stepVessel(state.recipe, state.step);
  const burnerOn = Boolean(state.act && (state.act.kind === 'fry' || (state.act.kind === 'boil' && state.act.burnerOn)));
  drawVessel(ctx, vessel, cx, cy, s, burnerOn, state.time);

  if (state.bowlItems.length > 0 && vessel !== 'board') {
    const rot = state.act?.kind === 'mix' ? state.act.spoonRot : 0;
    state.bowlItems.forEach((id, i) => {
      const a = rot + (i / state.bowlItems.length) * Math.PI * 2;
      drawIngredient(ctx, id, cx + Math.cos(a) * 34 * s, cy - 6 * s + Math.sin(a) * 12 * s, 16 * s);
    });
  }

  if (state.flyingIng) {
    const f = state.flyingIng;
    const u = Math.min(1, f.t / f.dur);
    const fx = f.sx * viewW + (cx - f.sx * viewW) * u;
    const fy = f.sy * viewH + (cy - f.sy * viewH) * u - Math.sin(u * Math.PI) * 130;
    drawIngredient(ctx, f.id, fx, fy, 26 * s);
  }

  if (state.phase === 'intro') {
    drawBanner(ctx, viewW, `${t('wants')} ${t(`rec_${state.recipe.idx}`)}`, t('tapToCook'), state.feverActive);
  } else if (state.phase === 'ing') {
    drawBanner(ctx, viewW, `${t('putIn')} ${t(`ing_${state.target}`)}`, t('controlsTip'), state.feverActive);
    const rects = getCounterRects(state.counter, viewW, viewH);
    rects.forEach((rc, i) => {
      const wob = rc.wob > 0 ? Math.sin(rc.wob * 45) * 6 : 0;
      ctx.save();
      ctx.fillStyle = 'rgba(255, 253, 245, 0.95)';
      ctx.strokeStyle = rc.wob > 0 ? '#ef4444' : '#cbd5e1';
      ctx.lineWidth = rc.wob > 0 ? 3 : 2;
      ctx.beginPath(); ctx.roundRect(rc.x + wob, rc.y, rc.w, rc.h, 14); ctx.fill(); ctx.stroke();
      drawIngredient(ctx, rc.id, rc.cx + wob, rc.cy - 8, Math.min(rc.w, rc.h) * 0.28);
      ctx.fillStyle = '#1e293b';
      ctx.font = '800 12px system-ui,sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(t(`ing_${rc.id}`), rc.cx + wob, rc.y + rc.h - 10);
      ctx.fillStyle = '#64748b';
      ctx.font = '800 10px system-ui,sans-serif';
      ctx.fillText(String(i + 1), rc.x + 12 + wob, rc.y + 14);
      ctx.restore();
    });
  } else if (state.phase === 'act' && state.act) {
    const a = state.act;
    const barW = Math.min(380, viewW * 0.78);
    const barX = (viewW - barW) * 0.5;
    const barY = viewH * 0.73;

    if (a.kind === 'chop') {
      drawBanner(ctx, viewW, t('chopTitle'), t('chopHint', { n: a.cutsDone + 1 }), state.feverActive);
      const ingId = state.bowlItems[0] || 'carrot';
      drawIngredient(ctx, ingId, cx, cy, 42 * s);
      for (let i = 0; i < a.cutsTotal; i++) {
        const tx = barX + a.targets[i] * barW;
        ctx.strokeStyle = i < a.cutsDone ? '#22c55e' : (i === a.cutsDone ? '#fde047' : 'rgba(255,255,255,0.4)');
        ctx.lineWidth = i === a.cutsDone ? 4 : 2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath(); ctx.moveTo(tx, barY - 12); ctx.lineTo(tx, barY + 38); ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(15,23,42,0.74)';
      ctx.beginPath(); ctx.roundRect(barX, barY, barW, 26, 13); ctx.fill();
      const kx = barX + a.cursor * barW;
      ctx.fillStyle = a.missFlash > 0 ? '#ef4444' : '#f8fafc';
      ctx.beginPath(); ctx.roundRect(kx - 5, barY - 10, 10, 46, 5); ctx.fill();
    } else if (a.kind === 'mix') {
      drawBanner(ctx, viewW, t('mixTitle'), t('mixHint'), state.feverActive);
      ctx.save();
      ctx.translate(cx, cy - 6 * s);
      ctx.rotate(a.spoonRot);
      ctx.strokeStyle = '#78350f'; ctx.lineWidth = 7 * s; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -52 * s); ctx.stroke();
      ctx.fillStyle = '#d97706'; ctx.beginPath(); ctx.ellipse(26 * s, 0, 15 * s, 10 * s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.fillStyle = 'rgba(15,23,42,0.74)'; ctx.beginPath(); ctx.roundRect(barX, barY, barW, 24, 12); ctx.fill();
      ctx.fillStyle = '#4ade80'; ctx.beginPath(); ctx.roundRect(barX, barY, barW * (a.progress / 100), 24, 12); ctx.fill();
    } else if (a.kind === 'boil') {
      drawBanner(ctx, viewW, t('boilTitle'), t('boilHint'), state.feverActive);
      for (let i = 0; i < 7; i++) {
        const bt = (state.time * 40 + i * 11) % 36;
        ctx.fillStyle = a.foamTimer > 0 ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.65)';
        ctx.beginPath(); ctx.arc(cx + (i - 3) * 18 * s, cy - 26 * s - bt, (a.foamTimer > 0 ? 11 : 5) * s, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = 'rgba(15,23,42,0.78)'; ctx.beginPath(); ctx.roundRect(barX, barY, barW, 26, 13); ctx.fill();
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(barX + a.zoneMin * barW, barY + 2, (a.zoneMax - a.zoneMin) * barW, 22);
      ctx.fillStyle = a.temp > a.zoneMax ? '#ef4444' : '#facc15';
      ctx.fillRect(barX + a.temp * barW - 4, barY - 6, 8, 38);
      ctx.fillStyle = 'rgba(15,23,42,0.65)'; ctx.beginPath(); ctx.roundRect(barX, barY + 38, barW, 13, 7); ctx.fill();
      ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.roundRect(barX, barY + 38, barW * (a.simmerProgress / 100), 13, 7); ctx.fill();
    } else if (a.kind === 'fry') {
      drawBanner(ctx, viewW, t('fryTitle'), t('fryHint', { n: a.side + 1 }), state.feverActive);
      const flipArc = Math.sin(a.flipAnim * Math.PI) * 95 * s;
      const fill = a.heat < 0.45 ? '#fde68a' : (a.heat < 0.78 ? '#d97706' : '#451a03');
      ctx.save();
      ctx.translate(cx, cy - flipArc);
      ctx.scale(1, Math.max(0.25, Math.abs(Math.cos(a.flipAnim * Math.PI))));
      ctx.fillStyle = fill;
      ctx.beginPath(); ctx.ellipse(0, 0, 56 * s, 34 * s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      if (a.smokeTimer > 0) {
        ctx.fillStyle = 'rgba(100,116,139,0.58)';
        const drift = (1 - a.smokeTimer / 0.9) * 38;
        for (let i = 0; i < 6; i++) {
          const sx = cx + (hash01(i * 19 + 3) - 0.5) * 76;
          const sy = cy - 24 - drift - hash01(i * 31 + 7) * 28;
          ctx.beginPath();
          ctx.arc(sx, sy, 13, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.fillStyle = 'rgba(15,23,42,0.78)'; ctx.beginPath(); ctx.roundRect(barX, barY, barW, 24, 12); ctx.fill();
      ctx.fillStyle = '#facc15'; ctx.fillRect(barX + a.zoneMin * barW, barY + 2, (a.zoneMax - a.zoneMin) * barW, 20);
      ctx.fillStyle = '#fff'; ctx.fillRect(barX + a.heat * barW - 3, barY - 6, 6, 36);
    } else if (a.kind === 'garnish') {
      drawBanner(ctx, viewW, t('garnishTitle'), t('garnishHint'), state.feverActive);
      drawIngredient(ctx, state.recipe.icon, cx, cy, 34 * s);
      const gx = barX + a.pos * barW;
      drawHibiscus(ctx, gx, cy - 72 * s, 20 * s);
      ctx.fillStyle = 'rgba(15,23,42,0.75)'; ctx.beginPath(); ctx.roundRect(barX, barY, barW, 22, 11); ctx.fill();
      const halfW = 0.08 + (a.chopBonus || 0) * 0.7;
      ctx.fillStyle = '#22c55e'; ctx.fillRect(barX + (0.5 - halfW) * barW, barY + 2, halfW * 2 * barW, 18);
      ctx.fillStyle = '#f43f5e'; ctx.fillRect(gx - 4, barY - 6, 8, 34);
    }
  }

  for (const p of state.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  for (const c of state.callouts) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, (c.life / c.maxLife) * 1.4));
    ctx.font = '900 26px system-ui,sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.strokeStyle = 'rgba(15,23,42,0.86)'; ctx.lineWidth = 6;
    const txt = t(c.key, c.vars || null);
    ctx.strokeText(txt, c.x * viewW, c.y * viewH);
    ctx.fillStyle = c.color;
    ctx.fillText(txt, c.x * viewW, c.y * viewH);
    ctx.restore();
  }

  if (celebrateT > 0) {
    drawConfettiOverlay(ctx, viewW, viewH, celebrateT, 44);
  }
}
