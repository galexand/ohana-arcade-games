// 11x9 odd-r pointed-top hexagonal grid math, BFS reachability, AoE rings & pixel projection.

export const HEX_COLS = 11;
export const HEX_ROWS = 9;

export function inHexBounds(col, row) {
  return col >= 0 && row >= 0 && col < HEX_COLS && row < HEX_ROWS;
}

export function hexKey(col, row) {
  return `${col},${row}`;
}

export function offsetToCube(col, row) {
  const q = col - ((row - (row & 1)) >> 1);
  const r = row;
  const s = -q - r;
  return { q, r, s };
}

export function cubeToOffset(q, r) {
  const col = q + ((r - (r & 1)) >> 1);
  const row = r;
  return { col, row };
}

export function hexDistance(a, b) {
  const ca = offsetToCube(a.col, a.row);
  const cb = offsetToCube(b.col, b.row);
  return Math.max(Math.abs(ca.q - cb.q), Math.abs(ca.r - cb.r), Math.abs(ca.s - cb.s));
}

const EVEN_ROW_DIRS = [[1, 0], [0, -1], [-1, -1], [-1, 0], [-1, 1], [0, 1]];
const ODD_ROW_DIRS  = [[1, 0], [1, -1], [0, -1], [-1, 0], [0, 1], [1, 1]];

export function getHexNeighbors(col, row) {
  const dirs = (row & 1) ? ODD_ROW_DIRS : EVEN_ROW_DIRS;
  const out = [];
  for (const [dc, dr] of dirs) {
    const nc = col + dc;
    const nr = row + dr;
    if (inHexBounds(nc, nr)) out.push({ col: nc, row: nr });
  }
  return out;
}

export function getHexArea(center, radius) {
  const out = [];
  for (let row = 0; row < HEX_ROWS; row++) {
    for (let col = 0; col < HEX_COLS; col++) {
      if (hexDistance(center, { col, row }) <= radius) {
        out.push({ col, row });
      }
    }
  }
  return out;
}

// Returns the hex immediately behind `target` along the direction from `attacker` (for flameBreath splash).
export function getHexBehind(attacker, target) {
  const ca = offsetToCube(attacker.col, attacker.row);
  const ct = offsetToCube(target.col, target.row);
  const dq = Math.sign(ct.q - ca.q);
  const dr = Math.sign(ct.r - ca.r);
  const ds = Math.sign(ct.s - ca.s);
  if (Math.abs(dq) + Math.abs(dr) + Math.abs(ds) !== 2) return null;
  const off = cubeToOffset(ct.q + dq, ct.r + dr);
  return inHexBounds(off.col, off.row) ? off : null;
}

export function getHexReachable(start, maxSteps, isPassableFn, isLandingBlockedFn, isFlying = false) {
  const reachable = new Map();
  const startKey = hexKey(start.col, start.row);
  const visited = new Map();
  visited.set(startKey, { col: start.col, row: start.row, dist: 0, parent: null });
  const queue = [{ col: start.col, row: start.row, dist: 0 }];
  let head = 0;

  while (head < queue.length) {
    const cur = queue[head++];
    if (cur.dist >= maxSteps) continue;

    for (const nb of getHexNeighbors(cur.col, cur.row)) {
      const k = hexKey(nb.col, nb.row);
      if (visited.has(k)) continue;
      if (!isFlying) {
        if (!isPassableFn(nb.col, nb.row)) continue;
        if (isLandingBlockedFn(nb.col, nb.row)) continue;
      }
      const nextDist = cur.dist + 1;
      const entry = { col: nb.col, row: nb.row, dist: nextDist, parent: hexKey(cur.col, cur.row) };
      visited.set(k, entry);
      queue.push(entry);
      if (!isLandingBlockedFn(nb.col, nb.row) && isPassableFn(nb.col, nb.row)) {
        reachable.set(k, entry);
      }
    }
  }

  return reachable;
}

export function reconstructHexPath(reachableMap, target) {
  const k = hexKey(target.col, target.row);
  const end = reachableMap.get(k);
  if (!end) return [];
  const path = [];
  let cur = end;
  while (cur) {
    path.push({ col: cur.col, row: cur.row });
    if (!cur.parent) break;
    // Find parent inside reachableMap or stop when parent is start
    const next = reachableMap.get(cur.parent);
    if (!next) break;
    cur = next;
  }
  path.reverse();
  return path;
}

const SQRT3 = Math.sqrt(3);

// Pointed-top odd-r hex center in pixel space.
export function hexToPixel(col, row, radius, originX = 0, originY = 0) {
  const x = originX + radius * SQRT3 * (col + 0.5 * (row & 1));
  const y = originY + radius * 1.5 * row;
  return { x, y };
}

function cubeRound(fq, fr, fs) {
  let q = Math.round(fq);
  let r = Math.round(fr);
  let s = Math.round(fs);
  const qDiff = Math.abs(q - fq);
  const rDiff = Math.abs(r - fr);
  const sDiff = Math.abs(s - fs);
  if (qDiff > rDiff && qDiff > sDiff) q = -r - s;
  else if (rDiff > sDiff) r = -q - s;
  else s = -q - r;
  return { q, r, s };
}

export function pixelToHex(px, py, radius, originX = 0, originY = 0) {
  const lx = px - originX;
  const ly = py - originY;
  const fq = ((SQRT3 / 3) * lx - (1 / 3) * ly) / radius;
  const fr = ((2 / 3) * ly) / radius;
  const fs = -fq - fr;
  const rounded = cubeRound(fq, fr, fs);
  const off = cubeToOffset(rounded.q, rounded.r);
  if (!inHexBounds(off.col, off.row)) return null;
  return off;
}
