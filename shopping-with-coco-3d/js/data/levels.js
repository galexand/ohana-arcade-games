export const LEVELS = [
  { id: 1,  name: 'Morning Essentials',       nameRo: 'Cumpărături de Dimineață', store: 'lidl',     maxBranches: 0, timer: 0,   targetItems: ['bread', 'milk', 'apple'] },
  { id: 2,  name: 'Breakfast Feast',          nameRo: 'Mic Dejun Festiv',         store: 'kaufland', maxBranches: 0, timer: 0,   targetItems: ['croissant', 'butter', 'cheese', 'yogurt'] },
  { id: 3,  name: 'Fresh Fruit Basket',       nameRo: 'Coșul cu Fructe',          store: 'lidl',     maxBranches: 0, timer: 0,   targetItems: ['banana', 'apple', 'watermelon', 'carrot', 'donut'] },
  { id: 4,  name: 'Weekend BBQ Party',        nameRo: 'Grătar de Weekend',        store: 'kaufland', maxBranches: 2, timer: 120, targetItems: ['steak', 'sausage', 'chicken', 'soda', 'chips', 'chocolate'] },
  { id: 5,  name: 'Sweet Tooth Hunt',         nameRo: 'Vânătoarea de Dulciuri',   store: 'lidl',     maxBranches: 2, timer: 100, targetItems: ['chocolate', 'donut', 'chips', 'yogurt', 'soda', 'croissant', 'butter'] },
  { id: 6,  name: 'Home Cleaning Sweep',      nameRo: 'Curățenia Casei',          store: 'kaufland', maxBranches: 2, timer: 90,  targetItems: ['soap', 'detergent', 'paper', 'milk', 'bread', 'cheese', 'croissant', 'butter'] },
  { id: 7,  name: 'Supermarket Challenge',    nameRo: 'Provocarea Supermarket',   store: 'lidl',     maxBranches: 4, timer: 118, targetItems: ['steak', 'cheese', 'watermelon', 'croissant', 'detergent', 'chocolate', 'banana', 'yogurt', 'chips'] },
  { id: 8,  name: 'Family Mega Shopping',     nameRo: 'Mega Cumpărături',         store: 'kaufland', maxBranches: 4, timer: 106, targetItems: ['chicken', 'sausage', 'butter', 'banana', 'paper', 'soap', 'donut', 'carrot', 'watermelon', 'cheese'] },
  { id: 9,  name: 'Rush Hour Dash',           nameRo: 'Ora de Vârf',              store: 'lidl',     maxBranches: 5, timer: 94,  targetItems: ['steak', 'cheese', 'bread', 'apple', 'yogurt', 'soda', 'chips', 'detergent', 'sausage', 'croissant', 'carrot'] },
  { id: 10, name: 'Grand Hypermarket Master', nameRo: 'Maestrul Hipermarketului', store: 'kaufland', maxBranches: 5, timer: 82,  targetItems: ['chicken', 'steak', 'sausage', 'watermelon', 'banana', 'chocolate', 'croissant', 'milk', 'soap', 'cheese', 'donut', 'paper'] },
];

export const STORE_THEMES = {
  lidl: {
    id: 'lidl',
    name: 'LIDL',
    accent: '#0050aa',
    accentBright: '#3b82f6',
    stripe: '#fff000',
    ceilTop: '#071c3a',
    ceilBot: '#133b6e',
  },
  kaufland: {
    id: 'kaufland',
    name: 'KAUFLAND',
    accent: '#e10915',
    accentBright: '#f43f5e',
    stripe: '#f8fafc',
    ceilTop: '#2b0d17',
    ceilBot: '#5c1829',
  },
};

export const SHOPPERS = [
  { id: 'grandpa', icon: '👴', labelKey: 'shopper_grandpa' },
  { id: 'coco',    icon: '👧', labelKey: 'shopper_coco' },
  { id: 'stitch',  icon: '👽', labelKey: 'shopper_stitch' },
];
