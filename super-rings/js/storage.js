const UNLOCK_KEY = 'superRingsUnlocked';
const SKIN_KEY = 'superRingsSkin';
const SKIN_UNLOCK_KEY = 'superRingsSkinsUnlocked';
const PREFS_KEY = 'superRingsPrefs';

export function getUnlocked() {
  try {
    const n = parseInt(localStorage.getItem(UNLOCK_KEY) || '1', 10) || 1;
    return Math.max(1, Math.min(20, n));
  } catch {
    return 1;
  }
}

export function setUnlocked(n) {
  try {
    const next = Math.max(1, Math.min(20, n));
    if (next > getUnlocked()) localStorage.setItem(UNLOCK_KEY, String(next));
  } catch {
    // ignore
  }
}

export function getStars(n) {
  try {
    return Math.max(0, Math.min(3, parseInt(localStorage.getItem(`superRingsStars${n}`) || '0', 10) || 0));
  } catch {
    return 0;
  }
}

export function setStars(n, stars) {
  try {
    if (stars > getStars(n)) localStorage.setItem(`superRingsStars${n}`, String(stars));
  } catch {
    // ignore
  }
}

export function getBestTime(n) {
  try {
    const v = parseFloat(localStorage.getItem(`superRingsBestTime${n}`) || '0');
    return Number.isFinite(v) && v > 0 ? v : 0;
  } catch {
    return 0;
  }
}

export function setBestTime(n, sec) {
  try {
    const prev = getBestTime(n);
    if (sec > 0 && (prev === 0 || sec < prev)) {
      localStorage.setItem(`superRingsBestTime${n}`, sec.toFixed(2));
    }
  } catch {
    // ignore
  }
}

export function getEquippedSkin() {
  try {
    return localStorage.getItem(SKIN_KEY) || 'classic';
  } catch {
    return 'classic';
  }
}

export function setEquippedSkin(id) {
  try {
    localStorage.setItem(SKIN_KEY, id);
  } catch {
    // ignore
  }
}

export function getUnlockedSkins() {
  try {
    const raw = localStorage.getItem(SKIN_UNLOCK_KEY);
    if (!raw) return ['classic'];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length ? parsed : ['classic'];
  } catch {
    return ['classic'];
  }
}

export function syncSkinUnlocks(skins) {
  const unlockedLevel = getUnlocked();
  const have = getUnlockedSkins().slice();
  let changed = false;
  for (const s of skins) {
    if (s.unlockLevel <= unlockedLevel && !have.includes(s.id)) {
      have.push(s.id);
      changed = true;
    }
  }
  if (changed) {
    try {
      localStorage.setItem(SKIN_UNLOCK_KEY, JSON.stringify(have));
    } catch {
      // ignore
    }
  }
  return have;
}

export function recordLevelWin(levelNum, stars, timeSec, skins) {
  const before = syncSkinUnlocks(skins);
  setStars(levelNum, stars);
  setBestTime(levelNum, timeSec);
  if (levelNum < 20 && levelNum >= getUnlocked()) {
    setUnlocked(levelNum + 1);
  }
  const after = syncSkinUnlocks(skins);
  const newSkin = skins.find((s) => !before.includes(s.id) && after.includes(s.id)) || null;
  return { unlockedSkins: after, newSkinId: newSkin ? newSkin.id : null };
}

export function loadPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { muted: false };
    const p = JSON.parse(raw);
    return { muted: Boolean(p.muted) };
  } catch {
    return { muted: false };
  }
}

export function savePrefs(partial) {
  const merged = { ...loadPrefs(), ...partial };
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(merged));
  } catch {
    // ignore
  }
  return merged;
}
