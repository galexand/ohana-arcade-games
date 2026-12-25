// 4 playable anti-gravity starfighters with unique stats, perks, silhouettes, and liveries.

export const SHIPS = [
  {
    id: 'stitch',
    perkId: 'twin_blaster',
    speed: 90,
    handling: 88,
    maxShield: 100,
    fireRate: 0.22,
    hull: '#2563eb',
    wing: '#38bdf8',
    glow: '#60a5fa',
    accent: '#38bdf8',
  },
  {
    id: 'lilo',
    perkId: 'ohana_slip',
    speed: 86,
    handling: 94,
    maxShield: 100,
    fireRate: 0.2,
    hull: '#e11d48',
    wing: '#fde047',
    glow: '#fb7185',
    accent: '#fb7185',
  },
  {
    id: 'angel',
    perkId: 'siren_shield',
    speed: 88,
    handling: 96,
    maxShield: 90,
    fireRate: 0.18,
    hull: '#db2777',
    wing: '#f9a8d4',
    glow: '#f472b6',
    accent: '#f472b6',
  },
  {
    id: 'jumba',
    perkId: 'heavy_cannon',
    speed: 96,
    handling: 78,
    maxShield: 130,
    fireRate: 0.26,
    hull: '#6d28d9',
    wing: '#c4b5fd',
    glow: '#a855f7',
    accent: '#a78bfa',
  },
];

export const SHIP_MAP = Object.fromEntries(SHIPS.map(s => [s.id, s]));
export function getShip(id) { return SHIP_MAP[id] || SHIPS[0]; }
