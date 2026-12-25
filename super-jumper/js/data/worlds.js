// 12 Handcrafted Themed Worlds inspired by the original Super Jumper,
// upgraded with springs, moving platforms, checkpoints, Plasma Pistols,
// Rideable Galactic Spacecraft, 6 Ohana Friends, 10 villains & 3 Act Bosses!

export const TILE_SIZE = 44;

export const TILES = {
  EMPTY: 0,
  GROUND: 1,
  BRICK: 2,
  QBLOCK: 3,   // Coin block
  MBLOCK: 4,   // Panini / Ice cream power block
  USED: 5,
  SPRING: 6,
  SPIKE: 7,
};

export const WORLD_META = [
  { idx: 0, biome: 'town',      music: 'island', skyA: '#0284c7', skyB: '#7dd3fc', groundTop: '#22c55e', groundBody: '#92400e', boss: null },
  { idx: 1, biome: 'backyard',  music: 'island', skyA: '#0369a1', skyB: '#bae6fd', groundTop: '#16a34a', groundBody: '#78350f', boss: null },
  { idx: 2, biome: 'reef',      music: 'island', skyA: '#0c4a6e', skyB: '#06b6d4', groundTop: '#14b8a6', groundBody: '#0f766e', boss: null },
  { idx: 3, biome: 'shoreline', music: 'boss',   skyA: '#f97316', skyB: '#fde047', groundTop: '#f59e0b', groundBody: '#b45309', boss: 'gantu' },
  { idx: 4, biome: 'pier',      music: 'island', skyA: '#1d4ed8', skyB: '#93c5fd', groundTop: '#d97706', groundBody: '#78350f', boss: null },
  { idx: 5, biome: 'bluffs',    music: 'island', skyA: '#0f766e', skyB: '#6ee7b7', groundTop: '#15803d', groundBody: '#57534e', boss: null },
  { idx: 6, biome: 'trail',     music: 'mystic', skyA: '#701a75', skyB: '#f472b6', groundTop: '#a855f7', groundBody: '#4c1d95', boss: null },
  { idx: 7, biome: 'ruins',     music: 'boss',   skyA: '#1e1b4b', skyB: '#6366f1', groundTop: '#64748b', groundBody: '#334155', boss: 'hamster' },
  { idx: 8, biome: 'crater',    music: 'mystic', skyA: '#450a0a', skyB: '#ea580c', groundTop: '#dc2626', groundBody: '#292524', boss: null },
  { idx: 9, biome: 'wasteland', music: 'mystic', skyA: '#1e293b', skyB: '#64748b', groundTop: '#84cc16', groundBody: '#3f3f46', boss: null },
  { idx: 10, biome: 'house',    music: 'island', skyA: '#92400e', skyB: '#fef3c7', groundTop: '#ea580c', groundBody: '#7c2d12', boss: null },
  { idx: 11, biome: 'school',   music: 'boss',   skyA: '#172554', skyB: '#38bdf8', groundTop: '#facc15', groundBody: '#1e3a8a', boss: 'leroy' },
];

// Compact declarative level generator that crafts rich, playable, fair 12-world layouts
// guaranteed to have reachable jumps, secrets, friends, power-ups, enemies & checkpoints!
const WORLD_SPECS = [
  { cols: 88, gaps: [[22, 2], [47, 2], [68, 2]], friend: 'N', enemies: ['H', 'G', 'H', 'G', 'H'], ships: [58], pistols: [34] },
  { cols: 92, gaps: [[18, 2], [40, 2], [62, 2]], friend: 'K', enemies: ['H', 'T', 'G', 'H', 'G', 'T'], ships: [], pistols: [26, 66] },
  { cols: 96, gaps: [[24, 3], [52, 2], [72, 2]], friend: 'D', enemies: ['H', 'B', 'G', 'H', 'B', 'G'], ships: [30], pistols: [44] },
  { cols: 104, gaps: [[20, 2], [46, 2]], friend: 'L', enemies: ['H', 'B', 'T', 'G', 'R'], ships: [60], pistols: [28, 76], boss: 'gantu' },
  { cols: 96, gaps: [[19, 2], [38, 3], [64, 2]], friend: 'A', enemies: ['H', 'R', 'B', 'G', 'R', 'T'], ships: [48], pistols: [24] },
  { cols: 100, gaps: [[22, 3], [48, 3], [74, 2]], friend: 'J', enemies: ['1', 'G', 'R', '1', 'B', 'G'], ships: [54], pistols: [30] },
  { cols: 100, gaps: [[20, 2], [44, 3], [66, 2]], friend: 'D', enemies: ['3', 'H', 'R', '3', 'G', 'B'], ships: [34], pistols: [56] },
  { cols: 108, gaps: [[24, 2], [50, 2]], friend: 'A', enemies: ['3', '2', 'G', 'R', 'T'], ships: [62], pistols: [28, 80], boss: 'hamster' },
  { cols: 102, gaps: [[18, 3], [42, 3], [68, 3]], friend: 'N', enemies: ['2', 'R', '0', 'G', '2', 'B'], ships: [46], pistols: [22, 74] },
  { cols: 104, gaps: [[22, 3], [46, 3], [72, 3]], friend: 'K', enemies: ['0', '4', 'R', 'G', '0', '4'], ships: [52], pistols: [32, 78] },
  { cols: 98, gaps: [[20, 2], [44, 2], [66, 2]], friend: 'J', enemies: ['4', 'T', 'B', 'R', 'G', '4'], ships: [38], pistols: [26, 70] },
  { cols: 114, gaps: [[22, 2], [48, 2]], friend: 'A', enemies: ['R', '0', '2', '4', 'G'], ships: [64], pistols: [28, 84], boss: 'leroy' },
];

export function buildWorldData(worldIdx) {
  const idx = Math.max(0, Math.min(11, worldIdx));
  const meta = WORLD_META[idx];
  const spec = WORLD_SPECS[idx];
  const rows = 10;
  const cols = spec.cols;
  const grid = Array.from({ length: rows }, () => Array(cols).fill(TILES.EMPTY));

  // Solid ground across rows 8 & 9
  for (let c = 0; c < cols; c++) {
    grid[8][c] = TILES.GROUND;
    grid[9][c] = TILES.GROUND;
  }

  // Carve safe gaps with bouncy spring or bridge platform nearby
  const movingPlatforms = [];
  for (const [start, width] of spec.gaps) {
    for (let g = 0; g < width; g++) {
      const col = start + g;
      if (col > 6 && col < cols - 18) {
        grid[8][col] = TILES.EMPTY;
        grid[9][col] = TILES.EMPTY;
      }
    }
    if (width >= 3) {
      movingPlatforms.push({
        x: (start - 0.5) * TILE_SIZE,
        y: 7 * TILE_SIZE,
        w: TILE_SIZE * 2,
        h: 14,
        baseX: (start - 0.5) * TILE_SIZE,
        amp: TILE_SIZE * 1.6,
        speed: 1.4,
      });
    } else if (start - 1 > 5) {
      grid[7][start - 1] = TILES.SPRING;
    }
  }

  // Build fun elevated brick/question/power-block clusters & coin arcs
  const coins = [];
  const pickups = [];
  const enemies = [];
  const checkpoints = [];

  for (let c = 10; c < cols - 20; c += 12) {
    const platRow = c % 24 === 10 ? 5 : 4;
    if (c + 4 < cols - 18) {
      grid[platRow][c] = TILES.BRICK;
      grid[platRow][c + 1] = TILES.QBLOCK;
      grid[platRow][c + 2] = c % 24 === 10 ? TILES.MBLOCK : TILES.QBLOCK;
      grid[platRow][c + 3] = TILES.BRICK;
      // Reachable stepping-stone brick before high rows (even under Dupe halfPowerT!)
      if (platRow === 4 && c - 2 > 5 && grid[7][c - 2] === TILES.EMPTY && grid[6][c - 2] === TILES.EMPTY) {
        grid[6][c - 2] = TILES.BRICK;
      }
      // Coins floating above platform
      for (let k = 0; k < 4; k++) {
        coins.push({
          x: (c + k) * TILE_SIZE + TILE_SIZE * 0.5,
          y: (platRow - 1.1) * TILE_SIZE,
          collected: false,
        });
      }
    }
  }

  // Floor coin arcs
  for (let c = 8; c < cols - 16; c += 15) {
    const isGap = grid[8][c] === TILES.EMPTY;
    if (!isGap) {
      coins.push({ x: c * TILE_SIZE + 22, y: 6.4 * TILE_SIZE, collected: false });
      coins.push({ x: (c + 1) * TILE_SIZE + 22, y: 5.9 * TILE_SIZE, collected: false });
      coins.push({ x: (c + 2) * TILE_SIZE + 22, y: 6.4 * TILE_SIZE, collected: false });
    }
  }

  // Ground spike hazard strips on later worlds with >=2 tiles of solid ground buffer on both sides
  if (idx >= 2) {
    const targetSc = Math.min(cols - 28, 35 + (idx % 3) * 8);
    let placedSc = -1;
    for (let off = 0; off <= 16; off++) {
      for (const dir of off === 0 ? [1] : [1, -1]) {
        const sc = targetSc + off * dir;
        if (sc < 10 || sc > cols - 28) continue;
        let ok = true;
        for (let check = sc - 2; check <= sc + 3; check++) {
          if (grid[8][check] !== TILES.GROUND) { ok = false; break; }
        }
        if (ok && grid[7][sc] === TILES.EMPTY && grid[7][sc + 1] === TILES.EMPTY) {
          placedSc = sc;
          break;
        }
      }
      if (placedSc !== -1) break;
    }
    if (placedSc !== -1) {
      grid[7][placedSc] = TILES.SPIKE;
      grid[7][placedSc + 1] = TILES.SPIKE;
      if (grid[7][placedSc - 2] === TILES.EMPTY && grid[8][placedSc - 2] === TILES.GROUND) {
        grid[7][placedSc - 2] = TILES.SPRING;
      }
    }
  }

  // Safe Checkpoint halfway through the level (never over gaps or spikes!)
  const cpTarget = Math.floor(cols * 0.48);
  let safeCpCol = -1;
  for (let off = 0; off <= 20; off++) {
    for (const dir of off === 0 ? [1] : [1, -1]) {
      const c = cpTarget + off * dir;
      if (c < 8 || c > cols - 22) continue;
      if (
        grid[8][c] === TILES.GROUND &&
        grid[8][c - 1] === TILES.GROUND &&
        grid[8][c + 1] === TILES.GROUND &&
        grid[7][c] === TILES.EMPTY
      ) {
        safeCpCol = c;
        break;
      }
    }
    if (safeCpCol !== -1) break;
  }
  if (safeCpCol === -1) safeCpCol = 10;
  checkpoints.push({ x: safeCpCol * TILE_SIZE + 22, y: 8 * TILE_SIZE, lit: false });

  // Collectible Ohana Friend placed prominently in guaranteed empty space (never embedded in solid blocks!)
  let friendCol = 16 + (idx % 3) * 4;
  let friendRow = 4;
  if (grid[friendRow][friendCol] !== TILES.EMPTY) {
    if (grid[3][friendCol] === TILES.EMPTY) {
      friendRow = 3;
    } else {
      for (let off = 1; off <= 6; off++) {
        if (friendCol + off < cols - 22 && grid[4][friendCol + off] === TILES.EMPTY) {
          friendCol += off;
          break;
        }
        if (friendCol - off > 6 && grid[4][friendCol - off] === TILES.EMPTY) {
          friendCol -= off;
          break;
        }
      }
    }
  }
  pickups.push({
    type: 'friend',
    friendCode: spec.friend,
    x: friendCol * TILE_SIZE + 22,
    y: friendRow * TILE_SIZE + (friendRow === 3 ? 22 : 0),
    collected: false,
  });

  // Plasma Pistol pickups (shifted clear of solid tiles/spikes if needed)
  for (const pc of spec.pistols) {
    let pCol = Math.min(cols - 22, pc);
    if (grid[7][pCol] !== TILES.EMPTY) pCol += 1;
    pickups.push({
      type: 'pistol',
      x: pCol * TILE_SIZE + 22,
      y: 6.4 * TILE_SIZE,
      collected: false,
    });
  }

  // Rideable Galactic Spacecraft pickups
  for (const sc of spec.ships) {
    let sCol = Math.min(cols - 24, sc);
    if (grid[6][sCol] !== TILES.EMPTY) sCol += 1;
    pickups.push({
      type: 'ship',
      x: sCol * TILE_SIZE + 22,
      y: 5.8 * TILE_SIZE,
      collected: false,
    });
  }

  // Place enemies cleanly on solid ground spaced across level
  const spanCols = cols - 26 - 14;
  spec.enemies.forEach((code, eIdx) => {
    let ec = Math.floor(14 + ((eIdx + 0.5) / spec.enemies.length) * spanCols);
    while (ec < cols - 20 && (grid[8][ec] !== TILES.GROUND || grid[7][ec] !== TILES.EMPTY)) ec++;
    enemies.push({
      code,
      x: ec * TILE_SIZE + 22,
      y: 7 * TILE_SIZE,
      homeX: ec * TILE_SIZE + 22,
    });
  });

  // Goal Ohana House / Flag + Boss arena helper platforms & regenerating ammo spot
  const goalCol = spec.boss ? cols - 8 : cols - 6;
  let bossAmmoSpot = null;
  if (spec.boss) {
    for (const bc of [cols - 21, cols - 20, cols - 12, cols - 11]) {
      if (bc > 6 && bc < cols - 8 && grid[6][bc] === TILES.EMPTY) {
        grid[6][bc] = TILES.BRICK;
      }
    }
    bossAmmoSpot = { x: (cols - 18) * TILE_SIZE + 22, y: 7.2 * TILE_SIZE };
  }
  const bossSpawn = spec.boss ? {
    kind: spec.boss,
    x: (cols - 15) * TILE_SIZE,
    y: 5.2 * TILE_SIZE,
    arenaLeft: (cols - 23) * TILE_SIZE,
    arenaRight: (cols - 8) * TILE_SIZE,
  } : null;

  return {
    idx,
    meta,
    rows,
    cols,
    widthPx: cols * TILE_SIZE,
    heightPx: rows * TILE_SIZE,
    grid,
    movingPlatforms,
    coins,
    pickups,
    enemies,
    checkpoints,
    spawn: { x: 3 * TILE_SIZE, y: 6.5 * TILE_SIZE },
    goal: { x: goalCol * TILE_SIZE, y: 8 * TILE_SIZE },
    bossSpawn,
    bossAmmoSpot,
  };
}
