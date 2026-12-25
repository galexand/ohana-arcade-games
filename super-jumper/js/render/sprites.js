// Expressive procedural Canvas 2D sprites for Stitch & Lilo (incl. Plasma Pistol
// & Rideable Spacecraft), 6 Ohana Friends, 10 Villains/Experiments, 3 Bosses,
// Goal Ohana House, Checkpoints, and Grand Councilwoman Golden Medal Ceremony.

import { FRIEND_BY_CODE } from '../data/characters.js';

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
  ctx.closePath(); ctx.fillStyle = color; ctx.fill();
  ctx.restore();
}

export function drawHeroSprite(ctx, p, sx, sy, timeMs) {
  ctx.save();
  ctx.translate(sx, sy);
  if (p.invulnT > 0 && Math.floor(timeMs / 75) % 2 === 0) ctx.globalAlpha = 0.5;
  const miniScale = (p.miniT || 0) > 0 ? 0.68 : 1.0;

  // Dupe purple split-ghost trail
  if ((p.halfPowerT || 0) > 0) {
    ctx.save();
    ctx.globalAlpha *= 0.42;
    ctx.fillStyle = '#a78bfa';
    ctx.beginPath(); ctx.ellipse(-p.facing * 12, -2, 13 * miniScale, 16 * miniScale, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // Sample hyper orange speed streaks
  if ((p.hyperT || 0) > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(249, 115, 22, 0.72)';
    ctx.lineWidth = 2.5;
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath(); ctx.moveTo(-p.facing * 16, k * 10); ctx.lineTo(-p.facing * 32, k * 10); ctx.stroke();
    }
    ctx.restore();
  }

  // Stitch spin-stomp rotation!
  if ((p.spinT || 0) > 0 && p.shipT <= 0) {
    ctx.rotate((1 - p.spinT / 0.42) * Math.PI * 2 * p.facing);
  }
  ctx.scale(p.facing * p.squashX * miniScale, p.squashY * miniScale);

  // Lilo Hibiscus flutter-glide flower halo!
  if (p.gliding && p.heroId === 'lilo') {
    ctx.save();
    drawStar(ctx, 0, -28 + Math.sin(timeMs * 0.025) * 2, 5, 11, 5, '#fb7185');
    ctx.restore();
  }

  // Rideable Galactic Spacecraft!
  if (p.shipT > 0) {
    // Thruster glow
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.ellipse(-26, 4, 14 + Math.sin(timeMs * 0.04) * 4, 6, 0, 0, Math.PI * 2); ctx.fill();
    // Red saucer hull
    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.ellipse(0, 4, 30, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.fillRect(-18, 2, 36, 4);
    // Glass dome
    ctx.fillStyle = 'rgba(186, 230, 253, 0.55)';
    ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, -4, 18, Math.PI, 0); ctx.fill(); ctx.stroke();
  }

  const walk = p.grounded && Math.abs(p.vx) > 20 ? Math.sin(p.animT * 1.4) * 4 : 0;

  if (p.heroId === 'lilo') {
    // Red tropical dress + dark hair + hibiscus
    ctx.fillStyle = '#c68652';
    ctx.fillRect(-7 + walk, 8, 5, 10); ctx.fillRect(2 - walk, 8, 5, 10);
    ctx.fillStyle = '#e11d48';
    ctx.beginPath(); ctx.moveTo(-12, 10); ctx.lineTo(-7, -6); ctx.lineTo(7, -6); ctx.lineTo(12, 10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1f1b18';
    ctx.beginPath(); ctx.ellipse(0, -10, 13, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c68652';
    ctx.beginPath(); ctx.arc(2, -9, 9.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(5, -10, 2.2, 0, Math.PI * 2); ctx.fill();
    drawStar(ctx, -6, -18, 5, 6, 2.8, '#fb7185');
  } else {
    // Cute blue Stitch hero!
    ctx.fillStyle = '#1e40af';
    ctx.beginPath(); ctx.ellipse(-7, -20, 4.5, 12, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(7, -20, 4.5, 12, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f472b6';
    ctx.beginPath(); ctx.ellipse(7, -19, 2.3, 7, 0.4, 0, Math.PI * 2); ctx.fill();
    // Legs
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(-8 + walk, 9, 6, 9); ctx.fillRect(2 - walk, 9, 6, 9);
    // Body & head
    ctx.fillStyle = '#2563eb';
    rRect(ctx, -12, -6, 24, 18, 8); ctx.fill();
    ctx.beginPath(); ctx.ellipse(1, -10, 13, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#93c5fd';
    ctx.beginPath(); ctx.ellipse(3, 3, 7, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(6, -10, 5, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.ellipse(7, -10, 3, 3.8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(6, -11.5, 1.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f2557'; ctx.beginPath(); ctx.ellipse(12, -6, 3.5, 2.5, 0, 0, Math.PI * 2); ctx.fill();
  }

  // Plasma Pistol when armed
  if (p.pistolAmmo > 0 && p.shipT <= 0) {
    ctx.fillStyle = '#38bdf8'; rRect(ctx, 10, -2, 14, 6, 2); ctx.fill();
    ctx.fillStyle = '#fde047'; ctx.fillRect(21, -1, 4, 4);
  }

  // Jumba Shield Bubble
  if (p.shield) {
    ctx.fillStyle = 'rgba(168, 85, 247, 0.2)';
    ctx.strokeStyle = 'rgba(216, 180, 254, 0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, -2, 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  // Mertle nap Zzz / Amnesio dizzy stars
  if (p.napT > 0) {
    ctx.fillStyle = '#fef08a'; ctx.font = '900 13px sans-serif'; ctx.fillText('Zzz', -4, -30);
  }
  if ((p.confusedT || 0) > 0) {
    for (let s = 0; s < 3; s++) {
      const ang = timeMs * 0.008 + (s * Math.PI * 2) / 3;
      drawStar(ctx, Math.cos(ang) * 14, -28 + Math.sin(ang) * 5, 4, 4.5, 2, '#fde047');
    }
  }
  ctx.restore();
}

export function drawFriendSprite(ctx, code, sx, sy, timeMs) {
  const fr = FRIEND_BY_CODE[code] || FRIEND_BY_CODE.N;
  const bob = Math.sin(timeMs * 0.005 + sx * 0.03) * 5;
  ctx.save();
  ctx.translate(sx, sy + bob);
  ctx.fillStyle = fr.color;
  ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.font = '18px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(fr.icon, 0, 1);
  ctx.restore();
}

export function drawEnemySprite(ctx, en, sx, sy, timeMs) {
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(en.facing, 1);
  const bob = Math.sin(en.animT) * 2.5;

  switch (en.code) {
    case 'H': // Hämsterviel
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath(); ctx.ellipse(-5, -18 + bob, 4, 10, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(5, -18 + bob, 4, 10, 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, bob, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ef4444'; ctx.fillRect(-10, 6 + bob, 20, 10);
      ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(5, -3 + bob, 2.5, 0, Math.PI * 2); ctx.fill();
      break;
    case 'G': // Gantu bruiser
      ctx.fillStyle = '#334155'; rRect(ctx, -18, -20 + bob, 36, 36, 8); ctx.fill();
      ctx.fillStyle = '#ef4444'; ctx.fillRect(-16, -2 + bob, 32, 8);
      ctx.fillStyle = '#94a3b8'; ctx.beginPath(); ctx.arc(2, -16 + bob, 13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#facc15'; ctx.fillRect(4, -18 + bob, 6, 4);
      break;
    case 'R': // Leroy red clone
      ctx.fillStyle = '#dc2626';
      ctx.beginPath(); ctx.ellipse(-6, -20 + bob, 4, 11, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(6, -20 + bob, 4, 11, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -4 + bob, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(6, -6 + bob, 3, 0, Math.PI * 2); ctx.fill();
      break;
    case 'B': // Reuben sandwich thrower
      ctx.fillStyle = '#eab308';
      ctx.beginPath(); ctx.ellipse(-6, -16 + bob, 4, 10, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(6, -16 + bob, 4, 10, 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -2 + bob, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#78350f'; ctx.fillRect(6, -2 + bob, 12, 6);
      break;
    case 'T': // Mertle
      ctx.fillStyle = '#f472b6'; rRect(ctx, -11, -4 + bob, 22, 18, 6); ctx.fill();
      ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.arc(0, -10 + bob, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0f172a'; ctx.fillRect(-10, -16 + bob, 20, 4);
      break;
    default: {
      // Experiments: Babyfier(1), Sample(2), Amnesio(3), Fibber(0), Dupe(4)
      const col = en.code === '1' ? '#c084fc' : en.code === '3' ? '#38bdf8' : en.code === '2' ? '#f97316' : en.code === '0' ? '#84cc16' : '#a78bfa';
      // Distinct ears/antenna silhouette per experiment
      ctx.fillStyle = col;
      if (en.code === '3') { // Amnesio swirl antenna
        ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, -16 + bob); ctx.lineTo(0, -26 + bob); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, -28 + bob, 4, 0, Math.PI * 2); ctx.fill();
      } else if (en.code === '2') { // Sample tall ears
        ctx.beginPath(); ctx.ellipse(-6, -18 + bob, 3, 9, -0.3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(6, -18 + bob, 3, 9, 0.3, 0, Math.PI * 2); ctx.fill();
      } else if (en.code === '1') { // Babyfier cute pacifier tuft
        ctx.beginPath(); ctx.arc(0, -16 + bob, 5, 0, Math.PI * 2); ctx.fill();
      } else if (en.code === '4') { // Dupe twin horns
        ctx.beginPath(); ctx.moveTo(-8, -14 + bob); ctx.lineTo(-12, -24 + bob); ctx.lineTo(-2, -16 + bob); ctx.fill();
        ctx.beginPath(); ctx.moveTo(8, -14 + bob); ctx.lineTo(12, -24 + bob); ctx.lineTo(2, -16 + bob); ctx.fill();
      }
      ctx.beginPath(); ctx.arc(0, -2 + bob, 15, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.arc(5, -5 + bob, 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '900 10px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(en.code, 0, 8 + bob);
      break;
    }
  }
  if (en.flashT > 0) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.beginPath(); ctx.arc(0, -2 + bob, 18, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function drawBossSprite(ctx, boss, sx, sy, timeMs) {
  ctx.save();
  ctx.translate(sx, sy);
  const pulse = 1 + Math.sin(timeMs * 0.008) * 0.04;
  ctx.scale(pulse, pulse);

  const hull = boss.kind === 'leroy' ? '#991b1b' : boss.kind === 'hamster' ? '#e2e8f0' : '#334155';
  const trim = boss.kind === 'leroy' ? '#fde047' : boss.kind === 'hamster' ? '#ef4444' : '#38bdf8';

  // Pre-shot charge telegraph glow!
  if ((boss.chargeT || 0) > 0) {
    const cg = ctx.createRadialGradient(0, 12, 6, 0, 12, 48);
    cg.addColorStop(0, 'rgba(254, 240, 138, 0.92)');
    cg.addColorStop(1, 'transparent');
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.arc(0, 12, 48, 0, Math.PI * 2); ctx.fill();
  }

  // Hover thruster
  ctx.fillStyle = '#f97316';
  ctx.beginPath(); ctx.ellipse(0, 34, 22, 8 + Math.sin(timeMs * 0.03) * 3, 0, 0, Math.PI * 2); ctx.fill();

  // Main chassis
  ctx.fillStyle = hull;
  ctx.beginPath(); ctx.ellipse(0, 6, 40, 26, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = trim; ctx.lineWidth = 4; ctx.stroke();

  // Cockpit dome + distinct pilot silhouette
  ctx.fillStyle = boss.phase === 2 ? '#ef4444' : '#38bdf8';
  ctx.beginPath(); ctx.arc(0, -14, 20, Math.PI, 0); ctx.fill();
  ctx.fillStyle = boss.kind === 'leroy' ? '#dc2626' : boss.kind === 'hamster' ? '#f8fafc' : '#64748b';
  ctx.beginPath(); ctx.arc(0, -18, 9, 0, Math.PI * 2); ctx.fill();
  if (boss.kind === 'leroy' || boss.kind === 'hamster') {
    ctx.beginPath(); ctx.ellipse(-6, -26, 3, 8, -0.25, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(6, -26, 3, 8, 0.25, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#0f172a';
  ctx.beginPath(); ctx.arc(-4, -18, 2, 0, Math.PI * 2); ctx.arc(4, -18, 2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(-8, -6, 4, 0, Math.PI * 2); ctx.arc(8, -6, 4, 0, Math.PI * 2); ctx.fill();

  if (boss.flashT > 0) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath(); ctx.ellipse(0, 2, 42, 30, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function drawOhanaHouseGoal(ctx, sx, sy) {
  ctx.save();
  ctx.translate(sx, sy);
  // Warm Hawaiian house on stilts
  ctx.fillStyle = '#92400e'; ctx.fillRect(-34, -18, 68, 18);
  ctx.fillStyle = '#fde68a'; ctx.fillRect(-32, -62, 64, 46);
  ctx.fillStyle = '#0f766e';
  ctx.beginPath(); ctx.moveTo(-42, -60); ctx.lineTo(0, -96); ctx.lineTo(42, -60); ctx.closePath(); ctx.fill();
  // Door & glowing windows
  ctx.fillStyle = '#78350f'; rRect(ctx, -10, -40, 20, 24, 4); ctx.fill();
  ctx.fillStyle = '#38bdf8'; ctx.fillRect(-26, -50, 12, 12); ctx.fillRect(14, -50, 12, 12);
  drawStar(ctx, 0, -104, 5, 11, 5, '#facc15');
  ctx.restore();
}

export function drawCeremonyCanvas(canvas, timeMs) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#0f172a'); bg.addColorStop(0.55, '#581c87'); bg.addColorStop(1, '#db2777');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);

  // Hash-scattered confetti (no diagonal lattice!)
  for (let i = 0; i < 42; i++) {
    const rx = Math.abs(Math.sin(i * 127.1 + 311.7) * 43758.5453) % 1;
    const ry = Math.abs(Math.sin(i * 269.5 + 183.3) * 43758.5453) % 1;
    const speed = 0.025 + (i % 4) * 0.012;
    const cx = (rx * w + Math.sin(timeMs * 0.002 + i) * 14 + w) % w;
    const cy = (ry * h + timeMs * speed) % h;
    ctx.fillStyle = ['#fde047', '#38bdf8', '#4ade80', '#f472b6', '#fb923c'][i % 5];
    ctx.fillRect(cx, cy, 7, 4);
  }

  // Glowing Grand Councilwoman Golden Medal
  const my = h * 0.34 + Math.sin(timeMs * 0.004) * 6;
  const mg = ctx.createRadialGradient(w * 0.5, my, 8, w * 0.5, my, 86);
  mg.addColorStop(0, 'rgba(255,240,140,0.9)'); mg.addColorStop(1, 'transparent');
  ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(w * 0.5, my, 86, 0, Math.PI * 2); ctx.fill();
  drawStar(ctx, w * 0.5, my, 10, 42, 24, '#facc15');
  drawStar(ctx, w * 0.5, my, 10, 24, 13, '#fff7cc');

  // Stitch & Lilo celebrating below!
  const fakeS = { heroId: 'stitch', facing: 1, squashX: 1, squashY: 1, grounded: true, vx: 0, animT: timeMs * 0.01, invulnT: 0, pistolAmmo: 0, shipT: 0, shield: false, napT: 0 };
  const fakeL = { ...fakeS, heroId: 'lilo', facing: -1 };
  drawHeroSprite(ctx, fakeS, w * 0.36, h * 0.78 - Math.abs(Math.sin(timeMs * 0.006)) * 14, timeMs);
  drawHeroSprite(ctx, fakeL, w * 0.64, h * 0.78 - Math.abs(Math.cos(timeMs * 0.006)) * 14, timeMs);
}
