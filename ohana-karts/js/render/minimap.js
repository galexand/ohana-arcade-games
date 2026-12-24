// Closed-loop 2D track mini-map derived directly from segment curvature.

import { sampleMinimapPos } from '../data/tracks.js';

export function drawMinimap(ctx, track, racers, x, y, size) {
  const pts = track.minimapPoints;
  if (!pts || pts.length < 3) return;
  const pad = size * 0.14;
  const inner = size - pad * 2;

  ctx.save();
  // Translucent dark badge background
  ctx.fillStyle = 'rgba(10, 14, 34, 0.64)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(x, y, size, size, 16) : ctx.rect(x, y, size, size);
  ctx.fill();
  ctx.stroke();

  // Track outline
  ctx.beginPath();
  pts.forEach((pt, idx) => {
    const px = x + pad + pt.x * inner;
    const py = y + pad + pt.y * inner;
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = Math.max(4, size * 0.055);
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = Math.max(2, size * 0.025);
  ctx.stroke();

  // Finish line dot
  const start = pts[0];
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(x + pad + start.x * inner, y + pad + start.y * inner, Math.max(3, size * 0.045), 0, Math.PI * 2);
  ctx.fill();

  // Racer dots (AI first, humans on top)
  const ordered = racers.slice().sort((a, b) => (a.isHuman ? 1 : 0) - (b.isHuman ? 1 : 0));
  for (const r of ordered) {
    const pos = sampleMinimapPos(track, r.z);
    const rx = x + pad + pos.x * inner;
    const ry = y + pad + pos.y * inner;
    const rad = r.isHuman ? Math.max(5, size * 0.068) : Math.max(3.5, size * 0.044);
    ctx.fillStyle = r.def.accent || '#38bdf8';
    ctx.beginPath();
    ctx.arc(rx, ry, rad, 0, Math.PI * 2);
    ctx.fill();
    if (r.isHuman) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawTrackThumbnail(canvas, track) {
  if (!canvas || !track) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, track.skyTop);
  bg.addColorStop(1, track.skyHorizon);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const pts = track.minimapPoints;
  const pad = 16;
  const inner = Math.min(w, h) - pad * 2;
  const ox = (w - inner) / 2;
  const oy = (h - inner) / 2;

  ctx.beginPath();
  pts.forEach((pt, idx) => {
    const px = ox + pt.x * inner;
    const py = oy + pt.y * inner;
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 11;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.strokeStyle = track.rainbowRoad ? '#fde047' : '#ffffff';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.strokeStyle = track.rumbleLight;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  const start = pts[0];
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(ox + start.x * inner, oy + start.y * inner, 5, 0, Math.PI * 2);
  ctx.fill();
}
