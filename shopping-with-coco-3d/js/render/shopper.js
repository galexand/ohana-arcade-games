import { getProduct } from '../data/products.js';

export function cartScreenAnchor(W, H) {
  return { x: W / 2, y: H - Math.max(68, H * 0.1) };
}

function drawGrandpa(ctx) {
  // Hands on handle
  ctx.fillStyle = '#e7b892';
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 1.5;
  [-40, 40].forEach((hx) => {
    ctx.beginPath();
    ctx.arc(hx, -30, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  // Arms
  ctx.strokeStyle = '#e7b892';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-20, -88);
  ctx.lineTo(-40, -30);
  ctx.moveTo(20, -88);
  ctx.lineTo(40, -30);
  ctx.stroke();

  // Ribbed cardigan
  const g = ctx.createLinearGradient(0, -94, 0, -36);
  g.addColorStop(0, '#8291a8');
  g.addColorStop(1, '#5b6b82');
  ctx.fillStyle = g;
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-34, -36);
  ctx.quadraticCurveTo(-38, -70, -22, -94);
  ctx.lineTo(22, -94);
  ctx.quadraticCurveTo(38, -70, 34, -36);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 1.5;
  [-16, -2, 12].forEach((lx) => {
    ctx.beginPath();
    ctx.moveTo(lx, -88);
    ctx.lineTo(lx * 1.1, -40);
    ctx.stroke();
  });

  // Head & silver hair
  ctx.fillStyle = '#e7b892';
  ctx.beginPath();
  ctx.ellipse(0, -90, 22, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -116, 19, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e2e8f0';
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(0, -118, 19.5, Math.PI * 0.85, Math.PI * 2.15);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#e7b892';
  ctx.beginPath();
  ctx.ellipse(0, -127, 7, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawCoco(ctx) {
  // Hands
  ctx.fillStyle = '#f2c7a4';
  [-38, 38].forEach((hx) => {
    ctx.beginPath();
    ctx.arc(hx, -30, 6.5, 0, Math.PI * 2);
    ctx.fill();
  });
  // Sleeves
  ctx.strokeStyle = '#14b8a6';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-20, -84);
  ctx.lineTo(-38, -30);
  ctx.moveTo(20, -84);
  ctx.lineTo(38, -30);
  ctx.stroke();
  // Teal hoodie torso + backpack
  ctx.fillStyle = '#0d9488';
  ctx.strokeStyle = '#115e59';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-28, -92, 56, 56, 14);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#facc15';
  ctx.strokeStyle = '#a16207';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-20, -80, 40, 38, 9);
  ctx.fill();
  ctx.stroke();
  // Hair & ponytail
  ctx.fillStyle = '#3b2416';
  ctx.beginPath();
  ctx.arc(0, -112, 18.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -96, 8, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fb7185';
  ctx.beginPath();
  ctx.arc(0, -104, 4.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawStitch(ctx) {
  // Hands
  ctx.fillStyle = '#38bdf8';
  [-38, 38].forEach((hx) => {
    ctx.beginPath();
    ctx.arc(hx, -30, 7, 0, Math.PI * 2);
    ctx.fill();
  });
  // Arms
  ctx.strokeStyle = '#0284c7';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-22, -82);
  ctx.lineTo(-38, -30);
  ctx.moveTo(22, -82);
  ctx.lineTo(38, -30);
  ctx.stroke();
  // Blue fuzzy body
  ctx.fillStyle = '#0ea5e9';
  ctx.strokeStyle = '#0369a1';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(0, -64, 30, 29, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Dark blue back spot
  ctx.fillStyle = '#1e3a8a';
  ctx.beginPath();
  ctx.ellipse(0, -60, 14, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  // Big iconic Stitch ears!
  ctx.fillStyle = '#0ea5e9';
  ctx.beginPath();
  ctx.ellipse(-28, -124, 22, 10, -0.42, 0, Math.PI * 2);
  ctx.ellipse(28, -124, 22, 10, 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f472b6';
  ctx.beginPath();
  ctx.ellipse(-28, -124, 12, 5, -0.42, 0, Math.PI * 2);
  ctx.ellipse(28, -124, 12, 5, 0.42, 0, Math.PI * 2);
  ctx.fill();
  // Head
  ctx.fillStyle = '#0ea5e9';
  ctx.beginPath();
  ctx.arc(0, -108, 20, 0, Math.PI * 2);
  ctx.fill();
}

export function drawCartAndShopper(ctx, world, W, H) {
  const anchor = cartScreenAnchor(W, H);
  const scale = Math.max(0.65, Math.min(2.15, H / 580));
  const bob = Math.sin(world.player.walkPhase) * 3.2;

  ctx.save();
  // Floor shadow
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.ellipse(anchor.x, anchor.y + 66 * scale, 92 * scale, 20 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(anchor.x, anchor.y + bob);
  ctx.scale(scale, scale);

  // Caster wheels
  ctx.fillStyle = '#1e293b';
  [-46, 26].forEach((wx) => {
    [30, 58].forEach((wy) => {
      ctx.beginPath();
      ctx.arc(wx + 10, wy, 9, 0, Math.PI * 2);
      ctx.fill();
    });
  });

  // Wireframe cart basket
  const grad = ctx.createLinearGradient(-58, -20, 58, 60);
  grad.addColorStop(0, '#cbd5e1');
  grad.addColorStop(0.5, '#f8fafc');
  grad.addColorStop(1, '#94a3b8');
  ctx.fillStyle = grad;
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(-58, -18, 116, 66, 10);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(71, 85, 105, 0.38)';
  ctx.lineWidth = 1.5;
  for (let gx = -40; gx <= 40; gx += 24) {
    ctx.beginPath();
    ctx.moveTo(gx, -18);
    ctx.lineTo(gx, 48);
    ctx.stroke();
  }
  for (let gy = -4; gy <= 40; gy += 18) {
    ctx.beginPath();
    ctx.moveTo(-58, gy);
    ctx.lineTo(58, gy);
    ctx.stroke();
  }

  // Items piled inside cart
  world.player.cart.forEach((id, idx) => {
    const prod = getProduct(id);
    if (!prod) return;
    const ix = -42 + (idx % 5) * 21;
    const iy = 10 - Math.floor(idx / 5) * 16;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.3)';
    ctx.beginPath();
    ctx.ellipse(ix, iy + 8, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '24px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(prod.icon, ix, iy);
  });

  // Red handlebar
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.roundRect(-50, -34, 100, 12, 6);
  ctx.fill();

  if (world.shopper === 'coco') drawCoco(ctx);
  else if (world.shopper === 'stitch') drawStitch(ctx);
  else drawGrandpa(ctx);

  ctx.restore();
}

export function drawEffects(ctx, world, W, H) {
  const anchor = cartScreenAnchor(W, H);
  ctx.save();
  // Flying grabbed items arcing into cart
  world.flyingItems.forEach((f) => {
    const p = Math.min(1, f.t / f.dur);
    const ease = 1 - Math.pow(1 - p, 2);
    const x = f.sx + (anchor.x - f.sx) * ease;
    const y = f.sy + (anchor.y - 36 - f.sy) * ease - Math.sin(p * Math.PI) * 65;
    ctx.globalAlpha = 1 - p * 0.15;
    ctx.font = `${Math.max(12, Math.round(f.size * (1 - p * 0.35)))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(f.icon, x, y);
  });

  // Sparkles
  world.particles.forEach((pt) => {
    const a = Math.max(0, 1 - pt.t / pt.life);
    ctx.globalAlpha = a;
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.r * a, 0, Math.PI * 2);
    ctx.fill();
  });

  // Floating popups
  ctx.textAlign = 'center';
  world.popups.forEach((pop) => {
    const p = pop.t / pop.life;
    ctx.globalAlpha = Math.max(0, 1 - p);
    ctx.font = '900 18px -apple-system, sans-serif';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(0,0,0,0.68)';
    ctx.fillStyle = pop.color;
    const py = pop.y - p * 42;
    ctx.strokeText(pop.text, pop.x, py);
    ctx.fillText(pop.text, pop.x, py);
  });
  ctx.globalAlpha = 1;
  ctx.restore();
}
