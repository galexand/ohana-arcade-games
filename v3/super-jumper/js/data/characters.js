// 2 Playable Heroes (Stitch & Lilo) + 6 Collectible Ohana Friends with passive powers.

export const HEROES = {
  stitch: {
    id: 'stitch',
    speed: 255,
    jumpVy: -520,
    gravity: 1320,
    laserSpeed: 540,
    laserRange: 0.72,
    fur: '#2563eb',
    furLight: '#93c5fd',
    earInner: '#f472b6',
    accent: '#38bdf8',
  },
  lilo: {
    id: 'lilo',
    speed: 235,
    jumpVy: -545,
    gravity: 1200,
    laserSpeed: 580,
    laserRange: 0.92,
    skin: '#c68652',
    hair: '#1f1b18',
    dress: '#e11d48',
    accent: '#fb7185',
  },
};

export const FRIENDS = [
  { id: 'lilo',     code: 'L', color: '#fb7185', icon: '🌺', buff: 'speed' },
  { id: 'nani',     code: 'N', color: '#f97316', icon: '❤️', buff: 'maxHeart' },
  { id: 'david',    code: 'D', color: '#38bdf8', icon: '🏄', buff: 'jump' },
  { id: 'pleakley', code: 'K', color: '#4ade80', icon: '🧲', buff: 'magnet' },
  { id: 'angel',    code: 'A', color: '#f472b6', icon: '💕', buff: 'heal' },
  { id: 'jumba',    code: 'J', color: '#a855f7', icon: '🛡️', buff: 'shield' },
];

export const FRIEND_BY_CODE = Object.fromEntries(FRIENDS.map(f => [f.code, f]));
export const FRIEND_BY_ID = Object.fromEntries(FRIENDS.map(f => [f.id, f]));
