export const CATEGORIES = {
  bakery:    { icon: '🥖', color: '#f59e0b', bg: '#fef3c7', labelKey: 'cat_bakery' },
  produce:   { icon: '🍎', color: '#22c55e', bg: '#dcfce7', labelKey: 'cat_produce' },
  dairy:     { icon: '🥛', color: '#0ea5e9', bg: '#e0f2fe', labelKey: 'cat_dairy' },
  meat:      { icon: '🥩', color: '#ef4444', bg: '#fee2e2', labelKey: 'cat_meat' },
  snacks:    { icon: '🍿', color: '#a855f7', bg: '#f3e8ff', labelKey: 'cat_snacks' },
  household: { icon: '🧼', color: '#14b8a6', bg: '#ccfbf1', labelKey: 'cat_household' },
  promo:     { icon: '🏷️', color: '#eab308', bg: '#fef9c3', labelKey: 'cat_promo' },
};

export const PRODUCTS = [
  { id: 'bread',      name: 'Fresh Bread',       nameRo: 'Pâine Proaspătă',     category: 'bakery',    icon: '🍞', price: '4.99 LEI',    unitPrice: 4.99 },
  { id: 'croissant',  name: 'Butter Croissant',  nameRo: 'Croissant cu Unt',    category: 'bakery',    icon: '🥐', price: '3.50 LEI',    unitPrice: 3.50 },
  { id: 'donut',      name: 'Glazed Donut',      nameRo: 'Gogoașă Glazurată',   category: 'bakery',    icon: '🍩', price: '2.99 LEI',    unitPrice: 2.99 },

  { id: 'apple',      name: 'Red Apple',         nameRo: 'Mere Roșii',          category: 'produce',   icon: '🍎', price: '5.99 LEI/kg', unitPrice: 5.99 },
  { id: 'banana',     name: 'Fresh Bananas',     nameRo: 'Banane Bio',          category: 'produce',   icon: '🍌', price: '6.49 LEI/kg', unitPrice: 6.49 },
  { id: 'carrot',     name: 'Organic Carrots',   nameRo: 'Morcovi Dulci',       category: 'produce',   icon: '🥕', price: '3.99 LEI/kg', unitPrice: 3.99 },
  { id: 'watermelon', name: 'Sweet Watermelon',  nameRo: 'Pepene Verde',        category: 'produce',   icon: '🍉', price: '2.49 LEI/kg', unitPrice: 2.49 },

  { id: 'milk',       name: 'Fresh Milk 3.5%',   nameRo: 'Lapte Proaspăt',      category: 'dairy',     icon: '🥛', price: '6.99 LEI',    unitPrice: 6.99 },
  { id: 'cheese',     name: 'Cheddar Cheese',    nameRo: 'Cașcaval Rucăr',      category: 'dairy',     icon: '🧀', price: '12.50 LEI',   unitPrice: 12.50 },
  { id: 'butter',     name: 'Cream Butter 82%',  nameRo: 'Unt de Masă',         category: 'dairy',     icon: '🧈', price: '10.99 LEI',   unitPrice: 10.99 },
  { id: 'yogurt',     name: 'Fruit Yogurt',      nameRo: 'Iaurt cu Fructe',     category: 'dairy',     icon: '🍦', price: '2.79 LEI',    unitPrice: 2.79 },

  { id: 'chicken',    name: 'Fresh Chicken',     nameRo: 'Pui Întreg',          category: 'meat',      icon: '🍗', price: '18.99 LEI/kg', unitPrice: 18.99 },
  { id: 'steak',      name: 'Prime Beef Steak',  nameRo: 'Antrecot Vită',       category: 'meat',      icon: '🥩', price: '34.99 LEI/kg', unitPrice: 34.99 },
  { id: 'sausage',    name: 'Grill Sausages',    nameRo: 'Cârnați Oltenești',   category: 'meat',      icon: '🌭', price: '14.99 LEI',   unitPrice: 14.99 },

  { id: 'chocolate',  name: 'Milk Chocolate',    nameRo: 'Ciocolată cu Lapte',  category: 'snacks',    icon: '🍫', price: '4.49 LEI',    unitPrice: 4.49 },
  { id: 'chips',      name: 'Crunchy Chips',     nameRo: 'Chipsuri Cartofi',    category: 'snacks',    icon: '🍿', price: '6.29 LEI',    unitPrice: 6.29 },
  { id: 'soda',       name: 'Fizzy Soda 2L',     nameRo: 'Suc Carbogazificat',  category: 'snacks',    icon: '🥤', price: '7.99 LEI',    unitPrice: 7.99 },

  { id: 'soap',       name: 'Clean Soap',        nameRo: 'Săpun Lichid',        category: 'household', icon: '🧼', price: '5.49 LEI',    unitPrice: 5.49 },
  { id: 'detergent',  name: 'Bio Detergent',     nameRo: 'Detergent Automat',   category: 'household', icon: '🧴', price: '29.99 LEI',   unitPrice: 29.99 },
  { id: 'paper',      name: 'Towel Roll 4x',     nameRo: 'Hârtie Prosop',       category: 'household', icon: '🧻', price: '11.99 LEI',   unitPrice: 11.99 },
];

export const PRODUCT_MAP = Object.fromEntries(PRODUCTS.map((p) => [p.id, p]));

export function getProduct(id) {
  return PRODUCT_MAP[id] || null;
}

export function idsForCats(cats) {
  return PRODUCTS.filter((p) => cats.includes(p.category)).map((p) => p.id);
}

export const SHOPPERS = [
  {
    id: 'bunicul',
    icon: '👴',
    accent: '#3b82f6',
    nameKey: 'shopper_bunicul_name',
    descKey: 'shopper_bunicul_desc',
  },
  {
    id: 'coco',
    icon: '👧',
    accent: '#f43f5e',
    nameKey: 'shopper_coco_name',
    descKey: 'shopper_coco_desc',
  },
  {
    id: 'stitch',
    icon: '👽',
    accent: '#06b6d4',
    nameKey: 'shopper_stitch_name',
    descKey: 'shopper_stitch_desc',
  },
];

export function getShopper(id) {
  return SHOPPERS.find((s) => s.id === id) || SHOPPERS[0];
}
