/**
 * Ohana Arcade • Carbon v3 Shared HiDPI Canvas & Fast Vector Drawing Primitives
 * Uses radial gradients instead of slow ctx.shadowBlur / ctx.filter for 60fps mobile performance.
 */

import { TAU } from './math.js';

export function createManagedCanvas(canvas, opts = {}) {
  const maxDpr = opts.maxDpr || 2;
  const ctx = canvas.getContext('2d', { alpha: opts.alpha !== false });
  const view = { w: 1280, h: 720, dpr: 1, ctx, canvas };

  function resize() {
    if (typeof window === 'undefined') return view;
    view.w = window.innerWidth;
    view.h = window.innerHeight;
    view.dpr = Math.min(maxDpr, window.devicePixelRatio || 1);
    canvas.width = Math.round(view.w * view.dpr);
    canvas.height = Math.round(view.h * view.dpr);
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    opts.onResize?.(view.w, view.h, view.dpr);
    return view;
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('resize', resize);
    resize();
  }

  return {
    view,
    ctx,
    resize,
    destroy() {
      if (typeof window !== 'undefined') window.removeEventListener('resize', resize);
    },
  };
}

export function drawGlowDisc(ctx, x, y, r, innerColor, outerColor = 'rgba(0,0,0,0)') {
  const g = ctx.createRadialGradient(x, y, r * 0.1, x, y, r);
  g.addColorStop(0, innerColor);
  g.addColorStop(1, outerColor);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

export function drawPillBadge(ctx, x, y, text, opts = {}) {
  const {
    font = '800 12px system-ui, sans-serif',
    bg = 'rgba(15, 23, 42, 0.84)',
    border = 'rgba(255, 255, 255, 0.35)',
    fg = '#f8fafc',
    padX = 10,
    height = 22,
    lineWidth = 1.6,
  } = opts;
  ctx.save();
  ctx.font = font;
  const w = ctx.measureText(text).width + padX * 2;
  ctx.fillStyle = bg;
  ctx.strokeStyle = border;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  ctx.roundRect(x - w * 0.5, y - height * 0.5, w, height, 999);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 0.5);
  ctx.restore();
  return w;
}
