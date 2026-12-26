export const TILE_W = 1.0;
export const ISO_X = 0.68;
export const ISO_Y = 0.34;

export function createCamera(x = 420, y = 400, zoom = 1, viewW = 1280, viewH = 720) {
  return {
    x,
    y,
    zoom,
    cx: viewW * 0.5,
    cy: viewH * 0.5,
    viewW,
    viewH,
    shakeX: 0,
    shakeY: 0,
  };
}

/**
 * Exact 2:1 diamond isometric projection:
 *   sx = cx + ((wx - cam.x) - (wy - cam.y)) * ISO_X * zoom
 *   sy = cy + (((wx - cam.x) + (wy - cam.y)) * ISO_Y - wz) * zoom
 */
export function isoProject(wx, wy, wz = 0, cam) {
  const dx = wx - cam.x;
  const dy = wy - cam.y;
  const z = cam.zoom;
  return {
    sx: cam.cx + (dx - dy) * ISO_X * z + (cam.shakeX || 0),
    sy: cam.cy + ((dx + dy) * ISO_Y - wz) * z + (cam.shakeY || 0),
  };
}

/**
 * Exact analytical inverse of isoProject at wz = 0.
 */
export function isoUnproject(sx, sy, cam) {
  const z = cam.zoom;
  const px = (sx - cam.cx - (cam.shakeX || 0)) / (ISO_X * z); // dx - dy
  const py = (sy - cam.cy - (cam.shakeY || 0)) / (ISO_Y * z); // dx + dy
  const dx = (px + py) * 0.5;
  const dy = (py - px) * 0.5;
  return {
    wx: cam.x + dx,
    wy: cam.y + dy,
  };
}

export function computeCameraTarget(player, level, viewW, viewH) {
  const minDim = Math.min(viewW, viewH);
  const storeSpan = (level.width + level.height) * ISO_Y;
  const fitZoom = Math.min(
    (viewW * 0.88) / ((level.width + level.height) * ISO_X),
    (viewH * 0.84) / Math.max(storeSpan, 300),
  );
  const followZoom = viewW < 680
    ? Math.max(0.76, Math.min(0.95, minDim / 520))
    : Math.max(0.84, Math.min(1.06, fitZoom * 1.18));

  const targetZoom = level.width <= 900 && viewW >= 960
    ? Math.max(0.82, Math.min(0.98, fitZoom * 1.02))
    : followZoom;

  const lookAheadX = (player.vx || 0) * 0.16;
  const lookAheadY = (player.vy || 0) * 0.16;
  const tx = level.width <= 900 && viewW >= 960
    ? level.width * 0.5 + (player.x - level.width * 0.5) * 0.18
    : Math.max(level.width * 0.24, Math.min(level.width * 0.76, player.x + lookAheadX));
  const ty = level.height <= 880 && viewW >= 960
    ? level.height * 0.5 + (player.y - level.height * 0.5) * 0.18
    : Math.max(level.height * 0.22, Math.min(level.height * 0.80, player.y + lookAheadY));

  return { x: tx, y: ty, zoom: targetZoom };
}

export function updateCamera(cam, target, viewW, viewH, dt, instant = false) {
  cam.viewW = viewW;
  cam.viewH = viewH;
  cam.cx = viewW >= 1024 ? viewW * 0.555 : viewW * 0.5;
  cam.cy = viewH * 0.53;
  if (instant) {
    cam.x = target.x;
    cam.y = target.y;
    cam.zoom = target.zoom;
    return cam;
  }
  const lerp = 1 - Math.exp(-7.5 * dt);
  cam.x += (target.x - cam.x) * lerp;
  cam.y += (target.y - cam.y) * lerp;
  cam.zoom += (target.zoom - cam.zoom) * lerp;
  return cam;
}

function isBoxBehind(a, b) {
  const eps = 1.0;
  const ax2 = a.x + a.w;
  const ay2 = a.y + a.h;
  const bx2 = b.x + b.w;
  const by2 = b.y + b.h;
  const xOverlap = a.x < bx2 - eps && b.x < ax2 - eps;
  const yOverlap = a.y < by2 - eps && b.y < ay2 - eps;

  if (yOverlap && ax2 <= b.x + eps) return true;
  if (xOverlap && ay2 <= b.y + eps) return true;
  if (!xOverlap && !yOverlap && ax2 <= b.x + eps && ay2 <= b.y + eps) return true;
  return false;
}

export function sortIsoBoxes(items) {
  const n = items.length;
  if (n <= 1) return [...items];

  const key = (it) => (it.x + it.w * 0.5) + (it.y + it.h * 0.5) + (it.z || 0) * 0.001;
  const nodes = [...items].sort((a, b) => key(a) - key(b));

  const adj = Array.from({ length: n }, () => []);
  const indeg = new Int32Array(n);

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      if (isBoxBehind(nodes[i], nodes[j])) {
        adj[i].push(j);
        indeg[j]++;
      }
    }
  }

  const ready = [];
  for (let i = 0; i < n; i++) {
    if (indeg[i] === 0) ready.push(i);
  }

  const out = [];
  const placed = new Uint8Array(n);

  while (out.length < n) {
    let pick;
    if (ready.length > 0) {
      ready.sort((a, b) => a - b);
      pick = ready.shift();
    } else {
      pick = -1;
      for (let i = 0; i < n; i++) {
        if (!placed[i]) {
          pick = i;
          break;
        }
      }
      if (pick === -1) break;
    }
    if (placed[pick]) continue;
    placed[pick] = 1;
    out.push(nodes[pick]);
    for (const nxt of adj[pick]) {
      indeg[nxt]--;
      if (indeg[nxt] === 0 && !placed[nxt]) ready.push(nxt);
    }
  }

  return out;
}

export function pointInBox(px, py, box, pad = 0) {
  return (
    px >= box.x - pad &&
    px <= box.x + box.w + pad &&
    py >= box.y - pad &&
    py <= box.y + box.h + pad
  );
}

/**
 * Exact 6-vertex isometric convex hexagon silhouette hit-test for an extruded 3D box
 * (top-back t00 -> top-right t10 -> bottom-right b10 -> bottom-front b11 -> bottom-left b01 -> top-left t01).
 * Eliminates false-positive floor clicks in the empty screen corners outside diagonal shelves!
 */
export function hitTestIsoBox(sx, sy, box, cam, pad = 5) {
  const z = box.heightZ || 60;
  // Clockwise convex hull in screen space (+y down):
  // t00 (top) -> t10 (upper-right) -> b10 (lower-right) -> b11 (bottom) -> b01 (lower-left) -> t01 (upper-left)
  const hull = [
    isoProject(box.x, box.y, z, cam),
    isoProject(box.x + box.w, box.y, z, cam),
    isoProject(box.x + box.w, box.y, 0, cam),
    isoProject(box.x + box.w, box.y + box.h, 0, cam),
    isoProject(box.x, box.y + box.h, 0, cam),
    isoProject(box.x, box.y + box.h, z, cam),
  ];

  // Expand slightly around centroid for comfortable touch tolerance
  let cx = 0;
  let cy = 0;
  for (const p of hull) {
    cx += p.sx;
    cy += p.sy;
  }
  cx /= hull.length;
  cy /= hull.length;

  const polyPts = hull.map((p) => {
    const dx = p.sx - cx;
    const dy = p.sy - cy;
    const d = Math.hypot(dx, dy) || 1;
    return { sx: p.sx + (dx / d) * pad, sy: p.sy + (dy / d) * pad };
  });

  // Ray-casting point-in-polygon check (works regardless of winding)
  let inside = false;
  for (let i = 0, j = polyPts.length - 1; i < polyPts.length; j = i++) {
    const xi = polyPts[i].sx;
    const yi = polyPts[i].sy;
    const xj = polyPts[j].sx;
    const yj = polyPts[j].sy;
    const intersect = ((yi > sy) !== (yj > sy)) &&
      (sx < ((xj - xi) * (sy - yi)) / ((yj - yi) || 1e-9) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}
