import { CATEGORIES, getProduct } from '../data/products.js';
import { STORE_THEMES } from '../data/levels.js';
import {
  WALL_X,
  FLOOR_HALF,
  WALL_TOP_Y,
  TIER_Y,
  SHELF_START_Z,
  NEAR_MARGIN,
  GRAB_AHEAD,
  wallSegments,
  nudgePastGaps,
} from '../engine/corridors.js';
import { NEAR_CLIP, projWorld } from './camera.js';
import { t } from '../i18n.js';

const FLOOR_TILE_Z = 100;
const TIER_PLANK_THICK = 12;
const SHELF_STRUT_SPACING_Z = 220;
const GAP_PEEK_X = 130;
const PRODUCT_NEAR_CLIP = 40;
const FOG_FLOOR = 0.56;
const CHECKOUT_W = 136;
const CHECKOUT_H = 70;
const CHECKOUT_TOP = 55;

function catsLabel(cats, isMixed) {
  if (isMixed || !cats || !cats.length) return `🗂️ ${t('mixedAisle')}`;
  if (cats.length >= 3) {
    return cats.map((cid) => CATEGORIES[cid] ? `${CATEGORIES[cid].icon} ${t(CATEGORIES[cid].labelKey).slice(0, 5)}.` : cid).join(' ');
  }
  return cats.map((cid) => {
    const c = CATEGORIES[cid];
    return c ? `${c.icon} ${t(c.labelKey)}` : cid.toUpperCase();
  }).join(' · ');
}

function drawCeilingAndLights(ctx, world, cor, W, H, focal) {
  const theme = STORE_THEMES[world.level.store] || STORE_THEMES.lidl;
  const clipZ = Math.max(0, world.camera.z + NEAR_CLIP);
  const farZ = cor.farZ;

  // Ceiling plane
  const nl = projWorld(-FLOOR_HALF, WALL_TOP_Y + 120, clipZ, world.camera, W, H, focal);
  const nr = projWorld(FLOOR_HALF, WALL_TOP_Y + 120, clipZ, world.camera, W, H, focal);
  const fl = projWorld(-FLOOR_HALF, WALL_TOP_Y + 120, farZ, world.camera, W, H, focal);
  const fr = projWorld(FLOOR_HALF, WALL_TOP_Y + 120, farZ, world.camera, W, H, focal);
  const cg = ctx.createLinearGradient(0, nl.y, 0, fl.y);
  cg.addColorStop(0, theme.ceilTop);
  cg.addColorStop(1, theme.ceilBot);
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.moveTo(nl.x, nl.y);
  ctx.lineTo(nr.x, nr.y);
  ctx.lineTo(fr.x, fr.y);
  ctx.lineTo(fl.x, fl.y);
  ctx.closePath();
  ctx.fill();

  // Store-branded ceiling fluorescent light strips
  for (let z = Math.ceil(clipZ / 220) * 220; z < farZ; z += 220) {
    const p = projWorld(0, WALL_TOP_Y + 108, z, world.camera, W, H, focal);
    if (p.scale < 0.04) continue;
    const lw = 110 * p.scale;
    const lh = Math.max(3, 12 * p.scale);
    ctx.save();
    ctx.shadowColor = 'rgba(255,255,255,0.65)';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(p.x - lw / 2, p.y - lh / 2, lw, lh);
    ctx.restore();
  }

  // Colored store accent fascia rails along both wall tops
  [-1, 1].forEach((side) => {
    const x = side * WALL_X;
    const a = projWorld(x, WALL_TOP_Y + 12, clipZ, world.camera, W, H, focal);
    const b = projWorld(x, WALL_TOP_Y + 12, farZ, world.camera, W, H, focal);
    ctx.strokeStyle = theme.stripe;
    ctx.lineWidth = Math.max(2, 6 * a.scale);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  });
}

function drawAisleFloor(ctx, world, cor, W, H, focal) {
  const clipZ = world.camera.z + NEAR_CLIP;
  const farZ = cor.farZ;
  const topZ = Math.ceil(farZ / FLOOR_TILE_Z) * FLOOR_TILE_Z;

  for (let z = topZ; z >= 0; z -= FLOOR_TILE_Z) {
    let zNear = z;
    const zFar = z + FLOOR_TILE_Z;
    if (zFar <= clipZ) continue;
    if (zNear < clipZ) zNear = clipZ;
    const pNL = projWorld(-FLOOR_HALF, 0, zNear, world.camera, W, H, focal);
    const pNR = projWorld(FLOOR_HALF, 0, zNear, world.camera, W, H, focal);
    const pFL = projWorld(-FLOOR_HALF, 0, zFar, world.camera, W, H, focal);
    const pFR = projWorld(FLOOR_HALF, 0, zFar, world.camera, W, H, focal);
    const checker = Math.round(z / FLOOR_TILE_Z) % 2 === 0;
    ctx.fillStyle = checker ? '#94a3b8' : '#64748b';
    ctx.beginPath();
    ctx.moveTo(pNL.x, pNL.y);
    ctx.lineTo(pNR.x, pNR.y);
    ctx.lineTo(pFR.x, pFR.y);
    ctx.lineTo(pFL.x, pFL.y);
    ctx.closePath();
    ctx.fill();
  }

  // Center guide stripe
  const sN = projWorld(0, 1, Math.max(0, clipZ), world.camera, W, H, focal);
  const sF = projWorld(0, 1, farZ, world.camera, W, H, focal);
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.42)';
  ctx.lineWidth = Math.max(1, 3 * sN.scale);
  ctx.setLineDash([16 * sN.scale, 14 * sN.scale]);
  ctx.beginPath();
  ctx.moveTo(sN.x, sN.y);
  ctx.lineTo(sF.x, sF.y);
  ctx.stroke();
  ctx.setLineDash([]);

  // Painted floor turn arrows leading into each junction
  cor.junctions.forEach((j) => {
    if (j.z < clipZ || j.z > farZ) return;
    const p = projWorld(j.dir === 'L' ? -56 : 56, 2, j.z, world.camera, W, H, focal);
    if (p.scale < 0.08) return;
    ctx.fillStyle = '#4ade80';
    ctx.globalAlpha = 0.72 + Math.sin(world.elapsed * 5) * 0.2;
    ctx.font = `900 ${Math.max(14, Math.round(48 * p.scale))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(j.dir === 'L' ? '↰' : '↱', p.x, p.y);
  });
  ctx.restore();
}

function drawBackWall(ctx, world, cor, W, H, focal) {
  const theme = STORE_THEMES[world.level.store] || STORE_THEMES.lidl;
  const z = cor.farZ;
  const bl = projWorld(-FLOOR_HALF, 0, z, world.camera, W, H, focal);
  const br = projWorld(FLOOR_HALF, 0, z, world.camera, W, H, focal);
  const tl = projWorld(-FLOOR_HALF, WALL_TOP_Y + 120, z, world.camera, W, H, focal);
  const tr = projWorld(FLOOR_HALF, WALL_TOP_Y + 120, z, world.camera, W, H, focal);
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.moveTo(bl.x, bl.y);
  ctx.lineTo(br.x, br.y);
  ctx.lineTo(tr.x, tr.y);
  ctx.lineTo(tl.x, tl.y);
  ctx.closePath();
  ctx.fill();

  // Far-wall store brand sign
  const sp = projWorld(0, WALL_TOP_Y + 40, z - 4, world.camera, W, H, focal);
  if (sp.scale > 0.04) {
    const f = Math.max(10, Math.min(26, 46 * sp.scale));
    ctx.save();
    ctx.font = `900 ${f}px -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label = theme.name;
    const tw = ctx.measureText(label).width;
    ctx.fillStyle = theme.accent;
    ctx.strokeStyle = theme.stripe;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(sp.x - tw / 2 - f * 0.7, sp.y - f * 0.8, tw + f * 1.4, f * 1.6, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, sp.x, sp.y);
    ctx.restore();
  }
}

function drawWallGapOpening(ctx, world, sideSign, x, g0, g1, junction, W, H, focal) {
  const outerX = x + sideSign * GAP_PEEK_X;
  const b0 = projWorld(x, 0, g0, world.camera, W, H, focal);
  const b1 = projWorld(x, 0, g1, world.camera, W, H, focal);
  const t0 = projWorld(x, WALL_TOP_Y, g0, world.camera, W, H, focal);
  const t1 = projWorld(x, WALL_TOP_Y, g1, world.camera, W, H, focal);

  ctx.fillStyle = 'rgba(4, 9, 20, 0.9)';
  ctx.beginPath();
  ctx.moveTo(b0.x, b0.y);
  ctx.lineTo(b1.x, b1.y);
  ctx.lineTo(t1.x, t1.y);
  ctx.lineTo(t0.x, t0.y);
  ctx.closePath();
  ctx.fill();

  const o0 = projWorld(outerX, 0, g0, world.camera, W, H, focal);
  const o1 = projWorld(outerX, 0, g1, world.camera, W, H, focal);
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.moveTo(b0.x, b0.y);
  ctx.lineTo(b1.x, b1.y);
  ctx.lineTo(o1.x, o1.y);
  ctx.lineTo(o0.x, o0.y);
  ctx.closePath();
  ctx.fill();

  // Junction destination signboard above doorway
  if (junction) {
    const midZ = (g0 + g1) / 2;
    const sp = projWorld(x - sideSign * 26, WALL_TOP_Y + 26, midZ, world.camera, W, H, focal);
    if (sp.scale > 0.06) {
      let label = '';
      if (junction.destIsSpine) label = `${junction.dir === 'L' ? '↰' : '↱'} ${t('mixedAisle')}`;
      else {
        const catTxt = (junction.destCats || []).map((c) => CATEGORIES[c] ? `${CATEGORIES[c].icon} ${t(CATEGORIES[c].labelKey)}` : c).join(' · ');
        label = `${junction.dir === 'L' ? '↰' : '↱'} ${catTxt}${junction.destHasCheckout ? ' · 💳' : ''}`;
      }
      const f = Math.max(9, Math.min(18, 28 * sp.scale));
      ctx.save();
      ctx.font = `900 ${f}px -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const tw = ctx.measureText(label).width;
      ctx.fillStyle = junction.destHasCheckout ? 'rgba(22, 163, 74, 0.94)' : 'rgba(15, 23, 42, 0.92)';
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(sp.x - tw / 2 - f * 0.6, sp.y - f * 0.78, tw + f * 1.2, f * 1.56, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.fillText(label, sp.x, sp.y);
      ctx.restore();
    }
  }
}

function drawShelfWall(ctx, world, sideSign, label, cor, W, H, focal) {
  const x = sideSign * WALL_X;
  const nearZ = Math.max(0, world.camera.z + NEAR_CLIP);
  const farZ = cor.farZ;
  if (farZ - nearZ < 1) return;

  const sideKey = sideSign === -1 ? 'L' : 'R';
  const sideGaps = (cor.gaps && cor.gaps[sideKey]) || [];
  const { segs, gaps: visibleGaps } = wallSegments(nearZ, farZ, sideGaps);

  segs.forEach(([segNear, segFar]) => {
    const bBot = projWorld(x, 0, segNear, world.camera, W, H, focal);
    const fBot = projWorld(x, 0, segFar, world.camera, W, H, focal);
    const fTop = projWorld(x, WALL_TOP_Y, segFar, world.camera, W, H, focal);
    const bTop = projWorld(x, WALL_TOP_Y, segNear, world.camera, W, H, focal);

    const grad = ctx.createLinearGradient(bBot.x, bBot.y, bTop.x, bTop.y);
    grad.addColorStop(0, '#3e4e68');
    grad.addColorStop(1, '#1e293b');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(bBot.x, bBot.y);
    ctx.lineTo(fBot.x, fBot.y);
    ctx.lineTo(fTop.x, fTop.y);
    ctx.lineTo(bTop.x, bTop.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Vertical struts
    for (let sz = Math.ceil(segNear / SHELF_STRUT_SPACING_Z) * SHELF_STRUT_SPACING_Z; sz <= segFar; sz += SHELF_STRUT_SPACING_Z) {
      const pb = projWorld(x, 0, sz, world.camera, W, H, focal);
      const pt = projWorld(x, WALL_TOP_Y, sz, world.camera, W, H, focal);
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.lineWidth = Math.max(1, 3 * pb.scale);
      ctx.beginPath();
      ctx.moveTo(pb.x, pb.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
    }

    // 4 solid shelf planks
    TIER_Y.forEach((ty) => {
      const surfN = projWorld(x, ty, segNear, world.camera, W, H, focal);
      const surfF = projWorld(x, ty, segFar, world.camera, W, H, focal);
      const edgeN = projWorld(x, ty - TIER_PLANK_THICK, segNear, world.camera, W, H, focal);
      const edgeF = projWorld(x, ty - TIER_PLANK_THICK, segFar, world.camera, W, H, focal);
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.moveTo(surfN.x, surfN.y);
      ctx.lineTo(surfF.x, surfF.y);
      ctx.lineTo(edgeF.x, edgeF.y);
      ctx.lineTo(edgeN.x, edgeN.y);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(241, 245, 249, 0.78)';
      ctx.lineWidth = Math.max(1, 2 * surfN.scale);
      ctx.beginPath();
      ctx.moveTo(surfN.x, surfN.y);
      ctx.lineTo(surfF.x, surfF.y);
      ctx.stroke();
    });
  });

  visibleGaps.forEach(([g0, g1]) => {
    const mid = (g0 + g1) / 2;
    const junc = cor.junctions.find((j) => j.dir === sideKey && Math.abs(j.z - mid) < 130);
    drawWallGapOpening(ctx, world, sideSign, x, g0, g1, junc, W, H, focal);
  });

  // Department overhead sign (keep compact so it never clips on portrait screens)
  const signZ = nudgePastGaps(SHELF_START_Z + 60, sideGaps);
  const signP = projWorld(x, WALL_TOP_Y + 46, signZ, world.camera, W, H, focal);
  if (signP.scale > 0.04) {
    const f = Math.max(8, Math.min(14, 24 * signP.scale));
    ctx.save();
    ctx.font = `800 ${f}px -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const tw = ctx.measureText(label).width;
    ctx.fillStyle = 'rgba(2, 132, 199, 0.92)';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(signP.x - tw / 2 - f * 0.5, signP.y - f * 0.78, tw + f, f * 1.56, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.fillText(label, signP.x, signP.y);
    ctx.restore();
  }
}

function drawCheckoutStructure(ctx, world, cor, W, H, focal) {
  const cz = cor.checkoutZ;
  const z0 = cz - CHECKOUT_H / 2;
  const z1 = cz + CHECKOUT_H / 2;
  const xL = -CHECKOUT_W / 2;
  const xR = CHECKOUT_W / 2;

  const nb = projWorld(xL, 0, z0, world.camera, W, H, focal);
  const nbR = projWorld(xR, 0, z0, world.camera, W, H, focal);
  const nt = projWorld(xL, CHECKOUT_TOP, z0, world.camera, W, H, focal);
  const ntR = projWorld(xR, CHECKOUT_TOP, z0, world.camera, W, H, focal);
  const ft = projWorld(xL, CHECKOUT_TOP, z1, world.camera, W, H, focal);
  const ftR = projWorld(xR, CHECKOUT_TOP, z1, world.camera, W, H, focal);

  ctx.fillStyle = '#14532d';
  ctx.strokeStyle = '#22c55e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(nb.x, nb.y);
  ctx.lineTo(nbR.x, nbR.y);
  ctx.lineTo(ntR.x, ntR.y);
  ctx.lineTo(nt.x, nt.y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Conveyor belt top
  ctx.fillStyle = '#1f2937';
  ctx.beginPath();
  ctx.moveTo(nt.x, nt.y);
  ctx.lineTo(ntR.x, ntR.y);
  ctx.lineTo(ftR.x, ftR.y);
  ctx.lineTo(ft.x, ft.y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Red barcode laser line
  const la = projWorld(xL + 10, CHECKOUT_TOP + 2, cz, world.camera, W, H, focal);
  const lb = projWorld(xR - 10, CHECKOUT_TOP + 2, cz, world.camera, W, H, focal);
  ctx.save();
  ctx.shadowColor = '#ef4444';
  ctx.shadowBlur = world.status === 'scanning' ? 18 : 8;
  ctx.strokeStyle = world.status === 'scanning' ? '#ff3b5c' : 'rgba(239, 68, 68, 0.85)';
  ctx.lineWidth = Math.max(2, (world.status === 'scanning' ? 6 : 4) * la.scale);
  ctx.beginPath();
  ctx.moveTo(la.x, la.y);
  ctx.lineTo(lb.x, lb.y);
  ctx.stroke();
  ctx.restore();

  // Animated scanned items gliding across conveyor belt
  if (world.status === 'scanning' && world.checkoutScan) {
    const sc = world.checkoutScan;
    const p = Math.min(1, sc.t / sc.dur);
    const activeIdx = Math.min(sc.items.length - 1, Math.floor(p * sc.items.length));
    const prod = getProduct(sc.items[activeIdx]);
    if (prod) {
      const ix = xL + (xR - xL) * ((p * sc.items.length) % 1);
      const ip = projWorld(ix, CHECKOUT_TOP + 18, cz, world.camera, W, H, focal);
      ctx.font = `${Math.max(20, Math.round(42 * ip.scale))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(prod.icon, ip.x, ip.y);
    }
  }

  // Checkout overhead badge
  const lp = projWorld(0, CHECKOUT_TOP + 58, cz, world.camera, W, H, focal);
  if (lp.scale > 0.03) {
    const f = Math.max(9, Math.min(20, 34 * lp.scale));
    const label = world.status === 'scanning' ? t('scanning') : t('checkout');
    ctx.save();
    ctx.font = `900 ${f}px -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const tw = ctx.measureText(label).width;
    ctx.fillStyle = world.hasAllItems() ? 'rgba(22, 163, 74, 0.95)' : 'rgba(15, 23, 42, 0.9)';
    ctx.strokeStyle = world.hasAllItems() ? '#86efac' : '#38bdf8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(lp.x - tw / 2 - f * 0.6, lp.y - f * 0.8, tw + f * 1.2, f * 1.6, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.fillText(label, lp.x, lp.y);
    ctx.restore();
  }
}

function drawProductBillboard(ctx, world, entry, fogRange, W, H, focal) {
  const d = entry.z - world.camera.z;
  if (d < PRODUCT_NEAR_CLIP) return null;
  const p = projWorld(entry.x, entry.y, entry.z, world.camera, W, H, focal);
  if (p.scale < 0.015) return null;
  const prod = getProduct(entry.id);
  if (!prod) return null;

  const aheadZ = entry.z - world.player.z;
  const reachable = aheadZ > NEAR_MARGIN && aheadZ < GRAB_AHEAD;
  const isPromo = world.promoKeySet.has(entry.key);
  const collected = world.player.cart.includes(entry.id);
  const onList = world.level.targetItems.includes(entry.id);

  const fontSize = Math.max(9, 34 * p.scale);
  const fogAlpha = Math.max(FOG_FLOOR, 1 - d / fogRange);
  const alpha = reachable ? 1 : fogAlpha;

  ctx.save();
  // Shelf shadow
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + fontSize * 0.44, fontSize * 0.42, fontSize * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = alpha;
  const tileR = fontSize * 0.64;
  ctx.fillStyle = isPromo && !collected ? 'rgba(254, 240, 138, 0.94)' : 'rgba(241, 245, 249, 0.88)';
  ctx.strokeStyle = isPromo && !collected ? '#f59e0b' : 'rgba(100, 116, 139, 0.55)';
  ctx.lineWidth = Math.max(1, (isPromo ? 2.2 : 1.2) * p.scale);
  ctx.beginPath();
  ctx.roundRect(p.x - tileR, p.y - tileR, tileR * 2, tileR * 2, tileR * 0.28);
  ctx.fill();
  ctx.stroke();

  ctx.font = `${fontSize}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(prod.icon, p.x, p.y);
  ctx.globalAlpha = 1;

  if (collected && onList) {
    ctx.fillStyle = '#16a34a';
    ctx.beginPath();
    ctx.arc(p.x + tileR * 0.72, p.y - tileR * 0.72, Math.max(5, fontSize * 0.26), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = `900 ${Math.max(7, Math.round(fontSize * 0.34))}px sans-serif`;
    ctx.fillText('✓', p.x + tileR * 0.72, p.y - tileR * 0.7);
  } else if (isPromo) {
    const bf = Math.max(6.5, Math.round(fontSize * 0.24));
    const pw = bf * 4.1;
    const ph = bf * 1.4;
    const px = p.x + tileR * 0.1;
    const py = p.y - tileR - ph * 0.35;
    ctx.fillStyle = '#f59e0b';
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(px - pw / 2, py - ph / 2, pw, ph, ph / 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.font = `900 ${bf}px sans-serif`;
    ctx.fillText(t('promoTag'), px, py + 0.5);
  }

  if (reachable) {
    const ringColor = isPromo && !collected
      ? 'rgba(250, 204, 21, 0.96)'
      : (onList && !collected ? 'rgba(74, 222, 128, 0.96)' : 'rgba(148, 163, 184, 0.62)');
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = Math.max(1.6, 2.6 * p.scale);
    ctx.beginPath();
    ctx.arc(p.x, p.y, fontSize * 0.86, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  return { entry, prod, x: p.x, y: p.y, r: Math.max(26, fontSize * 0.95), reachable };
}

export function drawCorridorScene(ctx, world, cor, W, H, focal) {
  const fogRange = Math.max(600, cor.farZ - SHELF_START_Z);
  drawCeilingAndLights(ctx, world, cor, W, H, focal);
  drawAisleFloor(ctx, world, cor, W, H, focal);
  drawBackWall(ctx, world, cor, W, H, focal);
  drawShelfWall(ctx, world, -1, catsLabel(cor.leftCats, cor.isMixed), cor, W, H, focal);
  drawShelfWall(ctx, world, 1, catsLabel(cor.rightCats, cor.isMixed), cor, W, H, focal);
  if (cor.hasCheckout) drawCheckoutStructure(ctx, world, cor, W, H, focal);

  const hits = [];
  cor.products
    .slice()
    .sort((a, b) => b.z - a.z)
    .forEach((entry) => {
      const hit = drawProductBillboard(ctx, world, entry, fogRange, W, H, focal);
      if (hit) hits.push(hit);
    });
  return hits;
}
