import { idsForCats } from './products.js';

function makeShelf(id, x, y, w, h, cats, labelKey, customStock = null, heightZ = 78) {
  const stock = customStock ? [...customStock] : idsForCats(cats);
  return {
    id,
    x,
    y,
    w,
    h,
    heightZ,
    cats: [...cats],
    labelKey,
    stock,
  };
}

function layoutClassic(level, theme, itemCount, timeLimit, npcCount, spills, promoDuration, starThresholds) {
  const isLidl = theme === 'lidl';
  return {
    level,
    theme,
    storeName: isLidl ? 'Lidl Express' : 'Kaufland Fresh',
    storeNameRo: isLidl ? 'Lidl Express' : 'Kaufland Fresh',
    width: 840,
    height: 800,
    itemCount,
    timeLimit,
    spawn: { x: 420, y: 120 },
    checkout: { x: 340, y: 690, w: 160, h: 64, heightZ: 48 },
    shelves: [
      makeShelf('left-aisle', 90, 210, 120, 380, ['bakery', 'produce', 'dairy'], 'cat_bakery'),
      makeShelf('right-aisle', 630, 210, 120, 380, ['meat', 'snacks', 'household'], 'cat_meat'),
    ],
    spills,
    npcCount,
    promoDuration,
    starThresholds,
  };
}

function layoutFourIslands(level, theme, itemCount, timeLimit, npcCount, spills, promoDuration, starThresholds) {
  const isLidl = theme === 'lidl';
  return {
    level,
    theme,
    storeName: isLidl ? 'Lidl Market' : 'Kaufland Market',
    storeNameRo: isLidl ? 'Lidl Market' : 'Kaufland Market',
    width: 960,
    height: 860,
    itemCount,
    timeLimit,
    spawn: { x: 480, y: 110 },
    checkout: { x: 390, y: 745, w: 180, h: 64, heightZ: 48 },
    shelves: [
      makeShelf('nw-fresh', 120, 210, 240, 96, ['bakery', 'produce'], 'cat_produce'),
      makeShelf('ne-dairy', 600, 210, 240, 96, ['dairy'], 'cat_dairy'),
      makeShelf('sw-meat', 120, 460, 240, 96, ['meat'], 'cat_meat'),
      makeShelf('se-snacks', 600, 460, 240, 96, ['snacks', 'household'], 'cat_snacks'),
    ],
    spills,
    npcCount,
    promoDuration,
    starThresholds,
  };
}

function layoutSixDepts(level, theme, itemCount, timeLimit, npcCount, spills, promoDuration, starThresholds) {
  const isLidl = theme === 'lidl';
  return {
    level,
    theme,
    storeName: isLidl ? 'Lidl Super' : 'Kaufland Super',
    storeNameRo: isLidl ? 'Lidl Super' : 'Kaufland Super',
    width: 1080,
    height: 960,
    itemCount,
    timeLimit,
    spawn: { x: 540, y: 105 },
    checkout: { x: 445, y: 845, w: 190, h: 66, heightZ: 50 },
    shelves: [
      makeShelf('bakery', 90, 210, 220, 88, ['bakery'], 'cat_bakery'),
      makeShelf('produce', 430, 210, 220, 88, ['produce'], 'cat_produce'),
      makeShelf('dairy', 770, 210, 220, 88, ['dairy'], 'cat_dairy'),
      makeShelf('meat', 90, 500, 220, 88, ['meat'], 'cat_meat'),
      makeShelf('snacks', 430, 500, 220, 88, ['snacks'], 'cat_snacks'),
      makeShelf('household', 770, 500, 220, 88, ['household'], 'cat_household'),
    ],
    spills,
    npcCount,
    promoDuration,
    starThresholds,
  };
}

function layoutGrandHypermarket(level, theme, itemCount, timeLimit, npcCount, spills, promoDuration, starThresholds) {
  const isLidl = theme === 'lidl';
  return {
    level,
    theme,
    storeName: isLidl ? 'Lidl Grand' : 'Kaufland Hypermarket',
    storeNameRo: isLidl ? 'Lidl Grand' : 'Kaufland Hipermarket',
    width: 1200,
    height: 1060,
    itemCount,
    timeLimit,
    spawn: { x: 600, y: 105 },
    checkout: { x: 495, y: 940, w: 210, h: 68, heightZ: 52 },
    shelves: [
      makeShelf('bakery', 80, 200, 220, 86, ['bakery'], 'cat_bakery'),
      makeShelf('produce', 80, 460, 110, 240, ['produce'], 'cat_produce'),
      makeShelf('dairy', 900, 200, 220, 86, ['dairy'], 'cat_dairy'),
      makeShelf('meat', 1010, 460, 110, 240, ['meat'], 'cat_meat'),
      makeShelf('promo-island', 480, 440, 240, 110, ['promo'], 'cat_promo', [
        'croissant', 'watermelon', 'cheese', 'steak', 'chocolate', 'detergent',
      ], 68),
      makeShelf('snacks', 320, 720, 210, 86, ['snacks'], 'cat_snacks'),
      makeShelf('household', 670, 720, 210, 86, ['household'], 'cat_household'),
    ],
    spills,
    npcCount,
    promoDuration,
    starThresholds,
  };
}

export const LEVELS = [
  layoutClassic(1, 'lidl', 3, null, 0, [], 22, [450, 750, 1050]),
  layoutClassic(2, 'kaufland', 4, null, 0, [], 20, [600, 950, 1300]),
  layoutFourIslands(3, 'lidl', 5, null, 2, [], 18, [800, 1250, 1700]),
  layoutFourIslands(4, 'kaufland', 5, 115, 2, [
    { x: 480, y: 382, r: 42 },
  ], 18, [950, 1500, 2100]),
  layoutSixDepts(5, 'lidl', 6, 105, 3, [
    { x: 370, y: 395, r: 42 },
    { x: 710, y: 690, r: 40 },
  ], 16, [1200, 1850, 2500]),
  layoutSixDepts(6, 'kaufland', 6, 95, 3, [
    { x: 710, y: 395, r: 42 },
    { x: 370, y: 690, r: 42 },
  ], 15, [1300, 1950, 2650]),
  layoutSixDepts(7, 'lidl', 7, 90, 4, [
    { x: 370, y: 395, r: 42 },
    { x: 710, y: 395, r: 42 },
    { x: 540, y: 695, r: 40 },
  ], 15, [1450, 2150, 2900]),
  layoutGrandHypermarket(8, 'kaufland', 8, 85, 4, [
    { x: 350, y: 355, r: 44 },
    { x: 850, y: 355, r: 44 },
    { x: 600, y: 640, r: 42 },
  ], 14, [1650, 2450, 3300]),
  layoutGrandHypermarket(9, 'lidl', 8, 80, 5, [
    { x: 350, y: 355, r: 44 },
    { x: 850, y: 580, r: 44 },
    { x: 320, y: 635, r: 40 },
    { x: 600, y: 295, r: 42 },
  ], 13, [1750, 2600, 3500]),
  layoutGrandHypermarket(10, 'kaufland', 9, 75, 5, [
    { x: 350, y: 355, r: 44 },
    { x: 850, y: 355, r: 44 },
    { x: 350, y: 635, r: 42 },
    { x: 850, y: 635, r: 42 },
  ], 12, [1950, 2900, 3900]),
];

export function getLevel(num) {
  const idx = Math.max(0, Math.min(LEVELS.length - 1, Math.round(num) - 1));
  return LEVELS[idx];
}

export function getAllStockedIds(levelDef) {
  const set = new Set();
  for (const s of levelDef.shelves) {
    for (const id of s.stock) set.add(id);
  }
  return [...set];
}

export function generateShoppingList(levelDef, rng = Math.random) {
  const stocked = getAllStockedIds(levelDef);
  // Group by shelf so early picks spread across distinct departments
  const byShelf = levelDef.shelves.map((s) => [...s.stock]);
  const shuffledShelves = [...byShelf].sort(() => rng() - 0.5);
  const picked = [];
  const used = new Set();

  // Pass 1: pick one distinct item from each shelf
  for (const list of shuffledShelves) {
    if (picked.length >= levelDef.itemCount) break;
    const avail = list.filter((id) => !used.has(id));
    if (avail.length === 0) continue;
    const chosen = avail[Math.floor(rng() * avail.length)];
    used.add(chosen);
    picked.push(chosen);
  }

  // Pass 2: fill remaining slots from any stocked items not yet picked
  const pool = stocked.filter((id) => !used.has(id));
  while (picked.length < levelDef.itemCount && pool.length > 0) {
    const idx = Math.floor(rng() * pool.length);
    const [chosen] = pool.splice(idx, 1);
    used.add(chosen);
    picked.push(chosen);
  }

  return picked;
}
