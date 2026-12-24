// 7 Mario-Kart-style power-ups with position-weighted drop tables.

export const ITEMS = [
  { id: 'turbo',    icon: '🌺', color: '#f97316', duration: 1.55 },
  { id: 'sandwich', icon: '🥪', color: '#eab308', duration: 0 },
  { id: 'coconut',  icon: '🥥', color: '#22c55e', duration: 0 },
  { id: 'homing',   icon: '🔴', color: '#ef4444', duration: 0 },
  { id: 'shield',   icon: '🫧', color: '#38bdf8', duration: 8.0 },
  { id: 'thunder',  icon: '⚡', color: '#facc15', duration: 3.5 },
  { id: 'star',     icon: '🌟', color: '#ec4899', duration: 7.0 },
];

export const ITEM_MAP = Object.fromEntries(ITEMS.map(i => [i.id, i]));

export function getItem(id) {
  return ITEM_MAP[id] || ITEMS[0];
}

// Weight table by race placement (1st..6th)
const DROP_WEIGHTS = {
  1: { sandwich: 40, shield: 26, coconut: 22, turbo: 12 },
  2: { coconut: 30, sandwich: 22, turbo: 24, shield: 16, homing: 8 },
  3: { turbo: 28, homing: 22, coconut: 22, shield: 16, sandwich: 12 },
  4: { turbo: 28, homing: 24, star: 16, coconut: 18, shield: 14 },
  5: { star: 26, turbo: 26, homing: 22, thunder: 16, shield: 10 },
  6: { star: 32, thunder: 28, homing: 20, turbo: 20 },
};

export function rollItemForPlace(place, rng = Math.random) {
  const p = Math.max(1, Math.min(6, Math.round(place || 1)));
  const table = DROP_WEIGHTS[p];
  const entries = Object.entries(table);
  const sum = entries.reduce((acc, [, w]) => acc + w, 0);
  let roll = rng() * sum;
  for (const [id, w] of entries) {
    if (roll < w) return id;
    roll -= w;
  }
  return entries[0][0];
}
