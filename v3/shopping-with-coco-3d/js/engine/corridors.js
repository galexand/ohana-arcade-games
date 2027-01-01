import { PRODUCTS, LEFT_WALL_CATS, RIGHT_WALL_CATS, idsForCats } from '../data/products.js';
import { LEVELS } from '../data/levels.js';

export const WALL_X = 170;
export const FLOOR_HALF = WALL_X + 25;
export const WALL_TOP_Y = 260;
export const TIER_Y = [34, 96, 158, 220];
export const PRODUCT_INSET = 24;
export const SHELF_START_Z = 220;
export const SHELF_SPACING_Z = 130;

export const NEAR_MARGIN = 20;
export const GRAB_AHEAD = 310;

export const ENTRY_Z = 40;
export const TURN_WINDOW = 115;
export const WALL_GAP_HALF = TURN_WINDOW;

const SPINE_START_Z = 260;
const SPINE_JUNCTION_GAP = 320;

export function productSlotKey(corridorId, side, tier, z) {
  return `${corridorId}:${side}:${tier}:${z}`;
}

export function placeWallProducts(corridorId, ids, side, startZ, endZ, gaps) {
  if (!ids.length) return [];
  const x = side === 'L' ? -(WALL_X - PRODUCT_INSET) : (WALL_X - PRODUCT_INSET);
  const slots = Math.max(1, Math.floor((endZ - startZ) / SHELF_SPACING_Z) + 1);
  const tierOffset = Math.ceil(ids.length / TIER_Y.length);
  const arr = [];
  TIER_Y.forEach((ty, tier) => {
    let visibleIdx = 0;
    for (let i = 0; i < slots; i++) {
      const z = startZ + i * SHELF_SPACING_Z;
      if (gaps && gaps.some((g) => z > g[0] && z < g[1])) continue;
      const idx = (visibleIdx + tier * tierOffset) % ids.length;
      const id = ids[idx];
      arr.push({
        key: productSlotKey(corridorId, side, tier, z),
        id,
        side,
        x,
        y: ty,
        z,
        tier,
      });
      visibleIdx++;
    }
  });
  return arr;
}

export function buildCorridor(id, opts) {
  const length = opts.length;
  const hasCheckout = Boolean(opts.hasCheckout);
  const shelfEndZ = Math.max(SHELF_START_Z + 10, length - (hasCheckout ? 180 : 60));
  const junctions = opts.junctions || [];
  const gaps = {
    L: junctions.filter((j) => j.dir === 'L').map((j) => [j.z - WALL_GAP_HALF, j.z + WALL_GAP_HALF]),
    R: junctions.filter((j) => j.dir === 'R').map((j) => [j.z - WALL_GAP_HALF, j.z + WALL_GAP_HALF]),
  };
  const products = placeWallProducts(id, opts.leftIds || [], 'L', SHELF_START_Z, shelfEndZ, gaps.L)
    .concat(placeWallProducts(id, opts.rightIds || [], 'R', SHELF_START_Z, shelfEndZ, gaps.R));

  return {
    id,
    length,
    hasCheckout,
    checkoutZ: hasCheckout ? length - 60 : null,
    farZ: length + 220,
    leftCats: opts.leftCats || [],
    rightCats: opts.rightCats || [],
    isMixed: Boolean(opts.isMixed),
    junctions,
    gaps,
    products,
  };
}

export function computeMapLayout(graph) {
  const layout = {};
  function rotate(v, deg) {
    const rad = (deg * Math.PI) / 180;
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    return { x: v.x * c - v.y * s, y: v.x * s + v.y * c };
  }
  function visit(id, origin, dir) {
    if (layout[id]) return;
    layout[id] = { origin, dir };
    const cor = graph.corridors[id];
    if (!cor) return;
    cor.junctions.forEach((j) => {
      if (layout[j.to]) return;
      const bo = { x: origin.x + dir.x * j.z, y: origin.y + dir.y * j.z };
      const bd = rotate(dir, j.dir === 'L' ? -90 : 90);
      visit(j.to, bo, bd);
    });
  }
  visit(graph.start, { x: 0, y: 0 }, { x: 0, y: 1 });
  return layout;
}

export function buildSingleCorridorLevel() {
  const A = buildCorridor('A', {
    length: 1200,
    hasCheckout: true,
    leftIds: idsForCats(LEFT_WALL_CATS),
    rightIds: idsForCats(RIGHT_WALL_CATS),
    leftCats: LEFT_WALL_CATS,
    rightCats: RIGHT_WALL_CATS,
    junctions: [],
  });
  const graph = { start: 'A', corridors: { A } };
  graph.mapLayout = computeMapLayout(graph);
  return graph;
}

function chunkCategories(cats, maxBranches) {
  if (cats.length <= maxBranches) return cats.map((c) => [c]);
  const groups = cats.slice(0, maxBranches - 1).map((c) => [c]);
  groups.push(cats.slice(maxBranches - 1));
  return groups;
}

export function buildBranchingLevel(targetItems, maxBranches) {
  const cats = [];
  PRODUCTS.forEach((p) => {
    if (targetItems.includes(p.id) && !cats.includes(p.category)) {
      cats.push(p.category);
    }
  });
  const groups = chunkCategories(cats, Math.max(1, maxBranches));
  const corridors = {};
  const spineJunctions = [];
  let z = SPINE_START_Z;

  groups.forEach((group, i) => {
    const branchId = `B${i}`;
    const dir = i % 2 === 0 ? 'L' : 'R';
    const isLast = i === groups.length - 1;

    spineJunctions.push({
      z,
      dir,
      to: branchId,
      destCats: group.slice(),
      destHasCheckout: isLast,
    });

    let leftIds;
    let rightIds;
    if (group.length >= 2) {
      const half = Math.ceil(group.length / 2);
      leftIds = idsForCats(group.slice(0, half));
      rightIds = idsForCats(group.slice(half));
    } else {
      const all = idsForCats(group);
      leftIds = all.filter((_, idx) => idx % 2 === 0);
      rightIds = all.filter((_, idx) => idx % 2 === 1);
      if (!rightIds.length) rightIds = leftIds;
      if (!leftIds.length) leftIds = rightIds;
    }

    const branchJunctions = [
      { z: 260, dir: dir === 'L' ? 'R' : 'L', to: 'S', landingZ: z, destCats: [], destIsSpine: true },
    ];

    corridors[branchId] = buildCorridor(branchId, {
      length: isLast ? 900 : 760,
      hasCheckout: isLast,
      leftIds,
      rightIds,
      leftCats: group.slice(),
      rightCats: group.slice(),
      junctions: branchJunctions,
    });

    z += SPINE_JUNCTION_GAP;
  });

  const lastJ = SPINE_START_Z + (groups.length - 1) * SPINE_JUNCTION_GAP;
  const fillerIds = PRODUCTS.filter((p) => !targetItems.includes(p.id)).map((p) => p.id);
  corridors.S = buildCorridor('S', {
    length: lastJ + 300,
    hasCheckout: false,
    leftIds: fillerIds.filter((_, idx) => idx % 2 === 0),
    rightIds: fillerIds.filter((_, idx) => idx % 2 === 1),
    isMixed: true,
    junctions: spineJunctions,
  });

  const graph = { start: 'S', corridors };
  graph.mapLayout = computeMapLayout(graph);
  return graph;
}

export function buildLevelGraph(lvlIdx) {
  const lvl = LEVELS[lvlIdx];
  if (!lvl || !lvl.maxBranches) return buildSingleCorridorLevel();
  return buildBranchingLevel(lvl.targetItems, lvl.maxBranches);
}

export function wallSegments(nearZ, farZ, gaps) {
  const clipped = (gaps || [])
    .map((g) => [Math.max(nearZ, g[0]), Math.min(farZ, g[1])])
    .filter((g) => g[1] > g[0])
    .sort((a, b) => a[0] - b[0]);
  const segs = [];
  let cursor = nearZ;
  clipped.forEach((g) => {
    if (g[0] > cursor) segs.push([cursor, g[0]]);
    cursor = Math.max(cursor, g[1]);
  });
  if (cursor < farZ) segs.push([cursor, farZ]);
  return { segs, gaps: clipped };
}

export function nudgePastGaps(z, gaps) {
  let out = z;
  let moved = true;
  let guard = 0;
  while (moved && guard < 10) {
    moved = false;
    for (const g of (gaps || [])) {
      if (out > g[0] && out < g[1]) {
        out = g[1] + 40;
        moved = true;
      }
    }
    guard++;
  }
  return out;
}
