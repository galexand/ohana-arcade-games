import { isoProject, sortIsoBoxes } from '../engine/iso.js';
import { getCartStatus } from '../engine/world.js';
import { CATEGORIES, getProduct } from '../data/products.js';
import { t, localizedStoreName } from '../i18n.js';
import { drawNpcWithCart, drawShopperWithCart } from './characters.js';

function poly(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0].sx, pts[0].sy);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].sx, pts[i].sy);
  ctx.closePath();
}

function getThemePalette(theme) {
  if (theme === 'kaufland') {
    return {
      bgTop: '#2b0f14',
      bgBot: '#4a1820',
      wallLeft: '#fef2f2',
      wallRight: '#fee2e2',
      accent: '#e10915',
      accent2: '#ffffff',
      floorA: '#fffbfb',
      floorB: '#f1e7e8',
      floorGrid: 'rgba(225, 9, 21, 0.08)',
      stripe: 'rgba(225, 9, 21, 0.14)',
      bannerText: 'Kaufland',
      bannerFg: '#ffffff',
    };
  }
  return {
    bgTop: '#0b1d3d',
    bgBot: '#103166',
    wallLeft: '#eff6ff',
    wallRight: '#dbeafe',
    accent: '#0050aa',
    accent2: '#ffd100',
    floorA: '#f8fbff',
    floorB: '#e6eff9',
    floorGrid: 'rgba(0, 80, 170, 0.09)',
    stripe: 'rgba(255, 209, 0, 0.24)',
    bannerText: 'LIDL',
    bannerFg: '#ffd100',
  };
}

function drawBackWallsAndFloor(ctx, state, cam, pal) {
  const { width: W, height: H } = state.level;
  const wallH = 128;

  // Floor corners
  const c00 = isoProject(0, 0, 0, cam);
  const c10 = isoProject(W, 0, 0, cam);
  const c11 = isoProject(W, H, 0, cam);
  const c01 = isoProject(0, H, 0, cam);

  // Drop slab under floor for crisp 2.5D thickness
  const slabZ = -22;
  const s10 = isoProject(W, 0, slabZ, cam);
  const s11 = isoProject(W, H, slabZ, cam);
  const s01 = isoProject(0, H, slabZ, cam);
  poly(ctx, [c01, c11, s11, s01]);
  ctx.fillStyle = '#334155';
  ctx.fill();
  poly(ctx, [c11, c10, s10, s11]);
  ctx.fillStyle = '#1e293b';
  ctx.fill();

  // Floor base
  poly(ctx, [c00, c10, c11, c01]);
  ctx.fillStyle = pal.floorA;
  ctx.fill();

  // Checkerboard tiles
  const tile = 80;
  for (let x = 0; x < W; x += tile) {
    for (let y = 0; y < H; y += tile) {
      if (((x / tile) + (y / tile)) % 2 === 1) {
        const w = Math.min(tile, W - x);
        const h = Math.min(tile, H - y);
        poly(ctx, [
          isoProject(x, y, 0, cam),
          isoProject(x + w, y, 0, cam),
          isoProject(x + w, y + h, 0, cam),
          isoProject(x, y + h, 0, cam),
        ]);
        ctx.fillStyle = pal.floorB;
        ctx.fill();
      }
    }
  }

  // Subtle tile grid lines
  ctx.strokeStyle = pal.floorGrid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= W; x += tile) {
    const a = isoProject(x, 0, 0, cam);
    const b = isoProject(x, H, 0, cam);
    ctx.moveTo(a.sx, a.sy);
    ctx.lineTo(b.sx, b.sy);
  }
  for (let y = 0; y <= H; y += tile) {
    const a = isoProject(0, y, 0, cam);
    const b = isoProject(W, y, 0, cam);
    ctx.moveTo(a.sx, a.sy);
    ctx.lineTo(b.sx, b.sy);
  }
  ctx.stroke();

  // Store accent guide stripes down main aisle
  poly(ctx, [
    isoProject(W * 0.5 - 12, 40, 0, cam),
    isoProject(W * 0.5 + 12, 40, 0, cam),
    isoProject(W * 0.5 + 12, H - 60, 0, cam),
    isoProject(W * 0.5 - 12, H - 60, 0, cam),
  ]);
  ctx.fillStyle = pal.stripe;
  ctx.fill();

  // Entrance mat near spawn
  const sp = state.level.spawn;
  poly(ctx, [
    isoProject(sp.x - 58, 12, 0, cam),
    isoProject(sp.x + 58, 12, 0, cam),
    isoProject(sp.x + 58, 70, 0, cam),
    isoProject(sp.x - 58, 70, 0, cam),
  ]);
  ctx.fillStyle = pal.accent;
  ctx.fill();
  ctx.strokeStyle = pal.accent2;
  ctx.lineWidth = 2 * cam.zoom;
  ctx.stroke();

  // Checkout lane carpet
  const ck = state.level.checkout;
  poly(ctx, [
    isoProject(ck.x - 24, ck.y - 34, 0, cam),
    isoProject(ck.x + ck.w + 24, ck.y - 34, 0, cam),
    isoProject(ck.x + ck.w + 24, ck.y + ck.h + 16, 0, cam),
    isoProject(ck.x - 24, ck.y + ck.h + 16, 0, cam),
  ]);
  ctx.fillStyle = getCartStatus(state).readyToCheckout
    ? 'rgba(34, 197, 94, 0.24)'
    : 'rgba(148, 163, 184, 0.16)';
  ctx.fill();
  ctx.strokeStyle = getCartStatus(state).readyToCheckout ? '#22c55e' : 'rgba(100,116,139,0.35)';
  ctx.lineWidth = 2 * cam.zoom;
  ctx.stroke();

  // Back walls (x = 0 and y = 0)
  const w00Top = isoProject(0, 0, wallH, cam);
  const w10Top = isoProject(W, 0, wallH, cam);
  const w01Top = isoProject(0, H, wallH, cam);

  // Back-right wall (y = 0)
  poly(ctx, [c00, c10, w10Top, w00Top]);
  ctx.fillStyle = pal.wallLeft;
  ctx.fill();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.12)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Brand stripe on y = 0 wall
  poly(ctx, [
    isoProject(0, 0, wallH - 36, cam),
    isoProject(W, 0, wallH - 36, cam),
    isoProject(W, 0, wallH - 6, cam),
    isoProject(0, 0, wallH - 6, cam),
  ]);
  ctx.fillStyle = pal.accent;
  ctx.fill();

  // Brand stripe on x = 0 wall
  poly(ctx, [c00, c01, w01Top, w00Top]);
  ctx.fillStyle = pal.wallRight;
  ctx.fill();
  poly(ctx, [
    isoProject(0, 0, wallH - 36, cam),
    isoProject(0, H, wallH - 36, cam),
    isoProject(0, H, wallH - 6, cam),
    isoProject(0, 0, wallH - 6, cam),
  ]);
  ctx.fillStyle = pal.accent;
  ctx.fill();

  // Wall sign text along y = 0 wall (skewed cleanly along wall edge)
  const signPt = isoProject(W * 0.5, 2, wallH - 22, cam);
  ctx.save();
  ctx.translate(signPt.sx, signPt.sy);
  ctx.transform(1, 0.5, 0, 1, 0, 0);
  ctx.fillStyle = pal.bannerFg;
  ctx.font = `900 ${Math.round(24 * cam.zoom)}px system-ui,sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${pal.bannerText}  ★  ${localizedStoreName(state.level).toUpperCase()}`, 0, 0);
  ctx.restore();

  // Skylight windows along x = 0 wall
  for (let y = 140; y < H - 120; y += 220) {
    poly(ctx, [
      isoProject(1, y, 42, cam),
      isoProject(1, y + 110, 42, cam),
      isoProject(1, y + 110, 80, cam),
      isoProject(1, y, 80, cam),
    ]);
    ctx.fillStyle = 'rgba(186, 230, 253, 0.58)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function drawSpills(ctx, state, cam) {
  for (const sp of state.level.spills) {
    const center = isoProject(sp.x, sp.y, 0, cam);
    const rx = sp.r * 1.15 * cam.zoom;
    const ry = sp.r * 0.58 * cam.zoom;

    ctx.save();
    // Puddle fill with shimmer
    ctx.fillStyle = 'rgba(56, 189, 248, 0.42)';
    ctx.beginPath();
    ctx.ellipse(center.sx, center.sy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(14, 165, 233, 0.65)';
    ctx.lineWidth = 1.6 * cam.zoom;
    ctx.stroke();

    // Inner specular reflection
    ctx.fillStyle = 'rgba(224, 242, 254, 0.6)';
    ctx.beginPath();
    ctx.ellipse(center.sx - rx * 0.28, center.sy - ry * 0.22, rx * 0.34, ry * 0.22, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // Tiny wet-floor warning cone
    const conePt = isoProject(sp.x + sp.r * 0.62, sp.y - sp.r * 0.4, 0, cam);
    const s = cam.zoom;
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 1.2 * s;
    ctx.beginPath();
    ctx.moveTo(conePt.sx, conePt.sy - 20 * s);
    ctx.lineTo(conePt.sx - 8 * s, conePt.sy);
    ctx.lineTo(conePt.sx + 8 * s, conePt.sy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1e293b';
    ctx.font = `900 ${Math.max(8, Math.round(9 * s))}px system-ui,sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('!', conePt.sx, conePt.sy - 4 * s);
    ctx.restore();
  }
}

function drawMovePath(ctx, state, cam) {
  if (!state.autoPath || state.autoPath.length === 0) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(14, 165, 233, 0.72)';
  ctx.lineWidth = 3 * cam.zoom;
  ctx.setLineDash([7 * cam.zoom, 6 * cam.zoom]);
  ctx.lineDashOffset = -state.time * 42;
  ctx.beginPath();
  const start = isoProject(state.player.x, state.player.y, 2, cam);
  ctx.moveTo(start.sx, start.sy);
  for (const wp of state.autoPath) {
    const p = isoProject(wp.x, wp.y, 2, cam);
    ctx.lineTo(p.sx, p.sy);
  }
  ctx.stroke();
  ctx.setLineDash([]);

  if (state.moveGoal) {
    const gp = isoProject(state.moveGoal.x, state.moveGoal.y, 2, cam);
    const r = (12 + Math.sin(state.time * 8) * 3) * cam.zoom;
    ctx.strokeStyle = '#0ea5e9';
    ctx.lineWidth = 2.5 * cam.zoom;
    ctx.beginPath();
    ctx.ellipse(gp.sx, gp.sy, r, r * 0.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawShelf(ctx, shelf, state, cam) {
  const { x, y, w, h, heightZ: Z } = shelf;
  const cat = CATEGORIES[shelf.cats[0]] || CATEGORIES.bakery;
  const isNear = state.nearbyShelfId === shelf.id;
  const isPromo = state.promo && state.promo.shelfId === shelf.id;
  const hasNeeded = state.requiredList.some(
    (id) => shelf.stock.includes(id) && !state.cart.includes(id),
  );

  // Floor highlight ring if nearby / needed / promo
  if (isPromo || isNear) {
    const pulse = 0.55 + Math.sin(state.time * 6) * 0.25;
    poly(ctx, [
      isoProject(x - 10, y - 10, 1, cam),
      isoProject(x + w + 10, y - 10, 1, cam),
      isoProject(x + w + 10, y + h + 10, 1, cam),
      isoProject(x - 10, y + h + 10, 1, cam),
    ]);
    ctx.fillStyle = isPromo
      ? `rgba(250, 204, 21, ${0.22 * pulse})`
      : `rgba(56, 189, 248, 0.22)`;
    ctx.fill();
    ctx.strokeStyle = isPromo ? '#eab308' : '#0284c7';
    ctx.lineWidth = (isPromo ? 3.5 : 2.5) * cam.zoom;
    ctx.stroke();
  }

  // Contact shadow
  poly(ctx, [
    isoProject(x + 6, y + 6, 0, cam),
    isoProject(x + w + 10, y + 6, 0, cam),
    isoProject(x + w + 10, y + h + 10, 0, cam),
    isoProject(x + 6, y + h + 10, 0, cam),
  ]);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
  ctx.fill();

  const b00 = isoProject(x, y, 0, cam);
  const b10 = isoProject(x + w, y, 0, cam);
  const b11 = isoProject(x + w, y + h, 0, cam);
  const b01 = isoProject(x, y + h, 0, cam);

  const t00 = isoProject(x, y, Z, cam);
  const t10 = isoProject(x + w, y, Z, cam);
  const t11 = isoProject(x + w, y + h, Z, cam);
  const t01 = isoProject(x, y + h, Z, cam);

  // Front-left face (y = y + h)
  poly(ctx, [b01, b11, t11, t01]);
  ctx.fillStyle = '#e2e8f0';
  ctx.fill();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.2)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Front-right face (x = x + w)
  poly(ctx, [b11, b10, t10, t11]);
  ctx.fillStyle = '#cbd5e1';
  ctx.fill();
  ctx.stroke();

  // Shelf tiers (3 horizontal rack lines + stocked product icons on visible front faces)
  const tierHeights = [Z * 0.24, Z * 0.54, Z * 0.80];
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2 * cam.zoom;
  for (const tz of tierHeights) {
    const p01 = isoProject(x, y + h, tz, cam);
    const p11 = isoProject(x + w, y + h, tz, cam);
    const p10 = isoProject(x + w, y, tz, cam);
    ctx.beginPath();
    ctx.moveTo(p01.sx, p01.sy);
    ctx.lineTo(p11.sx, p11.sy);
    ctx.lineTo(p10.sx, p10.sy);
    ctx.stroke();
  }

  // Draw stocked mini-products on the longer front face
  const iconSize = Math.max(10, Math.round(14 * cam.zoom));
  ctx.font = `${iconSize}px "Apple Color Emoji","Segoe UI Emoji",sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const stock = shelf.stock;
  if (w >= h) {
    const cols = Math.min(4, Math.max(2, Math.floor(w / 56)));
    for (let ti = 0; ti < 2; ti++) {
      for (let ci = 0; ci < cols; ci++) {
        const prod = getProduct(stock[(ti * cols + ci) % stock.length]);
        if (!prod) continue;
        const wx = x + ((ci + 0.5) / cols) * w;
        const wz = tierHeights[ti] + 12;
        const pt = isoProject(wx, y + h + 1, wz, cam);
        ctx.fillText(prod.icon, pt.sx, pt.sy);
      }
    }
  } else {
    const cols = Math.min(4, Math.max(2, Math.floor(h / 72)));
    for (let ti = 0; ti < 2; ti++) {
      for (let ci = 0; ci < cols; ci++) {
        const prod = getProduct(stock[(ti * cols + ci) % stock.length]);
        if (!prod) continue;
        const wy = y + ((ci + 0.5) / cols) * h;
        const wz = tierHeights[ti] + 12;
        const pt = isoProject(x + w + 1, wy, wz, cam);
        ctx.fillText(prod.icon, pt.sx, pt.sy);
      }
    }
  }

  // Top face with category color accent
  poly(ctx, [t00, t10, t11, t01]);
  ctx.fillStyle = isPromo ? '#fde047' : cat.bg;
  ctx.fill();
  ctx.strokeStyle = isPromo ? '#ca8a04' : cat.color;
  ctx.lineWidth = 2.6 * cam.zoom;
  ctx.stroke();

  // Inner top header band
  poly(ctx, [
    isoProject(x + w * 0.14, y + h * 0.14, Z + 0.5, cam),
    isoProject(x + w * 0.86, y + h * 0.14, Z + 0.5, cam),
    isoProject(x + w * 0.86, y + h * 0.86, Z + 0.5, cam),
    isoProject(x + w * 0.14, y + h * 0.86, Z + 0.5, cam),
  ]);
  ctx.fillStyle = isPromo ? '#eab308' : cat.color;
  ctx.fill();

  // Floating department badge above shelf
  const topMid = isoProject(x + w * 0.5, y + h * 0.5, Z + 26, cam);
  const label = `${cat.icon} ${t(shelf.labelKey)}`;
  ctx.save();
  ctx.font = `800 ${Math.max(9, Math.round(11.5 * cam.zoom))}px system-ui,sans-serif`;
  const tw = ctx.measureText(label).width;
  const bw = tw + 16 * cam.zoom;
  const bh = 21 * cam.zoom;
  const floatY = topMid.sy + (isPromo ? Math.sin(state.time * 6) * 4 : 0);

  ctx.fillStyle = isPromo ? '#eab308' : (hasNeeded ? '#0f172a' : 'rgba(15, 23, 42, 0.72)');
  ctx.strokeStyle = isPromo ? '#fef08a' : (hasNeeded ? '#4ade80' : 'rgba(255,255,255,0.35)');
  ctx.lineWidth = (isPromo || hasNeeded ? 2.2 : 1.2) * cam.zoom;
  ctx.beginPath();
  ctx.roundRect(topMid.sx - bw * 0.5, floatY - bh * 0.5, bw, bh, 999);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isPromo ? '#1e293b' : '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, topMid.sx, floatY + 0.5);

  if (isPromo) {
    const pText = t('promoBadge');
    ctx.font = `900 ${Math.max(8, Math.round(9.5 * cam.zoom))}px system-ui,sans-serif`;
    const pw = ctx.measureText(pText).width + 12 * cam.zoom;
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.roundRect(topMid.sx - pw * 0.5, floatY - bh - 6 * cam.zoom, pw, 16 * cam.zoom, 999);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText(pText, topMid.sx, floatY - bh + 2 * cam.zoom);
  } else if (hasNeeded) {
    // Small glowing dot marking shelf with needed list item
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.arc(topMid.sx + bw * 0.5 - 2 * cam.zoom, floatY - bh * 0.42, 4.8 * cam.zoom, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  ctx.restore();
}

function drawCheckout(ctx, state, cam) {
  const ck = state.level.checkout;
  const { x, y, w, h, heightZ: Z } = ck;
  const status = getCartStatus(state);
  const ready = status.readyToCheckout;
  const scanning = state.mode === 'checkout' && state.checkoutSeq;

  const b00 = isoProject(x, y, 0, cam);
  const b10 = isoProject(x + w, y, 0, cam);
  const b11 = isoProject(x + w, y + h, 0, cam);
  const b01 = isoProject(x, y + h, 0, cam);
  const t00 = isoProject(x, y, Z, cam);
  const t10 = isoProject(x + w, y, Z, cam);
  const t11 = isoProject(x + w, y + h, Z, cam);
  const t01 = isoProject(x, y + h, Z, cam);

  // Counter body
  poly(ctx, [b01, b11, t11, t01]);
  ctx.fillStyle = ready ? '#16a34a' : '#475569';
  ctx.fill();
  ctx.strokeStyle = 'rgba(15,23,42,0.28)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  poly(ctx, [b11, b10, t10, t11]);
  ctx.fillStyle = ready ? '#15803d' : '#334155';
  ctx.fill();
  ctx.stroke();

  // Top dark conveyor belt
  poly(ctx, [t00, t10, t11, t01]);
  ctx.fillStyle = '#1e293b';
  ctx.fill();
  ctx.strokeStyle = ready ? '#86efac' : '#94a3b8';
  ctx.lineWidth = 2 * cam.zoom;
  ctx.stroke();

  // Animated conveyor stripes
  const beltShift = scanning ? (state.checkoutSeq.beltOffset % 24) : 0;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.lineWidth = 2 * cam.zoom;
  for (let gx = 16 + beltShift; gx < w - 26; gx += 24) {
    const a = isoProject(x + gx, y + 6, Z + 0.5, cam);
    const b = isoProject(x + gx, y + h - 6, Z + 0.5, cam);
    ctx.beginPath();
    ctx.moveTo(a.sx, a.sy);
    ctx.lineTo(b.sx, b.sy);
    ctx.stroke();
  }

  // Register terminal + red laser scanner
  const reg = isoProject(x + w - 28, y + h * 0.5, Z + 16, cam);
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.roundRect(reg.sx - 18 * cam.zoom, reg.sy - 14 * cam.zoom, 36 * cam.zoom, 24 * cam.zoom, 5 * cam.zoom);
  ctx.fill();
  ctx.fillStyle = '#4ade80';
  ctx.font = `700 ${Math.max(7, Math.round(8.5 * cam.zoom))}px monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const led = scanning ? `${state.checkoutSeq.runningTotal.toFixed(1)}` : 'PAY';
  ctx.fillText(led, reg.sx, reg.sy - 2 * cam.zoom);

  // Laser beam during scanning
  if (scanning) {
    const beamA = isoProject(x + w * 0.54, y + 4, Z + 26, cam);
    const beamB = isoProject(x + w * 0.54, y + h - 4, Z + 2, cam);
    ctx.save();
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.85)';
    ctx.lineWidth = 4 * cam.zoom;
    ctx.beginPath();
    ctx.moveTo(beamA.sx, beamA.sy);
    ctx.lineTo(beamB.sx, beamB.sy);
    ctx.stroke();

    // Draw items gliding down the belt
    const seq = state.checkoutSeq;
    const iconSz = Math.round(16 * cam.zoom);
    ctx.font = `${iconSz}px "Apple Color Emoji","Segoe UI Emoji",sans-serif`;
    for (let i = Math.max(0, seq.scannedCount - 1); i < Math.min(seq.items.length, seq.scannedCount + 3); i++) {
      const prod = getProduct(seq.items[i]);
      if (!prod) continue;
      const offset = (i - seq.scannedCount) - (seq.timer / seq.stepDuration);
      const frac = 0.54 - offset * 0.18;
      if (frac < 0.05 || frac > 0.95) continue;
      const pt = isoProject(x + w * frac, y + h * 0.5, Z + 10, cam);
      ctx.fillText(prod.icon, pt.sx, pt.sy);
    }
    ctx.restore();
  }

  // Overhead checkout sign
  const sign = isoProject(x + w * 0.5, y + h * 0.5, Z + 66, cam);
  const pulse = ready ? Math.sin(state.time * 7) * 3 : 0;
  ctx.save();
  ctx.fillStyle = ready ? '#16a34a' : '#0f172a';
  ctx.strokeStyle = ready ? '#bbf7d0' : '#64748b';
  ctx.lineWidth = 2 * cam.zoom;
  const label = scanning ? t('checkoutScanning') : `💳 ${t('radarCheckout')} (${status.neededHave}/${status.neededTotal})`;
  ctx.font = `900 ${Math.max(10, Math.round(11.5 * cam.zoom))}px system-ui,sans-serif`;
  const bw = ctx.measureText(label).width + 18 * cam.zoom;
  ctx.beginPath();
  ctx.roundRect(sign.sx - bw * 0.5, sign.sy - 12 * cam.zoom + pulse, bw, 24 * cam.zoom, 999);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, sign.sx, sign.sy + pulse + 0.5);
  ctx.restore();
}

function drawParticlesAndCallouts(ctx, state, cam) {
  for (const p of state.particles) {
    const pt = isoProject(p.x, p.y, p.z, cam);
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(pt.sx, pt.sy, p.size * cam.zoom, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (const c of state.callouts) {
    const pt = isoProject(c.x, c.y, c.z, cam);
    const alpha = Math.max(0, Math.min(1, (c.life / c.maxLife) * 1.4));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `900 ${Math.max(12, Math.round(16 * cam.zoom))}px system-ui,sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.lineWidth = 4;
    ctx.strokeText(c.text, pt.sx, pt.sy);
    ctx.fillStyle = c.color;
    ctx.fillText(c.text, pt.sx, pt.sy);
    ctx.restore();
  }
}

function drawMiniRadar(ctx, state, viewW, viewH) {
  if (viewW < 640 && state.mode === 'playing') {
    // Compact radar in upper-right below HUD on phones so touch controls stay completely free
  }
  const compact = viewW < 680;
  const maxW = compact ? 104 : 150;
  const maxH = compact ? 92 : 132;
  const scale = Math.min(maxW / state.level.width, maxH / state.level.height);
  const rw = Math.round(state.level.width * scale);
  const rh = Math.round(state.level.height * scale);
  const rx = viewW - rw - (compact ? 12 : 18);
  const ry = compact ? 74 : viewH - rh - 18;

  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(rx - 6, ry - 6, rw + 12, rh + 12, 12);
  ctx.fill();
  ctx.stroke();

  // Shelves
  for (const s of state.level.shelves) {
    const cat = CATEGORIES[s.cats[0]] || CATEGORIES.bakery;
    const isPromo = state.promo && state.promo.shelfId === s.id;
    const hasNeeded = state.requiredList.some(
      (id) => s.stock.includes(id) && !state.cart.includes(id),
    );
    ctx.fillStyle = isPromo ? '#facc15' : (hasNeeded ? cat.color : 'rgba(148,163,184,0.45)');
    ctx.fillRect(rx + s.x * scale, ry + s.y * scale, Math.max(4, s.w * scale), Math.max(4, s.h * scale));
  }

  // Spills
  ctx.fillStyle = 'rgba(56, 189, 248, 0.7)';
  for (const sp of state.level.spills) {
    ctx.beginPath();
    ctx.arc(rx + sp.x * scale, ry + sp.y * scale, Math.max(2.5, sp.r * scale * 0.65), 0, Math.PI * 2);
    ctx.fill();
  }

  // Checkout
  const ck = state.level.checkout;
  ctx.fillStyle = getCartStatus(state).readyToCheckout ? '#22c55e' : '#64748b';
  ctx.fillRect(rx + ck.x * scale, ry + ck.y * scale, Math.max(8, ck.w * scale), Math.max(5, ck.h * scale));

  // NPCs
  ctx.fillStyle = '#cbd5e1';
  for (const npc of state.npcs) {
    ctx.beginPath();
    ctx.arc(rx + npc.x * scale, ry + npc.y * scale, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Player dot
  ctx.fillStyle = '#38bdf8';
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(rx + state.player.x * scale, ry + state.player.y * scale, compact ? 3.8 : 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

export function renderScene(ctx, state, cam, viewW, viewH) {
  const pal = getThemePalette(state.level.theme);

  // Store backdrop gradient
  const grad = ctx.createLinearGradient(0, 0, 0, viewH);
  grad.addColorStop(0, pal.bgTop);
  grad.addColorStop(1, pal.bgBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, viewW, viewH);

  // Subtle ambient overhead light glow
  const glow = ctx.createRadialGradient(viewW * 0.5, viewH * 0.25, 30, viewW * 0.5, viewH * 0.45, Math.max(viewW, viewH) * 0.65);
  glow.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
  glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, viewW, viewH);

  // Screen shake offset during bumps
  if (state.screenShake > 0.1) {
    cam.shakeX = (Math.random() - 0.5) * state.screenShake * 1.4;
    cam.shakeY = (Math.random() - 0.5) * state.screenShake * 1.4;
  } else {
    cam.shakeX = 0;
    cam.shakeY = 0;
  }

  drawBackWallsAndFloor(ctx, state, cam, pal);
  drawSpills(ctx, state, cam);
  drawMovePath(ctx, state, cam);

  // Proper topological painter's-algorithm depth sort for shelves, checkout, player, NPCs
  const drawables = [];
  for (const s of state.level.shelves) {
    drawables.push({
      kind: 'shelf',
      ref: s,
      x: s.x,
      y: s.y,
      w: s.w,
      h: s.h,
      z: 0,
    });
  }
  const ck = state.level.checkout;
  drawables.push({
    kind: 'checkout',
    ref: ck,
    x: ck.x,
    y: ck.y,
    w: ck.w,
    h: ck.h,
    z: 0,
  });
  for (const npc of state.npcs) {
    drawables.push({
      kind: 'npc',
      ref: npc,
      x: npc.x - npc.r * 0.8,
      y: npc.y - npc.r * 0.8,
      w: npc.r * 1.6,
      h: npc.r * 1.6,
      z: 4,
    });
  }
  drawables.push({
    kind: 'player',
    ref: state.player,
    x: state.player.x - state.player.r * 0.8,
    y: state.player.y - state.player.r * 0.8,
    w: state.player.r * 1.6,
    h: state.player.r * 1.6,
    z: 5,
  });

  const sorted = sortIsoBoxes(drawables);
  for (const item of sorted) {
    if (item.kind === 'shelf') drawShelf(ctx, item.ref, state, cam);
    else if (item.kind === 'checkout') drawCheckout(ctx, state, cam);
    else if (item.kind === 'npc') drawNpcWithCart(ctx, item.ref, cam);
    else if (item.kind === 'player') drawShopperWithCart(ctx, state, cam);
  }

  drawParticlesAndCallouts(ctx, state, cam);

  if (state.mode === 'playing' || state.mode === 'shelf' || state.mode === 'checkout') {
    drawMiniRadar(ctx, state, viewW, viewH);
  }
}
