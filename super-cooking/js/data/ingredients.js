export const INGREDIENTS = [
  { id: 'pineapple', color: '#f59e0b', accent: '#16a34a', choppable: true },
  { id: 'sugar',     color: '#f8fafc', accent: '#38bdf8', choppable: false },
  { id: 'flour',     color: '#fef3c7', accent: '#ef4444', choppable: false },
  { id: 'egg',       color: '#fef9c3', accent: '#eab308', choppable: false },
  { id: 'milk',      color: '#ffffff', accent: '#0ea5e9', choppable: false },
  { id: 'bread',     color: '#d97706', accent: '#fcd34d', choppable: true },
  { id: 'cheese',    color: '#facc15', accent: '#ca8a04', choppable: true },
  { id: 'tomato',    color: '#ef4444', accent: '#16a34a', choppable: true },
  { id: 'onion',     color: '#e9d5ff', accent: '#9333ea', choppable: true },
  { id: 'carrot',    color: '#f97316', accent: '#16a34a', choppable: true },
  { id: 'butter',    color: '#fde047', accent: '#ca8a04', choppable: false },
  { id: 'spaghetti', color: '#fde68a', accent: '#b45309', choppable: false },
];

export const INGREDIENT_IDS = INGREDIENTS.map((i) => i.id);
export const INGREDIENT_MAP = Object.fromEntries(INGREDIENTS.map((i) => [i.id, i]));
export function getIngredient(id) { return INGREDIENT_MAP[id] || INGREDIENTS[0]; }
