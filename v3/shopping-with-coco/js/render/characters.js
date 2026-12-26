import { isoProject } from '../engine/iso.js';
import { getProduct, getShopper } from '../data/products.js';

function drawWireCart(ctx, sx, sy, scale, dirX, dirY, cartIds, wheelPhase, isNpc, frameColor = '#cbd5e1', handleColor = '#ef4444') {
  const w = 22 * scale;
  const h = 15 * scale;
  const angle = Math.atan2(dirY, dirX);
  const flip = Math.cos(angle) < -0.15 ? -1 : 1;

  ctx.save();
  ctx.translate(sx, sy);

  // Soft shadow under cart
  ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 6 * scale, w * 0.72, h * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.scale(flip, 1);

  // Caster wheels with spinning tick marks
  const wheelPts = [[-w * 0.36, 4 * scale], [w * 0.36, 4 * scale]];
  for (const [wx, wy] of wheelPts) {
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(wx, wy, 4.2 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = Math.max(1, 1.3 * scale);
    ctx.beginPath();
    ctx.moveTo(wx + Math.cos(wheelPhase) * 2.5 * scale, wy + Math.sin(wheelPhase) * 2.5 * scale);
    ctx.lineTo(wx - Math.cos(wheelPhase) * 2.5 * scale, wy - Math.sin(wheelPhase) * 2.5 * scale);
    ctx.stroke();
  }

  // Lower metal rail
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2.2 * scale;
  ctx.beginPath();
  ctx.moveTo(-w * 0.42, 1 * scale);
  ctx.lineTo(w * 0.42, 1 * scale);
  ctx.stroke();

  // Collected items visibly stacked inside basket!
  if (!isNpc && cartIds && cartIds.length > 0) {
    const shown = cartIds.slice(-6);
    ctx.font = `${Math.round(13 * scale)}px "Apple Color Emoji","Segoe UI Emoji",sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < shown.length; i++) {
      const p = getProduct(shown[i]);
      if (!p) continue;
      const col = i % 3;
      const row = Math.floor(i / 3);
      const ix = (col - 1) * 9 * scale + (row === 1 ? 3 * scale : 0);
      const iy = -14 * scale - row * 8 * scale;
      ctx.fillText(p.icon, ix, iy);
    }
  } else if (isNpc) {
    ctx.font = `${Math.round(11 * scale)}px "Apple Color Emoji","Segoe UI Emoji",sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🛍️', 2 * scale, -12 * scale);
  }

  // Translucent basket fill
  ctx.fillStyle = isNpc ? 'rgba(226, 232, 240, 0.35)' : 'rgba(241, 245, 249, 0.50)';
  ctx.strokeStyle = frameColor;
  ctx.lineWidth = 2.3 * scale;
  ctx.beginPath();
  ctx.moveTo(-w * 0.52, -16 * scale);
  ctx.lineTo(w * 0.58, -14 * scale);
  ctx.lineTo(w * 0.44, -2 * scale);
  ctx.lineTo(-w * 0.44, -2 * scale);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Wire mesh crossbars
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.65)';
  ctx.lineWidth = Math.max(1, 1.1 * scale);
  for (let gx = -0.32; gx <= 0.36; gx += 0.22) {
    ctx.beginPath();
    ctx.moveTo(w * gx, -15 * scale);
    ctx.lineTo(w * gx * 0.85, -2 * scale);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(-w * 0.48, -9 * scale);
  ctx.lineTo(w * 0.51, -8 * scale);
  ctx.stroke();

  // Push handle
  ctx.strokeStyle = isNpc ? '#475569' : handleColor;
  ctx.lineWidth = 3.2 * scale;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-w * 0.52, -16 * scale);
  ctx.lineTo(-w * 0.68, -22 * scale);
  ctx.lineTo(-w * 0.5, -22 * scale);
  ctx.stroke();

  ctx.restore();
}

function drawPlayerBody(ctx, sx, sy, scale, shopper, walkPhase, wobble, sprinting) {
  const bob = Math.abs(Math.sin(walkPhase)) * 3.2 * scale;
  const tilt = Math.sin(walkPhase * 2) * 0.05 + Math.sin(walkPhase * 5) * wobble * 0.18;

  ctx.save();
  ctx.translate(sx, sy);

  // Ground shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.26)';
  ctx.beginPath();
  ctx.ellipse(0, 4 * scale, 16 * scale, 8 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, -bob);
  ctx.rotate(tilt);

  const legSwing = Math.sin(walkPhase) * 5 * scale;

  if (shopper === 'stitch') {
    ctx.fillStyle = '#0369a1';
    ctx.beginPath();
    ctx.ellipse(-5 * scale + legSwing * 0.5, 0, 5.5 * scale, 3.6 * scale, 0, 0, Math.PI * 2);
    ctx.ellipse(5 * scale - legSwing * 0.5, 0, 5.5 * scale, 3.6 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Extra lower arms pop out while turbo sprinting!
    if (sprinting) {
      ctx.fillStyle = '#0284c7';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(side * 14 * scale, -18 * scale, 4.5 * scale, 2.6 * scale, side * 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.ellipse(0, -17 * scale, 13 * scale, 15 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#67e8f9';
    ctx.beginPath();
    ctx.ellipse(0, -15 * scale, 7.5 * scale, 10 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    const earWig = sprinting ? Math.sin(walkPhase * 4) * 0.28 : Math.sin(walkPhase) * 0.08;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 9 * scale, -34 * scale);
      ctx.rotate(side * (-0.55 + earWig));
      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.ellipse(0, -9 * scale, 5.5 * scale, 13 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.ellipse(0, -8 * scale, 3 * scale, 8.5 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.ellipse(0, -33 * scale, 12.5 * scale, 10.5 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#7dd3fc';
      ctx.beginPath();
      ctx.ellipse(side * 5 * scale, -34 * scale, 4.4 * scale, 4.8 * scale, side * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.ellipse(side * 4.6 * scale, -34 * scale, 2.8 * scale, 3.2 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(side * 3.8 * scale, -35.2 * scale, 1.1 * scale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(0, -30.5 * scale, 3.6 * scale, 2.4 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = Math.max(1.2, 1.6 * scale);
    ctx.beginPath();
    ctx.arc(0, -29 * scale, 6 * scale, 0.2, Math.PI - 0.2);
    ctx.stroke();
  } else if (shopper === 'lilo') {
    // Lilo: sandals, tropical red muumuu dress with white leaf motifs, flowing black hair & hibiscus flower!
    ctx.fillStyle = '#d99b66';
    ctx.fillRect(-6 * scale, -10 * scale + legSwing * 0.4, 4.6 * scale, 10 * scale);
    ctx.fillRect(1.4 * scale, -10 * scale - legSwing * 0.4, 4.6 * scale, 10 * scale);
    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.ellipse(-3.8 * scale, 1 * scale + legSwing * 0.4, 5 * scale, 2.8 * scale, 0, 0, Math.PI * 2);
    ctx.ellipse(3.8 * scale, 1 * scale - legSwing * 0.4, 5 * scale, 2.8 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Flowing black hair behind back
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(-11.5 * scale, -40 * scale, 23 * scale, 22 * scale, 7 * scale);
    ctx.fill();

    // Red Hawaiian muumuu dress
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(-12.5 * scale, -9 * scale);
    ctx.lineTo(-8.5 * scale, -28 * scale);
    ctx.lineTo(8.5 * scale, -28 * scale);
    ctx.lineTo(12.5 * scale, -9 * scale);
    ctx.closePath();
    ctx.fill();

    // Crisp white tropical leaf print on dress
    ctx.fillStyle = '#f8fafc';
    for (const [lx, ly, rot] of [[-4.5, -16, -0.35], [4.2, -21, 0.4], [1.5, -13, -0.2]]) {
      ctx.save();
      ctx.translate(lx * scale, ly * scale);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, 3.3 * scale, 1.8 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Warm tan head & bangs
    ctx.fillStyle = '#dfa06e';
    ctx.beginPath();
    ctx.arc(0, -35 * scale, 10.5 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, -37.5 * scale, 11 * scale, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fill();

    // Signature pink-red Hibiscus flower tucked behind ear
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.arc(9 * scale, -39 * scale, 4.2 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(9 * scale, -39 * scale, 1.6 * scale, 0, Math.PI * 2);
    ctx.fill();

    // Warm expressive eyes & smile
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(-3.6 * scale, -34 * scale, 1.6 * scale, 0, Math.PI * 2);
    ctx.arc(3.6 * scale, -34 * scale, 1.6 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = Math.max(1.1, 1.4 * scale);
    ctx.beginPath();
    ctx.arc(0, -32 * scale, 3.5 * scale, 0.15, Math.PI - 0.15);
    ctx.stroke();
  } else if (shopper === 'coco') {
    ctx.fillStyle = '#fb7185';
    ctx.fillRect(-6.5 * scale, -10 * scale + legSwing * 0.4, 5 * scale, 10 * scale);
    ctx.fillRect(1.5 * scale, -10 * scale - legSwing * 0.4, 5 * scale, 10 * scale);
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.ellipse(-4 * scale, 1 * scale + legSwing * 0.4, 5 * scale, 3 * scale, 0, 0, Math.PI * 2);
    ctx.ellipse(4 * scale, 1 * scale - legSwing * 0.4, 5 * scale, 3 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(-12 * scale, -10 * scale);
    ctx.lineTo(-8 * scale, -27 * scale);
    ctx.lineTo(8 * scale, -27 * scale);
    ctx.lineTo(12 * scale, -10 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(-9 * scale, -21 * scale, 18 * scale, 3.5 * scale);

    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(0, -35 * scale, 10.5 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#451a03';
    ctx.beginPath();
    ctx.arc(0, -45 * scale, 6.2 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -38 * scale, 10.8 * scale, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.arc(-4.5 * scale, -43 * scale, 3.3 * scale, 0, Math.PI * 2);
    ctx.arc(4.5 * scale, -43 * scale, 3.3 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(-3.5 * scale, -34 * scale, 1.5 * scale, 0, Math.PI * 2);
    ctx.arc(3.5 * scale, -34 * scale, 1.5 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(244, 63, 94, 0.35)';
    ctx.beginPath();
    ctx.arc(-6.2 * scale, -32 * scale, 2.2 * scale, 0, Math.PI * 2);
    ctx.arc(6.2 * scale, -32 * scale, 2.2 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#9f1239';
    ctx.lineWidth = Math.max(1.1, 1.4 * scale);
    ctx.beginPath();
    ctx.arc(0, -32.2 * scale, 3.4 * scale, 0.15, Math.PI - 0.15);
    ctx.stroke();
  } else {
    // Classic v1 Tribute: Bunicul
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(-7 * scale, -12 * scale + legSwing * 0.4, 5.5 * scale, 12 * scale);
    ctx.fillRect(1.5 * scale, -12 * scale - legSwing * 0.4, 5.5 * scale, 12 * scale);
    ctx.fillStyle = '#451a03';
    ctx.beginPath();
    ctx.ellipse(-4 * scale, 1 * scale + legSwing * 0.4, 5.2 * scale, 3.2 * scale, 0, 0, Math.PI * 2);
    ctx.ellipse(4 * scale, 1 * scale - legSwing * 0.4, 5.2 * scale, 3.2 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.roundRect(-11.5 * scale, -29 * scale, 23 * scale, 19 * scale, 6 * scale);
    ctx.fill();
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(-3.8 * scale, -28 * scale, 7.6 * scale, 16 * scale);
    ctx.fillStyle = '#1e3a8a';
    ctx.beginPath();
    ctx.arc(-5.5 * scale, -20 * scale, 1.4 * scale, 0, Math.PI * 2);
    ctx.arc(5.5 * scale, -20 * scale, 1.4 * scale, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f5cfa0';
    ctx.beginPath();
    ctx.arc(0, -37 * scale, 11 * scale, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(0, -41 * scale, 11.2 * scale, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, -29.5 * scale, 8.6 * scale, 5.2 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-3.5 * scale, -32.2 * scale, 3.2 * scale, 0, Math.PI * 2);
    ctx.arc(3.5 * scale, -32.2 * scale, 3.2 * scale, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = Math.max(1.2, 1.6 * scale);
    ctx.beginPath();
    ctx.arc(-4.2 * scale, -37 * scale, 3.5 * scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(4.2 * scale, -37 * scale, 3.5 * scale, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-0.7 * scale, -37 * scale);
    ctx.lineTo(0.7 * scale, -37 * scale);
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(-4.2 * scale, -37 * scale, 1.2 * scale, 0, Math.PI * 2);
    ctx.arc(4.2 * scale, -37 * scale, 1.2 * scale, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawShopperWithCart(ctx, state, cam) {
  const p = state.player;
  const shDef = getShopper(state.shopper);
  const dirX = Math.cos(p.facingAngle);
  const dirY = Math.sin(p.facingAngle);
  const cartOffset = 26;
  const cartWx = p.x + dirX * cartOffset;
  const cartWy = p.y + dirY * cartOffset;

  const bodyPt = isoProject(p.x, p.y, 0, cam);
  const cartPt = isoProject(cartWx, cartWy, 0, cam);
  const scale = cam.zoom * 1.05;

  // Espresso Turbo / Sprint trail halo
  if (p.turboTimer > 0 || p.sprinting) {
    ctx.save();
    ctx.strokeStyle = p.turboTimer > 0 ? 'rgba(245, 158, 11, 0.85)' : 'rgba(250, 204, 21, 0.55)';
    ctx.lineWidth = (p.turboTimer > 0 ? 4 : 3) * scale;
    ctx.beginPath();
    ctx.ellipse(bodyPt.sx, bodyPt.sy + 2, 24 * scale, 12 * scale, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Slip ring
  if (p.slipTimer > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.8)';
    ctx.lineWidth = 3 * scale;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.ellipse(bodyPt.sx, bodyPt.sy + 2, 25 * scale, 12 * scale, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const cartInFront = (cartWx + cartWy) >= (p.x + p.y);
  const screenDirX = cartPt.sx - bodyPt.sx;
  const screenDirY = cartPt.sy - bodyPt.sy;

  const drawCart = () => drawWireCart(
    ctx,
    cartPt.sx,
    cartPt.sy,
    scale,
    screenDirX,
    screenDirY,
    state.cart,
    p.wheelPhase,
    false,
    p.turboTimer > 0 ? '#fde047' : '#e2e8f0',
    shDef.accent || '#ef4444',
  );
  const drawBody = () => drawPlayerBody(ctx, bodyPt.sx, bodyPt.sy, scale, state.shopper, p.walkPhase, p.wobble, p.sprinting);

  if (cartInFront) {
    drawBody();
    drawCart();
  } else {
    drawCart();
    drawBody();
  }

  // Player beacon chevron above head
  const pulse = Math.sin(state.time * 5) * 3;
  ctx.save();
  ctx.fillStyle = p.turboTimer > 0 ? '#f97316' : (p.sprinting ? '#facc15' : (shDef.accent || '#38bdf8'));
  const topY = bodyPt.sy - 62 * scale + pulse;
  ctx.beginPath();
  ctx.moveTo(bodyPt.sx, topY + 7 * scale);
  ctx.lineTo(bodyPt.sx - 6 * scale, topY);
  ctx.lineTo(bodyPt.sx + 6 * scale, topY);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawNpcWithCart(ctx, npc, cam) {
  const dirX = Math.cos(npc.facingAngle);
  const dirY = Math.sin(npc.facingAngle);
  const cartWx = npc.x + dirX * 20;
  const cartWy = npc.y + dirY * 20;
  const bodyPt = isoProject(npc.x, npc.y, 0, cam);
  const cartPt = isoProject(cartWx, cartWy, 0, cam);
  const scale = cam.zoom * 0.92;
  const screenDirX = cartPt.sx - bodyPt.sx;
  const screenDirY = cartPt.sy - bodyPt.sy;

  const drawBody = () => {
    const bob = Math.abs(Math.sin(npc.walkPhase)) * 2.5 * scale;
    ctx.save();
    ctx.translate(bodyPt.sx, bodyPt.sy);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
    ctx.beginPath();
    ctx.ellipse(0, 4 * scale, 13 * scale, 6.5 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(0, -bob);
    ctx.fillStyle = '#334155';
    ctx.fillRect(-5 * scale, -10 * scale, 4 * scale, 10 * scale);
    ctx.fillRect(1 * scale, -10 * scale, 4 * scale, 10 * scale);
    ctx.fillStyle = npc.style.coat;
    ctx.beginPath();
    ctx.roundRect(-10 * scale, -27 * scale, 20 * scale, 18 * scale, 5 * scale);
    ctx.fill();
    ctx.fillStyle = npc.style.skin;
    ctx.beginPath();
    ctx.arc(0, -34 * scale, 8.8 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = npc.style.hair;
    ctx.beginPath();
    ctx.arc(0, -37 * scale, 9.2 * scale, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const drawCart = () => drawWireCart(ctx, cartPt.sx, cartPt.sy, scale * 0.85, screenDirX, screenDirY, [], npc.walkPhase * 1.6, true, npc.style.cart);

  if ((cartWx + cartWy) >= (npc.x + npc.y)) {
    drawBody();
    drawCart();
  } else {
    drawCart();
    drawBody();
  }
}
