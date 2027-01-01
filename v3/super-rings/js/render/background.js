import { halton } from '../../../shared/engine.js';
import { HORIZON_FRAC } from '../engine/camera.js';

const STARS = Array.from({ length: 96 }, (_, i) => ({
  x: halton(i + 1, 2),
  y: halton(i + 1, 3) * 0.95,
  r: 1 + (i % 3) * 0.68,
  phase: i * 0.65,
}));

export function drawBackground(ctx, theme, W, H, tSec) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, theme.sky[0]);
  grad.addColorStop(0.45, theme.sky[1]);
  grad.addColorStop(1, theme.sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  const horizonY = H * HORIZON_FRAC;

  if (theme.stars) {
    ctx.save();
    for (const s of STARS) {
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(tSec * 1.9 + s.phase));
      ctx.globalAlpha = tw;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(s.x * W, s.y * horizonY, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Sun / synthwave orb on horizon (zero shadowBlur — crisp radial halo!)
  if (theme.sun) {
    const sunR = Math.min(W, H) * 0.14;
    const sunY = horizonY - sunR * 0.25;
    ctx.save();
    const halo = ctx.createRadialGradient(W / 2, sunY, sunR * 0.85, W / 2, sunY, sunR * 1.75);
    halo.addColorStop(0, theme.id === 'neon' ? 'rgba(251, 113, 133, 0.36)' : 'rgba(251, 146, 60, 0.34)');
    halo.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(W / 2, sunY, sunR * 1.75, 0, Math.PI * 2);
    ctx.fill();

    const sg = ctx.createLinearGradient(W / 2, sunY - sunR, W / 2, sunY + sunR);
    if (theme.id === 'neon') {
      sg.addColorStop(0, '#fde047');
      sg.addColorStop(0.55, '#fb7185');
      sg.addColorStop(1, '#c026d3');
    } else {
      sg.addColorStop(0, '#fef9c3');
      sg.addColorStop(1, '#fb923c');
    }
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(W / 2, sunY, sunR, 0, Math.PI * 2);
    ctx.fill();
    if (theme.id === 'neon') {
      ctx.fillStyle = theme.sky[1];
      for (let i = 0; i < 4; i++) {
        ctx.fillRect(W / 2 - sunR, sunY + i * 11, sunR * 2, 3.5);
      }
    }
    ctx.restore();
  } else {
    // Ringed planet silhouette in space theme
    const px = W * 0.78;
    const py = horizonY * 0.45;
    const pr = Math.min(W, H) * 0.055;
    ctx.save();
    ctx.fillStyle = 'rgba(139, 92, 246, 0.35)';
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(125, 252, 255, 0.34)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(px, py, pr * 1.9, pr * 0.4, -0.25, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Soft drifting clouds for Sky & Sunset (clean moveTo subpaths without chord lines)
  if (theme.clouds) {
    ctx.save();
    ctx.fillStyle = theme.id === 'sky' ? 'rgba(255,255,255,0.45)' : 'rgba(254,215,170,0.22)';
    for (let i = 0; i < 5; i++) {
      const cx = ((i * W * 0.28 + tSec * 12) % (W + 180)) - 90;
      const cy = horizonY * (0.28 + (i % 3) * 0.22);
      ctx.beginPath();
      ctx.ellipse(cx, cy, 62, 18, 0, 0, Math.PI * 2);
      ctx.moveTo(cx + 34 + 42, cy - 8);
      ctx.ellipse(cx + 34, cy - 8, 42, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Horizon atmospheric glow
  const hg = ctx.createLinearGradient(0, horizonY - 46, 0, horizonY + 46);
  hg.addColorStop(0, 'rgba(255,255,255,0)');
  hg.addColorStop(0.5, `${theme.line}38`);
  hg.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = hg;
  ctx.fillRect(0, horizonY - 46, W, 92);
}
