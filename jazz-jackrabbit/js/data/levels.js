// Tile definitions, 6 handcrafted multi-route worlds + bosses, and 2P Gem Rush Arena.

export const TILE_SIZE = 44;

export const TILES = {
  EMPTY: 0,
  SOLID: 1,
  ONEWAY: 2,
  CRATE: 3,
  SPRING_UP: 4,
  SPRING_DIAG: 5,
  CONVEYOR_R: 6,
  CONVEYOR_L: 7,
  ICE: 8,
  SPEED_PAD: 9,
  HAZARD: 10,
  SECRET: 11,
  CHECKPOINT: 12,
  EXIT: 13,
  SLOPE_UP: 14,   // `/` rising left -> right
  SLOPE_DOWN: 15, // `\` falling left -> right
};

export const WORLDS = [
  {
    index: 0, id: 'carrotus', bossType: 'roboTurtle', bossHp: 22,
    groundColor: '#1f8a4c', topColor: '#4ade80', accent: '#f59e0b',
    skyTop: '#0b2e1e', skyMid: '#155e3d', skyBot: '#34d399',
    enemyPool: ['turtle', 'helmetTurtle', 'bee'], starScores: [1500, 3000, 4800],
  },
  {
    index: 1, id: 'diamondus', bossType: 'crystalSpider', bossHp: 28,
    groundColor: '#4c1d95', topColor: '#a855f7', accent: '#38bdf8',
    skyTop: '#0f0722', skyMid: '#2e1065', skyBot: '#6d28d9',
    enemyPool: ['bat', 'lizard', 'helmetTurtle'], starScores: [2000, 3800, 5600],
  },
  {
    index: 2, id: 'tubeopolis', bossType: 'cyberSentinel', bossHp: 34,
    groundColor: '#1e3a8a', topColor: '#38bdf8', accent: '#f43f5e',
    skyTop: '#040a18', skyMid: '#0c2448', skyBot: '#1d4ed8',
    enemyPool: ['drone', 'turret', 'lizard'], starScores: [2500, 4500, 6500],
  },
  {
    index: 3, id: 'jungleville', bossType: 'tikiGolem', bossHp: 40,
    groundColor: '#7c2d12', topColor: '#84cc16', accent: '#facc15',
    skyTop: '#162411', skyMid: '#2f451c', skyBot: '#713f12',
    enemyPool: ['helmetTurtle', 'lizard', 'bee'], starScores: [3000, 5200, 7400],
  },
  {
    index: 4, id: 'medivo', bossType: 'frostBoss', bossHp: 46,
    groundColor: '#334155', topColor: '#e0f2fe', accent: '#38bdf8',
    skyTop: '#081226', skyMid: '#1e3a5f', skyBot: '#7dd3fc',
    enemyPool: ['frostKnight', 'bat', 'drone'], starScores: [3400, 5800, 8200],
  },
  {
    index: 5, id: 'devan_fortress', bossType: 'devanMecha', bossHp: 60,
    groundColor: '#3f1515', topColor: '#ef4444', accent: '#facc15',
    skyTop: '#120404', skyMid: '#450a0a', skyBot: '#c2410c',
    enemyPool: ['frostKnight', 'turret', 'drone', 'helmetTurtle'], starScores: [4000, 7000, 9800],
  },
];

export function getWorldMeta(idx) {
  return WORLDS[Math.max(0, Math.min(WORLDS.length - 1, idx))];
}

function makeGrid(cols, rows) {
  return Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => {
      if (r === rows - 1 || c === 0 || c === cols - 1) return TILES.SOLID;
      return TILES.EMPTY;
    })
  );
}

function fillRect(grid, c0, r0, w, h, tile) {
  for (let r = r0; r < r0 + h; r++) {
    for (let c = c0; c < c0 + w; c++) {
      if (grid[r] && c >= 0 && c < grid[0].length) grid[r][c] = tile;
    }
  }
}

export function buildWorld(worldIdx) {
  const meta = getWorldMeta(worldIdx);
  const cols = 132 + worldIdx * 6;
  const rows = 18;
  const grid = makeGrid(cols, rows);
  const pickups = [];
  const enemySpawns = [];
  const movingPlatforms = [];
  const floorRow = rows - 1;

  const addGemLine = (c0, r, count, color = 'cyan') => {
    for (let i = 0; i < count; i++) {
      pickups.push({ kind: 'gem', color, x: (c0 + i) * TILE_SIZE + 12, y: r * TILE_SIZE + 10 });
    }
  };
  const addWeapon = (c, r, weaponId) => {
    pickups.push({ kind: 'weapon', weaponId, x: c * TILE_SIZE + 8, y: r * TILE_SIZE + 6 });
  };
  const addPickup = (c, r, kind, extra = {}) => {
    pickups.push({ kind, x: c * TILE_SIZE + 8, y: r * TILE_SIZE + 6, ...extra });
  };

  // Starting plaza: carrot + first weapon pickup
  addGemLine(4, floorRow - 2, 4, 'green');
  addWeapon(8, floorRow - 2, worldIdx === 0 ? 'bouncer' : (worldIdx === 1 ? 'freezer' : 'rf'));

  // World-themed multi-route sections up to the checkpoint & boss arena
  const bossAreaStart = cols - 26;
  const midCol = Math.floor(bossAreaStart * 0.52);
  let c = 12;
  let sec = 0;
  const weaponCycle = ['bouncer', 'freezer', 'rf', 'toaster', 'seeker'];

  while (c < bossAreaStart - 10) {
    // Checkpoint right near midpoint
    if (c >= midCol && c < midCol + 12) {
      grid[floorRow - 1][c + 2] = TILES.CHECKPOINT;
      addPickup(c + 4, floorRow - 2, 'carrot');
      addPickup(c + 6, floorRow - 2, 'shield', { shieldType: worldIdx % 3 === 0 ? 'plasma' : (worldIdx % 3 === 1 ? 'fire' : 'water') });
      c += 9;
      continue;
    }

    const kind = (sec + worldIdx) % 5;

    if (kind === 0) {
      // Slope Hill + Upper Fast Route
      grid[floorRow - 1][c] = TILES.SLOPE_UP;
      fillRect(grid, c + 1, floorRow - 1, 5, 1, TILES.SOLID);
      grid[floorRow - 1][c + 6] = TILES.SLOPE_DOWN;
      addGemLine(c + 1, floorRow - 3, 5, 'gold');

      // High route one-way deck
      fillRect(grid, c + 1, floorRow - 5, 6, 1, TILES.ONEWAY);
      addWeapon(c + 3, floorRow - 6, weaponCycle[(sec + worldIdx) % weaponCycle.length]);
      enemySpawns.push({ type: meta.enemyPool[0], c: c + 3, r: floorRow - 2 });
      enemySpawns.push({ type: meta.enemyPool[2] || 'bee', c: c + 4, r: floorRow - 7 });
      c += 10;
    } else if (kind === 1) {
      // Spring Tower + Guaranteed Clear Headroom + Secret Gem Vault
      const sp = c + 1;
      grid[floorRow - 1][sp] = TILES.SPRING_UP;
      fillRect(grid, sp, 1, 2, floorRow - 2, TILES.EMPTY); // clear headroom!
      fillRect(grid, c + 3, floorRow - 6, 6, 1, TILES.ONEWAY);
      addGemLine(c + 4, floorRow - 7, 4, 'purple');
      addPickup(c + 7, floorRow - 7, 'sugar');

      // Enclosed secret wall vault on ground!
      fillRect(grid, c + 4, floorRow - 3, 5, 1, TILES.SOLID);
      grid[floorRow - 2][c + 8] = TILES.SOLID;
      grid[floorRow - 1][c + 8] = TILES.SOLID;
      grid[floorRow - 1][c + 4] = TILES.SECRET;
      grid[floorRow - 2][c + 4] = TILES.SECRET;
      addGemLine(c + 5, floorRow - 1, 3, 'gold');
      enemySpawns.push({ type: meta.enemyPool[1] || 'turtle', c: c + 9, r: floorRow - 2 });
      c += 11;
    } else if (kind === 2) {
      // World Gimmick Lane: flush Conveyor / Ice / Speed Pad embedded in floorRow!
      if (worldIdx === 2) {
        fillRect(grid, c, floorRow, 7, 1, sec % 2 === 0 ? TILES.CONVEYOR_R : TILES.CONVEYOR_L);
        grid[floorRow][c + 7] = TILES.SPEED_PAD;
      } else if (worldIdx === 4) {
        fillRect(grid, c, floorRow, 8, 1, TILES.ICE);
      } else {
        grid[floorRow][c] = TILES.SPEED_PAD;
        fillRect(grid, c + 1, floorRow - 4, 5, 1, TILES.ONEWAY);
        movingPlatforms.push({
          x: (c + 2) * TILE_SIZE, y: (floorRow - 7) * TILE_SIZE, w: TILE_SIZE * 3, h: 16,
          startX: (c + 2) * TILE_SIZE, endX: (c + 7) * TILE_SIZE, speed: 95, dir: 1,
        });
      }
      grid[floorRow - 1][c + 2] = TILES.CRATE;
      grid[floorRow - 1][c + 3] = TILES.CRATE;
      addPickup(c + 5, floorRow - 2, 'carrot');
      addGemLine(c + 2, floorRow - 5, 4, 'cyan');
      enemySpawns.push({ type: meta.enemyPool[sec % meta.enemyPool.length], c: c + 6, r: floorRow - 2 });
      c += 11;
    } else if (kind === 3) {
      // Diagonal Spring Leap over small hazard strip
      grid[floorRow - 1][c] = TILES.SPRING_DIAG;
      fillRect(grid, c + 2, floorRow - 1, 4, 1, TILES.HAZARD);
      fillRect(grid, c + 2, floorRow - 4, 4, 1, TILES.ONEWAY);
      addGemLine(c + 2, floorRow - 5, 4, 'green');
      addPickup(c + 7, floorRow - 2, 'rapid');
      enemySpawns.push({ type: meta.enemyPool[0], c: c + 8, r: floorRow - 2 });
      c += 11;
    } else {
      // Multi-tier Crate Stack & Upper Secret Route
      fillRect(grid, c + 1, floorRow - 3, 5, 1, TILES.ONEWAY);
      fillRect(grid, c + 3, floorRow - 6, 4, 1, TILES.ONEWAY);
      grid[floorRow - 2][c + 2] = TILES.CRATE;
      grid[floorRow - 3][c + 2] = TILES.CRATE;
      grid[floorRow - 4][c + 4] = TILES.CRATE;
      addWeapon(c + 4, floorRow - 7, weaponCycle[(worldIdx + 3) % weaponCycle.length]);
      addPickup(c + 6, floorRow - 4, 'goldenCarrot');
      enemySpawns.push({ type: meta.enemyPool[1] || 'turtle', c: c + 5, r: floorRow - 4 });
      c += 10;
    }
    sec++;
  }

  // Boss Arena (open flat chamber with 2 elevated dodging platforms + weapon ammo)
  fillRect(grid, bossAreaStart, 1, cols - bossAreaStart - 1, floorRow - 1, TILES.EMPTY);
  fillRect(grid, bossAreaStart, floorRow, cols - bossAreaStart, 1, TILES.SOLID);
  fillRect(grid, bossAreaStart + 4, floorRow - 4, 4, 1, TILES.ONEWAY);
  fillRect(grid, bossAreaStart + 14, floorRow - 4, 4, 1, TILES.ONEWAY);
  grid[floorRow - 1][bossAreaStart + 2] = TILES.SPRING_UP;
  addWeapon(bossAreaStart + 5, floorRow - 5, 'rf');
  addWeapon(bossAreaStart + 15, floorRow - 5, 'seeker');
  addPickup(bossAreaStart + 10, floorRow - 2, 'carrot');

  // Exit Sign right behind Boss Arena
  const exitCol = cols - 4;
  grid[floorRow - 1][exitCol] = TILES.EXIT;

  const bossH = meta.bossType === 'devanMecha' ? 96 : 78;
  const bossSpawn = {
    type: meta.bossType,
    hp: meta.bossHp,
    x: (bossAreaStart + 17) * TILE_SIZE,
    y: floorRow * TILE_SIZE - bossH, // Grounded cleanly on arena floor!
    arenaLeft: bossAreaStart * TILE_SIZE,
    arenaRight: (cols - 1) * TILE_SIZE,
  };

  return {
    worldIdx,
    meta,
    cols,
    rows,
    tileSize: TILE_SIZE,
    grid,
    pickups,
    enemySpawns,
    movingPlatforms,
    bossSpawn,
    spawn: { x: 2 * TILE_SIZE + 8, y: (floorRow - 2) * TILE_SIZE },
    checkpoint: { x: 2 * TILE_SIZE + 8, y: (floorRow - 2) * TILE_SIZE },
    exitPos: { col: exitCol, row: floorRow - 1 },
    isRushArena: false,
  };
}

export function buildGemRushArena() {
  const cols = 36;
  const rows = 16;
  const grid = makeGrid(cols, rows);
  const floorRow = rows - 1;

  // Symmetric arena tiers
  fillRect(grid, 4, floorRow - 4, 6, 1, TILES.ONEWAY);
  fillRect(grid, 26, floorRow - 4, 6, 1, TILES.ONEWAY);
  fillRect(grid, 13, floorRow - 5, 10, 1, TILES.ONEWAY);
  fillRect(grid, 8, floorRow - 9, 6, 1, TILES.ONEWAY);
  fillRect(grid, 22, floorRow - 9, 6, 1, TILES.ONEWAY);
  fillRect(grid, 14, floorRow, 8, 1, TILES.CONVEYOR_R);
  grid[floorRow - 1][3] = TILES.SPRING_UP;
  grid[floorRow - 1][cols - 4] = TILES.SPRING_UP;
  grid[floorRow - 5][17] = TILES.SPEED_PAD;
  grid[floorRow - 5][18] = TILES.SPEED_PAD;

  const rushNodes = [
    { c: 6, r: floorRow - 5 }, { c: 29, r: floorRow - 5 },
    { c: 15, r: floorRow - 6 }, { c: 20, r: floorRow - 6 },
    { c: 10, r: floorRow - 10 }, { c: 25, r: floorRow - 10 },
    { c: 17, r: floorRow - 2 }, { c: 18, r: floorRow - 2 },
    { c: 12, r: floorRow - 2 }, { c: 23, r: floorRow - 2 },
  ];

  const pickups = rushNodes.map((n, i) => ({
    kind: i % 4 === 0 ? 'weapon' : 'gem',
    color: i % 2 === 0 ? 'gold' : 'cyan',
    weaponId: i % 2 === 0 ? 'freezer' : 'bouncer',
    x: n.c * TILE_SIZE + 10,
    y: n.r * TILE_SIZE + 8,
  }));

  return {
    worldIdx: 2,
    meta: WORLDS[2],
    cols,
    rows,
    tileSize: TILE_SIZE,
    grid,
    pickups,
    rushNodes,
    enemySpawns: [],
    movingPlatforms: [],
    bossSpawn: null,
    spawn: { x: 6 * TILE_SIZE, y: (floorRow - 2) * TILE_SIZE },
    spawnP2: { x: (cols - 7) * TILE_SIZE, y: (floorRow - 2) * TILE_SIZE },
    checkpoint: { x: 6 * TILE_SIZE, y: (floorRow - 2) * TILE_SIZE },
    exitPos: null,
    isRushArena: true,
  };
}
