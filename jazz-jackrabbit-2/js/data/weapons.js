// 6 switchable weapons (Blaster, Bouncer, Freezer, RF Missiles, Toaster, Seeker).

export const WEAPONS = [
  { id: 'blaster', slot: 1, icon: '⚡', infinite: true,  pickupAmmo: 0,  cooldown: 0.14, speed: 760, dmg: 1.0, color: '#fde047' },
  { id: 'bouncer', slot: 2, icon: '🟢', infinite: false, pickupAmmo: 18, cooldown: 0.22, speed: 620, dmg: 1.5, color: '#2dd4bf' },
  { id: 'freezer', slot: 3, icon: '❄️', infinite: false, pickupAmmo: 14, cooldown: 0.28, speed: 690, dmg: 0.8, color: '#7dd3fc' },
  { id: 'rf',      slot: 4, icon: '🚀', infinite: false, pickupAmmo: 10, cooldown: 0.34, speed: 580, dmg: 2.5, color: '#fb923c' },
  { id: 'toaster', slot: 5, icon: '🔥', infinite: false, pickupAmmo: 16, cooldown: 0.18, speed: 520, dmg: 2.0, color: '#f97316' },
  { id: 'seeker',  slot: 6, icon: '🎯', infinite: false, pickupAmmo: 10, cooldown: 0.32, speed: 540, dmg: 2.2, color: '#c084fc' },
];

export const WEAPON_MAP = Object.fromEntries(WEAPONS.map(w => [w.id, w]));

export function getWeaponDef(id) {
  return WEAPON_MAP[id] || WEAPONS[0];
}
