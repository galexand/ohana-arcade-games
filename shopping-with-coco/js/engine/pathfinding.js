export const NAV_CELL = 40;

export function createNavGrid(level, pad = 24, cellSize = NAV_CELL) {
  const cols = Math.ceil(level.width / cellSize);
  const rows = Math.ceil(level.height / cellSize);
  const blocked = new Uint8Array(cols * rows);
  const obstacles = [...level.shelves, level.checkout];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = c * cellSize + cellSize * 0.5;
      const cy = r * cellSize + cellSize * 0.5;
      if (cx < pad || cx > level.width - pad || cy < pad || cy > level.height - pad) {
        blocked[r * cols + c] = 1;
        continue;
      }
      for (const box of obstacles) {
        if (
          cx >= box.x - pad &&
          cx <= box.x + box.w + pad &&
          cy >= box.y - pad &&
          cy <= box.y + box.h + pad
        ) {
          blocked[r * cols + c] = 1;
          break;
        }
      }
    }
  }

  return {
    cols,
    rows,
    cellSize,
    width: level.width,
    height: level.height,
    blocked,
    obstacles,
  };
}

export function isCellWalkable(grid, c, r) {
  if (c < 0 || r < 0 || c >= grid.cols || r >= grid.rows) return false;
  return grid.blocked[r * grid.cols + c] === 0;
}

export function worldToCell(grid, wx, wy) {
  return {
    c: Math.max(0, Math.min(grid.cols - 1, Math.floor(wx / grid.cellSize))),
    r: Math.max(0, Math.min(grid.rows - 1, Math.floor(wy / grid.cellSize))),
  };
}

export function cellToWorld(grid, c, r) {
  return {
    x: c * grid.cellSize + grid.cellSize * 0.5,
    y: r * grid.cellSize + grid.cellSize * 0.5,
  };
}

function nearestWalkableCell(grid, c0, r0, maxRadius = 6) {
  if (isCellWalkable(grid, c0, r0)) return { c: c0, r: r0 };
  let best = null;
  let bestD2 = Infinity;
  for (let rad = 1; rad <= maxRadius; rad++) {
    for (let dr = -rad; dr <= rad; dr++) {
      for (let dc = -rad; dc <= rad; dc++) {
        if (Math.abs(dr) !== rad && Math.abs(dc) !== rad) continue;
        const nc = c0 + dc;
        const nr = r0 + dr;
        if (!isCellWalkable(grid, nc, nr)) continue;
        const d2 = dc * dc + dr * dr;
        if (d2 < bestD2) {
          bestD2 = d2;
          best = { c: nc, r: nr };
        }
      }
    }
    if (best) return best;
  }
  return null;
}

function lineWalkable(grid, x1, y1, x2, y2) {
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const steps = Math.max(2, Math.ceil(dist / (grid.cellSize * 0.35)));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const x = x1 + (x2 - x1) * t;
    const y = y1 + (y2 - y1) * t;
    const { c, r } = worldToCell(grid, x, y);
    if (!isCellWalkable(grid, c, r)) return false;
  }
  return true;
}

function smoothPath(grid, pts) {
  if (pts.length <= 2) return pts;
  const out = [pts[0]];
  let i = 0;
  while (i < pts.length - 1) {
    let farthest = i + 1;
    for (let j = pts.length - 1; j > i + 1; j--) {
      if (lineWalkable(grid, pts[i].x, pts[i].y, pts[j].x, pts[j].y)) {
        farthest = j;
        break;
      }
    }
    out.push(pts[farthest]);
    i = farthest;
  }
  return out;
}

const DIRS = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, 1.4142135],
  [1, -1, 1.4142135],
  [-1, 1, 1.4142135],
  [-1, -1, 1.4142135],
];

export function findPath(grid, startX, startY, goalX, goalY) {
  const sRaw = worldToCell(grid, startX, startY);
  const gRaw = worldToCell(grid, goalX, goalY);
  const start = nearestWalkableCell(grid, sRaw.c, sRaw.r);
  const goal = nearestWalkableCell(grid, gRaw.c, gRaw.r);
  if (!start || !goal) return [];

  if (start.c === goal.c && start.r === goal.r) {
    return [{ x: Math.max(24, Math.min(grid.width - 24, goalX)), y: Math.max(24, Math.min(grid.height - 24, goalY)) }];
  }

  const total = grid.cols * grid.rows;
  const gScore = new Float32Array(total).fill(Infinity);
  const fScore = new Float32Array(total).fill(Infinity);
  const cameFrom = new Int32Array(total).fill(-1);
  const closed = new Uint8Array(total);
  const inOpen = new Uint8Array(total);

  const idx = (c, r) => r * grid.cols + c;
  const sIdx = idx(start.c, start.r);
  const gIdx = idx(goal.c, goal.r);

  const h = (c, r) => Math.hypot(goal.c - c, goal.r - r);
  gScore[sIdx] = 0;
  fScore[sIdx] = h(start.c, start.r);

  const open = [sIdx];
  inOpen[sIdx] = 1;

  while (open.length > 0) {
    let bestPos = 0;
    let cur = open[0];
    let bestF = fScore[cur];
    for (let i = 1; i < open.length; i++) {
      const node = open[i];
      if (fScore[node] < bestF) {
        bestF = fScore[node];
        cur = node;
        bestPos = i;
      }
    }

    if (cur === gIdx) {
      const rev = [];
      let p = cur;
      while (p !== -1 && p !== sIdx) {
        const pc = p % grid.cols;
        const pr = Math.floor(p / grid.cols);
        rev.push(cellToWorld(grid, pc, pr));
        p = cameFrom[p];
      }
      rev.reverse();
      const raw = [{ x: startX, y: startY }, ...rev];
      const smoothed = smoothPath(grid, raw);
      smoothed.shift(); // drop start point
      return smoothed;
    }

    open.splice(bestPos, 1);
    inOpen[cur] = 0;
    closed[cur] = 1;

    const cc = cur % grid.cols;
    const cr = Math.floor(cur / grid.cols);

    for (const [dc, dr, cost] of DIRS) {
      const nc = cc + dc;
      const nr = cr + dr;
      if (!isCellWalkable(grid, nc, nr)) continue;
      // Prevent diagonal corner cutting through solid shelves
      if (dc !== 0 && dr !== 0) {
        if (!isCellWalkable(grid, cc + dc, cr) || !isCellWalkable(grid, cc, cr + dr)) continue;
      }
      const nIdx = idx(nc, nr);
      if (closed[nIdx]) continue;
      const tentative = gScore[cur] + cost;
      if (tentative < gScore[nIdx]) {
        cameFrom[nIdx] = cur;
        gScore[nIdx] = tentative;
        fScore[nIdx] = tentative + h(nc, nr);
        if (!inOpen[nIdx]) {
          open.push(nIdx);
          inOpen[nIdx] = 1;
        }
      }
    }
  }

  return [];
}

export function isReachable(grid, x1, y1, x2, y2) {
  return findPath(grid, x1, y1, x2, y2).length > 0;
}

export function findNearestAccessPoint(grid, box, fromX, fromY, margin = 42) {
  const candidates = [];
  const stepsX = Math.max(2, Math.floor(box.w / 60) + 1);
  const stepsY = Math.max(2, Math.floor(box.h / 60) + 1);

  for (let i = 0; i <= stepsX; i++) {
    const x = box.x + (box.w * i) / stepsX;
    candidates.push({ x, y: box.y - margin });
    candidates.push({ x, y: box.y + box.h + margin });
  }
  for (let i = 0; i <= stepsY; i++) {
    const y = box.y + (box.h * i) / stepsY;
    candidates.push({ x: box.x - margin, y });
    candidates.push({ x: box.x + box.w + margin, y });
  }

  let best = null;
  let bestDist = Infinity;
  for (const pt of candidates) {
    if (pt.x < 28 || pt.x > grid.width - 28 || pt.y < 28 || pt.y > grid.height - 28) continue;
    const { c, r } = worldToCell(grid, pt.x, pt.y);
    if (!isCellWalkable(grid, c, r)) continue;
    const d = Math.hypot(pt.x - fromX, pt.y - fromY);
    if (d < bestDist) {
      bestDist = d;
      best = pt;
    }
  }

  if (best) return best;
  const fallback = nearestWalkableCell(
    grid,
    Math.floor((box.x + box.w * 0.5) / grid.cellSize),
    Math.floor((box.y + box.h * 0.5) / grid.cellSize),
    8,
  );
  return fallback ? cellToWorld(grid, fallback.c, fallback.r) : { x: fromX, y: fromY };
}
