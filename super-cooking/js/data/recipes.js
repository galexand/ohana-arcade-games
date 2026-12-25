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
  const pool = [...INGREDIENT_IDS].sort(() => rng() - 0.5);
  const items = pool.slice(0, 2);
  const actPairs = [['chop', 'fry'], ['mix', 'boil'], ['chop', 'mix'], ['mix', 'fry'], ['boil', 'garnish']];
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
