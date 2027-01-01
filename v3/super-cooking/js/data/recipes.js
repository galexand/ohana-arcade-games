import { INGREDIENT_IDS } from './ingredients.js';

const ACT_VESSEL = {
  chop: 'board',
  mix: 'bowl',
  boil: 'pot',
  fry: 'pan',
  garnish: 'plate',
};

function mkSteps(items, acts) {
  return [
    ...items.map((item) => ({ type: 'ing', item })),
    ...acts.map((kind) => ({ type: 'act', kind })),
  ];
}

export const CHEFS = [
  {
    id: 'capy',
    nameKey: 'chef_capy',
    perkKey: 'perk_capy',
    zoneBonus: 0.045,
    chopBonus: 0,
    speedMult: 1.0,
    streakBonus: 0,
    rushTimeBonus: 0,
    feverRateMult: 1.0,
    feverMult: 2.0,
  },
  {
    id: 'reuben',
    nameKey: 'chef_reuben',
    perkKey: 'perk_reuben',
    zoneBonus: 0,
    chopBonus: 0.045,
    speedMult: 1.0,
    streakBonus: 0.2,
    rushTimeBonus: 0,
    feverRateMult: 1.05,
    feverMult: 2.0,
  },
  {
    id: 'pleakley',
    nameKey: 'chef_pleakley',
    perkKey: 'perk_pleakley',
    zoneBonus: 0.02,
    chopBonus: 0,
    speedMult: 1.28,
    streakBonus: 0,
    rushTimeBonus: 3,
    feverRateMult: 1.0,
    feverMult: 2.0,
  },
  {
    id: 'stitch',
    nameKey: 'chef_stitch',
    perkKey: 'perk_stitch',
    zoneBonus: 0,
    chopBonus: 0.015,
    speedMult: 1.12,
    streakBonus: 0,
    rushTimeBonus: 0,
    feverRateMult: 1.38,
    feverMult: 2.25,
  },
];

export const CHEF_MAP = Object.fromEntries(CHEFS.map((c) => [c.id, c]));

export function getChef(id) {
  return CHEF_MAP[id] || CHEFS[0];
}

export const RECIPES = [
  { idx: 0, icon: 'pineapple', customer: 'lilo',     stack: false, bonus: false, steps: mkSteps(['pineapple', 'sugar'], ['chop', 'mix']) },
  { idx: 1, icon: 'flour',     customer: 'pleakley', stack: false, bonus: false, steps: mkSteps(['flour', 'egg', 'milk'], ['mix', 'fry']) },
  { idx: 2, icon: 'bread',     customer: 'jumba',    stack: true,  bonus: false, steps: mkSteps(['bread', 'cheese', 'tomato', 'onion'], ['chop', 'fry']) },
  { idx: 3, icon: 'carrot',    customer: 'nani',     stack: false, bonus: false, steps: mkSteps(['carrot', 'onion', 'tomato', 'butter'], ['chop', 'boil', 'mix']) },
  { idx: 4, icon: 'spaghetti', customer: 'lilo',     stack: false, bonus: false, steps: mkSteps(['spaghetti', 'tomato', 'cheese', 'butter'], ['boil', 'mix']) },
  { idx: 5, icon: 'pineapple', customer: 'stitch',   stack: false, bonus: false, steps: mkSteps(['pineapple', 'egg', 'flour', 'cheese', 'carrot'], ['chop', 'mix', 'boil', 'fry']) },
  { idx: 6, icon: 'tomato',    customer: 'stitch',   stack: false, bonus: true,  steps: mkSteps(['pineapple', 'carrot', 'onion', 'tomato'], ['chop', 'mix', 'garnish']) },
  { idx: 7, icon: 'butter',    customer: 'jumba',    stack: false, bonus: true,  steps: mkSteps(['flour', 'egg', 'butter', 'sugar'], ['mix', 'fry', 'garnish']) },
];

export const VIP_COURSES = [
  { idx: 6, courseNum: 1, icon: 'pineapple', customer: 'pleakley', stack: false, paceMult: 1.08, steps: mkSteps(['pineapple', 'tomato', 'carrot'], ['chop', 'mix', 'garnish']) },
  { idx: 2, courseNum: 2, icon: 'bread',     customer: 'jumba',    stack: true,  paceMult: 1.18, steps: mkSteps(['bread', 'cheese', 'tomato', 'butter'], ['chop', 'fry', 'garnish']) },
  { idx: 7, courseNum: 3, icon: 'butter',    customer: 'stitch',   stack: false, paceMult: 1.28, steps: mkSteps(['flour', 'egg', 'butter', 'sugar', 'pineapple'], ['mix', 'boil', 'fry', 'garnish']) },
];

export const CUSTOMERS = ['lilo', 'pleakley', 'jumba', 'nani', 'stitch'];

export function getRecipe(idx) {
  return RECIPES[Math.max(0, Math.min(RECIPES.length - 1, Math.round(idx)))] || RECIPES[0];
}

export function stepVessel(recipe, idx) {
  const cur = recipe.steps[idx];
  if (cur && cur.type === 'act') return ACT_VESSEL[cur.kind] || 'bowl';
  if (recipe.stack) return 'plate';
  for (let i = idx; i < recipe.steps.length; i++) {
    if (recipe.steps[i].type === 'act' && recipe.steps[i].kind !== 'chop') {
      return ACT_VESSEL[recipe.steps[i].kind] || 'bowl';
    }
  }
  return 'bowl';
}

export function createRushOrder(orderNum = 0, rng = Math.random) {
  const pool = [...INGREDIENT_IDS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  const count = orderNum >= 3 ? 3 : 2;
  const items = pool.slice(0, count);
  const actPairs = [
    ['chop', 'fry'],
    ['mix', 'boil'],
    ['chop', 'mix'],
    ['mix', 'fry'],
    ['boil', 'garnish'],
    ['fry', 'garnish'],
  ];
  const acts = actPairs[Math.floor(rng() * actPairs.length)];
  const customer = CUSTOMERS[Math.floor(rng() * CUSTOMERS.length)];
  return {
    idx: orderNum % RECIPES.length,
    icon: items[0],
    customer,
    stack: false,
    bonus: false,
    isRush: true,
    steps: mkSteps(items, acts),
  };
}
