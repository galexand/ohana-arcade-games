// Terrain definitions, scenario templates, and deterministic map generator
// with guaranteed BFS reachability from Player 0's starting castle to every
// other castle and every map object.

import { createRng } from '../engine/rng.js';
import { RESOURCE_KEYS } from './resources.js';
import { COLLECTIBLE_ARTIFACT_IDS } from './artifacts.js';
import { getFaction } from './factions.js';
import { SPELLS } from './spells.js';

export const TERRAINS = {
  grass:      { id: 'grass',      cost: 100, passable: true,  rough: false, color: '#4d8b3e', altColor: '#569846', mini: '#5b9c49' },
  dirtRoad:   { id: 'dirtRoad',   cost: 75,  passable: true,  rough: false, color: '#b08956', altColor: '#a27b4b', mini: '#c49d68' },
  cobbleRoad: { id: 'cobbleRoad', cost: 50,  passable: true,  rough: false, color: '#9ca3af', altColor: '#8d95a2', mini: '#cbd5e1' },
  sand:       { id: 'sand',       cost: 125, passable: true,  rough: true,  color: '#d8be7a', altColor: '#cfb26c', mini: '#e3cc8c' },
  jungle:     { id: 'jungle',     cost: 150, passable: true,  rough: true,  color: '#2c6438', altColor: '#255630', mini: '#2f6e3c' },
  volcanic:   { id: 'volcanic',   cost: 150, passable: true,  rough: true,  color: '#57403b', altColor: '#4c3631', mini: '#6b4c45' },
  mud:        { id: 'mud',        cost: 175, passable: true,  rough: true,  color: '#62573d', altColor: '#574c34', mini: '#706346' },
  water:      { id: 'water',      cost: 9999,passable: false, rough: false, color: '#1b6ea3', altColor: '#227fb8', mini: '#2386c4' },
  mountain:   { id: 'mountain',   cost: 9999,passable: false, rough: false, color: '#5c5852', altColor: '#6d6860', mini: '#7c766d' },
};

export const SCENARIOS = [
  { id: 'aloha_cove',       width: 28, height: 28, maxPlayers: 2, defaultPlayers: 2, hasObelisks: false, biome: 'tropical' },
  { id: 'twin_volcanoes',   width: 36, height: 36, maxPlayers: 3, defaultPlayers: 3, hasObelisks: true,  biome: 'volcanic' },
  { id: 'archipelago',      width: 40, height: 40, maxPlayers: 4, defaultPlayers: 4, hasObelisks: true,  biome: 'islands' },
  { id: 'battle_for_earth', width: 48, height: 48, maxPlayers: 4, defaultPlayers: 4, hasObelisks: true,  biome: 'earth' },
];

export function getScenarioDef(id) {
  return SCENARIOS.find(s => s.id === id) || SCENARIOS[0];
}

const CASTLE_ANCHORS = {
  2: [[0.18, 0.78], [0.82, 0.22]],
  3: [[0.18, 0.78], [0.82, 0.78], [0.50, 0.18]],
  4: [[0.18, 0.78], [0.82, 0.22], [0.18, 0.22], [0.82, 0.78]],
};

const DIRS_4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const DIRS_8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

function inBounds(x, y, w, h) {
  return x >= 0 && y >= 0 && x < w && y < h;
}

function tileDist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function paintCircle(tiles, w, h, cx, cy, radius, terrainId, predicate = null) {
  const r2 = radius * radius;
  const x0 = Math.max(0, Math.floor(cx - radius));
  const x1 = Math.min(w - 1, Math.ceil(cx + radius));
  const y0 = Math.max(0, Math.floor(cy - radius));
  const y1 = Math.min(h - 1, Math.ceil(cy + radius));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r2) {
        if (!predicate || predicate(tiles[y][x], x, y)) {
          tiles[y][x] = terrainId;
        }
      }
    }
  }
}

function carveRoad(tiles, w, h, x0, y0, x1, y1, roadTerrain, rng) {
  let x = x0;
  let y = y0;
  let guard = w * h * 2;
  while ((x !== x1 || y !== y1) && guard-- > 0) {
    if (inBounds(x, y, w, h)) {
      tiles[y][x] = roadTerrain;
    }
    const dx = x1 - x;
    const dy = y1 - y;
    const preferX = Math.abs(dx) > Math.abs(dy)
      ? rng.next() < 0.72
      : rng.next() < 0.28;
    if (dx !== 0 && (preferX || dy === 0)) {
      x += Math.sign(dx);
    } else if (dy !== 0) {
      y += Math.sign(dy);
    }
  }
  if (inBounds(x1, y1, w, h)) tiles[y1][x1] = roadTerrain;
}

function buildOccupiedMap(objects) {
  const occ = new Set();
  for (const o of objects) occ.add(`${o.x},${o.y}`);
  return occ;
}

function findNearestFreeTile(tiles, w, h, occ, cx, cy, minDist, maxDist, rng, allowOnRoad = false) {
  const candidates = [];
  const x0 = Math.max(1, Math.floor(cx - maxDist));
  const x1 = Math.min(w - 2, Math.ceil(cx + maxDist));
  const y0 = Math.max(1, Math.floor(cy - maxDist));
  const y1 = Math.min(h - 2, Math.ceil(cy + maxDist));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const d = tileDist(x, y, cx, cy);
      if (d < minDist || d > maxDist) continue;
      const t = tiles[y][x];
      if (!TERRAINS[t].passable) continue;
      if (!allowOnRoad && (t === 'dirtRoad' || t === 'cobbleRoad')) continue;
      if (occ.has(`${x},${y}`)) continue;
      candidates.push({ x, y });
    }
  }
  if (candidates.length === 0) {
    if (allowOnRoad) return null;
    return findNearestFreeTile(tiles, w, h, occ, cx, cy, minDist, maxDist, rng, true);
  }
  return rng.pick(candidates);
}

// BFS connectivity from startX, startY using 8-directional passable movement.
function computeReachable(tiles, w, h, startX, startY) {
  const visited = Array.from({ length: h }, () => new Uint8Array(w));
  const queue = [[startX, startY]];
  visited[startY][startX] = 1;
  let head = 0;
  while (head < queue.length) {
    const [cx, cy] = queue[head++];
    for (const [dx, dy] of DIRS_8) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (!inBounds(nx, ny, w, h)) continue;
      if (visited[ny][nx]) continue;
      if (!TERRAINS[tiles[ny][nx]].passable) continue;
      visited[ny][nx] = 1;
      queue.push([nx, ny]);
    }
  }
  return visited;
}

function ensureAllReachable(tiles, w, h, anchorX, anchorY, targets, rng) {
  let visited = computeReachable(tiles, w, h, anchorX, anchorY);
  for (const tgt of targets) {
    if (!inBounds(tgt.x, tgt.y, w, h)) continue;
    if (!TERRAINS[tiles[tgt.y][tgt.x]].passable) {
      tiles[tgt.y][tgt.x] = 'grass';
    }
    if (visited[tgt.y][tgt.x]) continue;

    // Carve a guaranteed passable bridge to the nearest already-reachable tile
    let bestX = anchorX;
    let bestY = anchorY;
    let bestD = Infinity;
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        if (!visited[y][x]) continue;
        const d = tileDist(x, y, tgt.x, tgt.y);
        if (d < bestD) {
          bestD = d;
          bestX = x;
          bestY = y;
        }
      }
    }
    carveRoad(tiles, w, h, tgt.x, tgt.y, bestX, bestY, 'dirtRoad', rng);
    visited = computeReachable(tiles, w, h, anchorX, anchorY);
  }
}

export function generateScenarioMap(scenarioId, playerConfigs, seed = 1337) {
  const scen = getScenarioDef(scenarioId);
  const w = scen.width;
  const h = scen.height;
  const rng = createRng(seed);
  const playerCount = Math.max(2, Math.min(scen.maxPlayers, playerConfigs.length));

  // Start with ocean border and grass interior
  const tiles = Array.from({ length: h }, (_, y) =>
    Array.from({ length: w }, (_, x) => {
      const edgeDist = Math.min(x, y, w - 1 - x, h - 1 - y);
      if (edgeDist === 0) return 'water';
      if (edgeDist === 1 && rng.next() < 0.72) return 'water';
      return 'grass';
    })
  );

  // Soft coastal inlets / sand beaches
  const cx = Math.floor(w / 2);
  const cy = Math.floor(h / 2);
  for (let i = 0; i < Math.floor(w * 0.45); i++) {
    const px = rng.int(2, w - 3);
    const py = rng.int(2, h - 3);
    const roll = rng.next();
    if (roll < 0.32) {
      paintCircle(tiles, w, h, px, py, rng.int(2, 4), 'jungle', t => t === 'grass');
    } else if (roll < 0.56) {
      paintCircle(tiles, w, h, px, py, rng.int(2, 4), 'sand', t => t === 'grass');
    } else if (roll < 0.74) {
      paintCircle(tiles, w, h, px, py, rng.int(1, 3), 'mud', t => t === 'grass');
    } else if (roll < 0.90) {
      paintCircle(tiles, w, h, px, py, rng.int(2, 3), 'volcanic', t => t === 'grass');
    }
  }

  // Scenario flavor sculpting
  if (scen.biome === 'volcanic') {
    paintCircle(tiles, w, h, cx, cy, Math.floor(w * 0.16), 'volcanic', t => t !== 'water');
    paintCircle(tiles, w, h, cx - 3, cy - 2, 2, 'mountain', t => t !== 'water');
    paintCircle(tiles, w, h, cx + 3, cy + 2, 2, 'mountain', t => t !== 'water');
  } else if (scen.biome === 'islands') {
    paintCircle(tiles, w, h, cx, cy, 4, 'water', () => true);
    paintCircle(tiles, w, h, cx, cy, 2, 'sand', () => true);
  } else if (scen.biome === 'earth') {
    paintCircle(tiles, w, h, cx, cy, 5, 'cobbleRoad', t => t !== 'water');
    paintCircle(tiles, w, h, cx, cy, 3, 'grass', () => true);
  }

  // Scatter decorative mountain clusters away from corners/center
  const mtnClusters = Math.floor((w * h) / 150);
  for (let i = 0; i < mtnClusters; i++) {
    const mx = rng.int(3, w - 4);
    const my = rng.int(3, h - 4);
    if (tileDist(mx, my, cx, cy) < 4) continue;
    paintCircle(tiles, w, h, mx, my, rng.next() < 0.45 ? 1.5 : 1.0, 'mountain', t => t !== 'water');
  }

  // Determine castle positions & paint home territories
  const anchors = CASTLE_ANCHORS[playerCount] || CASTLE_ANCHORS[2];
  const castlePositions = [];
  for (let i = 0; i < playerCount; i++) {
    const ax = Math.max(4, Math.min(w - 5, Math.round(anchors[i][0] * (w - 1))));
    const ay = Math.max(4, Math.min(h - 5, Math.round(anchors[i][1] * (h - 1))));
    const fac = getFaction(playerConfigs[i].factionId);
    paintCircle(tiles, w, h, ax, ay, 4.5, fac.homeTerrain, () => true);
    paintCircle(tiles, w, h, ax, ay, 2.2, 'grass', () => true);
    tiles[ay][ax] = 'cobbleRoad';
    castlePositions.push({ x: ax, y: ay, playerId: i, factionId: fac.id });
  }

  // Carve main roads connecting every castle to the central hub
  tiles[cy][cx] = 'cobbleRoad';
  for (const cp of castlePositions) {
    carveRoad(tiles, w, h, cp.x, cp.y, cx, cy, 'dirtRoad', rng);
    // Keep castle entrance tile open
    if (inBounds(cp.x, cp.y + 1, w, h)) tiles[cp.y + 1][cp.x] = 'cobbleRoad';
  }
  // Ring road between castles on larger maps
  if (playerCount >= 2) {
    for (let i = 0; i < playerCount; i++) {
      const a = castlePositions[i];
      const b = castlePositions[(i + 1) % playerCount];
      if (rng.next() < 0.65 || playerCount === 2) {
        carveRoad(tiles, w, h, a.x, a.y, b.x, b.y, 'dirtRoad', rng);
      }
    }
  }

  // Build map objects
  const objects = [];
  let nextObjId = 1;
  const occ = new Set();
  const addObj = (obj) => {
    const key = `${obj.x},${obj.y}`;
    if (occ.has(key)) return null;
    occ.add(key);
    const full = { id: `obj_${nextObjId++}`, ...obj };
    objects.push(full);
    return full;
  };

  // Reserve castle tiles & entrance tiles (heroes spawn at castle entrance y+1)
  const castles = [];
  for (const cp of castlePositions) {
    const obj = addObj({
      type: 'castle',
      x: cp.x,
      y: cp.y,
      owner: cp.playerId,
      factionId: cp.factionId,
      nameKey: `castleName_${cp.factionId}`,
    });
    occ.add(`${cp.x},${cp.y + 1}`); // Reserve hero spawn tile
    castles.push({
      id: obj.id,
      x: cp.x,
      y: cp.y,
      entranceX: cp.x,
      entranceY: cp.y + 1,
      owner: cp.playerId,
      factionId: cp.factionId,
      nameKey: `castleName_${cp.factionId}`,
      buildings: ['townHall', 'fort', 'dwelling1'],
      builtToday: false,
      pools: { 1: 12, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 },
      garrison: [],
      spells: [],
      tavernHeroes: [],
    });
  }

  // Guarantee Wood + Ore mine + 1 Chest + 1 Resource pile near each home castle
  for (const cp of castlePositions) {
    for (const res of ['wood', 'ore']) {
      const pos = findNearestFreeTile(tiles, w, h, occ, cp.x, cp.y, 2.2, 5.5, rng);
      if (pos) addObj({ type: 'mine', resource: res, x: pos.x, y: pos.y, owner: null });
    }
    const chestPos = findNearestFreeTile(tiles, w, h, occ, cp.x, cp.y, 2.0, 4.8, rng);
    if (chestPos) {
      addObj({
        type: 'chest',
        x: chestPos.x,
        y: chestPos.y,
        gold: rng.pick([1000, 1500, 2000]),
        xp: rng.pick([500, 1000, 1500]),
      });
    }
    const pilePos = findNearestFreeTile(tiles, w, h, occ, cp.x, cp.y, 1.8, 4.2, rng);
    if (pilePos) {
      addObj({ type: 'resource', resource: 'gold', amount: rng.int(4, 8) * 100, x: pilePos.x, y: pilePos.y });
    }
  }

  // Extra rare mines (gold, crystal, sulfur, plasma)
  const scale = (w * h) / (28 * 28);
  const rareMines = ['gold', 'crystal', 'sulfur', 'plasma', 'wood', 'ore'];
  const mineCount = Math.round(6 * scale);
  for (let i = 0; i < mineCount; i++) {
    const pos = findNearestFreeTile(tiles, w, h, occ, rng.int(3, w - 4), rng.int(3, h - 4), 0, 4, rng);
    if (pos) {
      addObj({ type: 'mine', resource: rareMines[i % rareMines.length], x: pos.x, y: pos.y, owner: null });
    }
  }

  // Resource piles
  const pileCount = Math.round(14 * scale);
  for (let i = 0; i < pileCount; i++) {
    const pos = findNearestFreeTile(tiles, w, h, occ, rng.int(2, w - 3), rng.int(2, h - 3), 0, 3, rng);
    if (!pos) continue;
    const res = rng.pick(RESOURCE_KEYS);
    const amount = res === 'gold' ? rng.int(3, 9) * 100 : rng.int(3, 7);
    addObj({ type: 'resource', resource: res, amount, x: pos.x, y: pos.y });
  }

  // Treasure chests
  const chestCount = Math.round(8 * scale);
  for (let i = 0; i < chestCount; i++) {
    const pos = findNearestFreeTile(tiles, w, h, occ, rng.int(2, w - 3), rng.int(2, h - 3), 0, 3, rng);
    if (!pos) continue;
    const tier = rng.pick([1, 2, 3]);
    addObj({ type: 'chest', x: pos.x, y: pos.y, gold: tier * 500 + 500, xp: tier * 500 });
  }

  // Artifacts
  const artPool = rng.shuffle([...COLLECTIBLE_ARTIFACT_IDS]);
  const artCount = Math.min(artPool.length, Math.round(5 * scale));
  for (let i = 0; i < artCount; i++) {
    const pos = findNearestFreeTile(tiles, w, h, occ, rng.int(3, w - 4), rng.int(3, h - 4), 0, 3, rng);
    if (pos) addObj({ type: 'artifact', artifactId: artPool[i], x: pos.x, y: pos.y });
  }

  // Watchtowers, Windmills, Shrines, Fountains, Stables, Spell Shrines, External Dwellings
  const featureSpots = [
    ...Array.from({ length: Math.round(3 * scale) }, () => ({ type: 'watchtower', owner: null })),
    ...Array.from({ length: Math.round(3 * scale) }, () => ({ type: 'windmill', visitedWeek: 0 })),
    ...Array.from({ length: Math.round(3 * scale) }, () => ({
      type: 'shrine',
      stat: rng.pick(['attack', 'defense', 'spellPower', 'knowledge']),
      visitedHeroIds: [],
    })),
    ...Array.from({ length: Math.round(2 * scale) }, () => ({ type: 'fountain' })),
    ...Array.from({ length: Math.round(2 * scale) }, () => ({ type: 'stables' })),
    ...Array.from({ length: Math.round(3 * scale) }, () => ({
      type: 'spellShrine',
      spellId: rng.pick(SPELLS.filter(s => s.level <= 2).map(s => s.id)),
    })),
    ...Array.from({ length: Math.round(3 * scale) }, () => {
      const fac = rng.pick(['ohana', 'experiments', 'federation', 'hamsterviel']);
      const unit = getFaction(fac).creatures[rng.int(0, 2)];
      return { type: 'dwelling', factionId: fac, unitId: unit.id, available: unit.growth, weeklyGrowth: unit.growth, owner: null };
    }),
  ];

  for (const feat of featureSpots) {
    const pos = findNearestFreeTile(tiles, w, h, occ, rng.int(3, w - 4), rng.int(3, h - 4), 0, 4, rng);
    if (pos) addObj({ ...feat, x: pos.x, y: pos.y });
  }

  // Obelisks (on larger scenarios)
  if (scen.hasObelisks) {
    const obCount = Math.min(5, Math.round(3 * scale));
    for (let i = 0; i < obCount; i++) {
      const pos = findNearestFreeTile(tiles, w, h, occ, rng.int(4, w - 5), rng.int(4, h - 5), 0, 4, rng);
      if (pos) addObj({ type: 'obelisk', x: pos.x, y: pos.y, visitedPlayers: [] });
    }
  }

  // Paired Teleporter Portals
  const pA = findNearestFreeTile(tiles, w, h, occ, Math.floor(w * 0.28), Math.floor(h * 0.45), 0, 4, rng);
  const pB = findNearestFreeTile(tiles, w, h, occ, Math.floor(w * 0.72), Math.floor(h * 0.55), 0, 4, rng);
  if (pA && pB) {
    const idA = `obj_${nextObjId++}`;
    const idB = `obj_${nextObjId++}`;
    occ.add(`${pA.x},${pA.y}`);
    occ.add(`${pB.x},${pB.y}`);
    objects.push({ id: idA, type: 'portal', x: pA.x, y: pA.y, targetId: idB, color: '#38bdf8' });
    objects.push({ id: idB, type: 'portal', x: pB.x, y: pB.y, targetId: idA, color: '#38bdf8' });
  }

  // Roaming neutral monster stacks (kept away from castle immediate ring)
  const monCount = Math.round(8 * scale);
  for (let i = 0; i < monCount; i++) {
    const pos = findNearestFreeTile(tiles, w, h, occ, rng.int(3, w - 4), rng.int(3, h - 4), 0, 4, rng);
    if (!pos) continue;
    const tooClose = castlePositions.some(cp => tileDist(cp.x, cp.y, pos.x, pos.y) < 5.5);
    if (tooClose) continue;
    const facId = rng.pick(['ohana', 'experiments', 'federation', 'hamsterviel']);
    const unit = getFaction(facId).creatures[rng.int(0, 3)];
    const qty = Math.max(2, Math.round((unit.growth * 0.8) * (0.6 + rng.next() * 0.9)));
    addObj({ type: 'monster', x: pos.x, y: pos.y, unitId: unit.id, factionId: facId, qty });
  }

  // Guarantee 100% BFS reachability from Player 0's castle entrance to every castle & object
  const spawnX = castles[0].entranceX;
  const spawnY = castles[0].entranceY;
  const allTargets = objects.map(o => ({ x: o.x, y: o.y }));
  ensureAllReachable(tiles, w, h, spawnX, spawnY, allTargets, rng);

  // Also ensure every castle entrance tile is passable
  for (const c of castles) {
    if (inBounds(c.entranceX, c.entranceY, w, h)) {
      tiles[c.entranceY][c.entranceX] = 'cobbleRoad';
    }
  }

  // Clean occupied map check (defensive)
  buildOccupiedMap(objects);

  // Buried Ultimate Artifact coordinate (for Obelisk quest)
  const buriedTile = findNearestFreeTile(tiles, w, h, occ, cx, cy, 0, 6, rng, true) || { x: cx, y: cy };

  return {
    width: w,
    height: h,
    tiles,
    objects,
    castles,
    buriedArtifactTile: buriedTile,
    totalObelisks: objects.filter(o => o.type === 'obelisk').length,
    seed,
  };
}

export function getNeighbors4(x, y, w, h) {
  const out = [];
  for (const [dx, dy] of DIRS_4) {
    const nx = x + dx;
    const ny = y + dy;
    if (inBounds(nx, ny, w, h)) out.push([nx, ny]);
  }
  return out;
}
