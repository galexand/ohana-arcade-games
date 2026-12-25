export const THEMES = {
  space: {
    id: 'space',
    labelKey: 'theme_space',
    sky: ['#06041a', '#16103d', '#2b1957'],
    platformFront: '#281d52',
    platformSide: '#1d143d',
    platformTop: '#4c3896',
    grid: 'rgba(125, 252, 255, 0.18)',
    line: '#7dfcff',
    accent: '#a78bfa',
    stars: true,
    sun: false,
    clouds: false,
  },
  sky: {
    id: 'sky',
    labelKey: 'theme_sky',
    sky: ['#1e5fa0', '#63b8e8', '#dcf4ff'],
    platformFront: '#24527a',
    platformSide: '#1b3e5e',
    platformTop: '#3b82c4',
    grid: 'rgba(255, 255, 255, 0.24)',
    line: '#ffffff',
    accent: '#facc15',
    stars: false,
    sun: true,
    clouds: true,
  },
  neon: {
    id: 'neon',
    labelKey: 'theme_neon',
    sky: ['#090616', '#1e0b36', '#330f4c'],
    platformFront: '#2d0f42',
    platformSide: '#1d092b',
    platformTop: '#561c78',
    grid: 'rgba(255, 47, 208, 0.28)',
    line: '#ff2fd0',
    accent: '#2fffe0',
    stars: true,
    sun: true,
    clouds: false,
  },
  sunset: {
    id: 'sunset',
    labelKey: 'theme_sunset',
    sky: ['#2f0d46', '#9b2c63', '#f49a56'],
    platformFront: '#531f3b',
    platformSide: '#3a1429',
    platformTop: '#8f3a60',
    grid: 'rgba(255, 210, 122, 0.24)',
    line: '#ffd27a',
    accent: '#fb923c',
    stars: false,
    sun: true,
    clouds: true,
  },
};

const ORDER = ['space', 'sky', 'neon', 'sunset'];

export function themeForLevel(n) {
  const id = ORDER[Math.floor((n - 1) / 5) % ORDER.length];
  return THEMES[id];
}
