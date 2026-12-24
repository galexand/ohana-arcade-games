// 3 distinct playable rabbits with unique movement physics & signature abilities.

export const CHARACTERS = [
  {
    id: 'jazz',
    color: '#22c55e',
    belly: '#86efac',
    bandana: '#ef4444',
    speed: 360,
    turboSpeed: 490,
    jumpVy: -640,
    airSpecial: 'helicopter', // hold Jump mid-air to glide slowly
    groundSpecial: 'uppercut', // Down + Jump launches straight up smashing ceilings/enemies
  },
  {
    id: 'spaz',
    color: '#ef4444',
    belly: '#fca5a5',
    bandana: '#06b6d4',
    speed: 385,
    turboSpeed: 515,
    jumpVy: -610,
    airSpecial: 'doubleJump', // crisp second jump mid-air
    groundSpecial: 'karateKick', // Down + Jump horizontal flying dash
  },
  {
    id: 'lori',
    color: '#f59e0b',
    belly: '#fef08a',
    bandana: '#2563eb',
    speed: 370,
    turboSpeed: 500,
    jumpVy: -675,
    airSpecial: 'highJump', // naturally highest jump + lighter gravity
    groundSpecial: 'spinKick', // Down + Jump rising whirlwind kick
  },
];

export function getCharacter(id) {
  return CHARACTERS.find(c => c.id === id) || CHARACTERS[0];
}
