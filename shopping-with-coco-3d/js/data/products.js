export const CATEGORIES = {
  bakery:    { icon: '🥖', color: '#f59e0b', labelKey: 'cat_bakery' },
  produce:   { icon: '🍎', color: '#22c55e', labelKey: 'cat_produce' },
  dairy:     { icon: '🥛', color: '#38bdf8', labelKey: 'cat_dairy' },
  meat:      { icon: '🥩', color: '#ef4444', labelKey: 'cat_meat' },
  snacks:    { icon: '🍿', color: '#a855f7', labelKey: 'cat_snacks' },
  household: { icon: '🧼', color: '#14b8a6', labelKey: 'cat_household' },
};

export const PRODUCTS = [
  { id: 'bread',      name: 'Fresh Bread',       nameRo: 'Pâine Proaspătă',     category: 'bakery',    icon: '🍞', price: '4.99 LEI' },
  { id: 'croissant',  name: 'Butter Croissant',  nameRo: 'Croissant cu Unt',    category: 'bakery',    icon: '🥐', price: '3.50 LEI' },
  { id: 'donut',      name: 'Glazed Donut',      nameRo: 'Gogoașă Glazurată',   category: 'bakery',    icon: '🍩', price: '2.99 LEI' },

  { id: 'apple',      name: 'Red Apple',         nameRo: 'Mere Roșii',          category: 'produce',   icon: '🍎', price: '5.99 LEI/kg' },
  { id: 'banana',     name: 'Fresh Bananas',     nameRo: 'Banane Bio',          category: 'produce',   icon: '🍌', price: '6.49 LEI/kg' },
  { id: 'carrot',     name: 'Organic Carrots',   nameRo: 'Morcovi Dulci',       category: 'produce',   icon: '🥕', price: '3.99 LEI/kg' },
  { id: 'watermelon', name: 'Sweet Watermelon',  nameRo: 'Pepene Verde',        category: 'produce',   icon: '🍉', price: '2.49 LEI/kg' },

  { id: 'milk',       name: 'Fresh Milk 3.5%',   nameRo: 'Lapte Proaspăt',      category: 'dairy',     icon: '🥛', price: '6.99 LEI' },
  { id: 'cheese',     name: 'Cheddar Cheese',    nameRo: 'Cașcaval Rucăr',      category: 'dairy',     icon: '🧀', price: '12.50 LEI' },
  { id: 'butter',     name: 'Cream Butter 82%',  nameRo: 'Unt de Masă',         category: 'dairy',     icon: '🧈', price: '10.99 LEI' },
  { id: 'yogurt',     name: 'Fruit Yogurt',      nameRo: 'Iaurt cu Fructe',     category: 'dairy',     icon: '🍦', price: '2.79 LEI' },

  { id: 'chicken',    name: 'Fresh Chicken',     nameRo: 'Pui Întreg',          category: 'meat',      icon: '🍗', price: '18.99 LEI/kg' },
  { id: 'steak',      name: 'Prime Beef Steak',  nameRo: 'Antrecot Vită',       category: 'meat',      icon: '🥩', price: '34.99 LEI/kg' },
  { id: 'sausage',    name: 'Grill Sausages',    nameRo: 'Cârnați Oltenești',   category: 'meat',      icon: '🌭', price: '14.99 LEI' },

  { id: 'chocolate',  name: 'Milk Chocolate',    nameRo: 'Ciocolată cu Lapte',  category: 'snacks',    icon: '🍫', price: '4.49 LEI' },
  { id: 'chips',      name: 'Crunchy Chips',     nameRo: 'Chipsuri Cartofi',    category: 'snacks',    icon: '🍿', price: '6.29 LEI' },
  { id: 'soda',       name: 'Fizzy Soda 2L',     nameRo: 'Suc Carbogazificat',  category: 'snacks',    icon: '🥤', price: '7.99 LEI' },

  { id: 'soap',       name: 'Clean Soap',        nameRo: 'Săpun Lichid',        category: 'household', icon: '🧼', price: '5.49 LEI' },
  { id: 'detergent',  name: 'Bio Detergent',     nameRo: 'Detergent Automat',   category: 'household', icon: '🧴', price: '29.99 LEI' },
  { id: 'paper',      name: 'Towel Roll 4x',     nameRo: 'Hârtie Prosop',       category: 'household', icon: '🧻', price: '11.99 LEI' },
];

export const PRODUCT_MAP = Object.fromEntries(PRODUCTS.map((p) => [p.id, p]));

export function getProduct(id) {
  return PRODUCT_MAP[id] || null;
}

export function idsForCats(cats) {
  return PRODUCTS.filter((p) => cats.includes(p.category)).map((p) => p.id);
}

export const LEFT_WALL_CATS = ['bakery', 'produce', 'dairy'];
export const RIGHT_WALL_CATS = ['meat', 'snacks', 'household'];
