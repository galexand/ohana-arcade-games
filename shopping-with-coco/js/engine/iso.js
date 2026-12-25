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
  // Fit comfortably on desktop while keeping crisp zoom-in on larger stores & phones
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

/**
 * Returns true if axis-aligned box A is strictly behind box B in isometric (1,1) view.
 */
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

/**
 * Topological painter's-algorithm sort for axis-aligned 3D isometric boxes:
 * Each item must have { x, y, w, h, z? }.
 * Items earlier in the returned array are drawn FIRST (further behind).
 */
export function sortIsoBoxes(items) {
  const n = items.length;
  if (n <= 1) return [...items];

  const key = (it) => (it.x + it.w * 0.5) + (it.y + it.h * 0.5) + (it.z || 0) * 0.001;
  // Pre-sort by center sum for deterministic tie-breaking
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

  // Kahn's topological sort picking the smallest center-sum available node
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
      // Cycle fallback: pick unplaced node with smallest center sum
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
 * Checks whether screen point (sx, sy) lands on the visible isometric bounding volume
 * of an extruded 3D box (top face + front-left + front-right faces).
 */
export function hitTestIsoBox(sx, sy, box, cam) {
  const z = box.heightZ || 60;
  const corners = [
    isoProject(box.x, box.y, z, cam),
    isoProject(box.x + box.w, box.y, z, cam),
    isoProject(box.x + box.w, box.y + box.h, z, cam),
    isoProject(box.x, box.y + box.h, z, cam),
    isoProject(box.x, box.y, 0, cam),
    isoProject(box.x + box.w, box.y, 0, cam),
    isoProject(box.x + box.w, box.y + box.h, 0, cam),
    isoProject(box.x, box.y + box.h, 0, cam),
  ];
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const c of corners) {
    if (c.sx < minX) minX = c.sx;
    if (c.sx > maxX) maxX = c.sx;
    if (c.sy < minY) minY = c.sy;
    if (c.sy > maxY) maxY = c.sy;
  }
  const pad = 6;
  return sx >= minX - pad && sx <= maxX + pad && sy >= minY - pad && sy <= maxY + pad;
}
