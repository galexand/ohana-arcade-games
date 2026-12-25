export const BEST_KEY = 'whackHamBest';
export const META_KEY = 'whackHamMeta';

export function loadBest() {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    const n = parseInt(raw || '0', 10);
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

export function saveBest(score) {
  const prev = loadBest();
  const safe = Math.max(0, Math.floor(score || 0));
  if (safe > prev) {
    try {
      localStorage.setItem(BEST_KEY, String(safe));
    } catch {
      // ignore storage errors
    }
    return safe;
  }
  return prev;
}

export function loadMeta() {
  try {
    const raw = localStorage.getItem(META_KEY);
    if (!raw) return { endlessBest: 0, muted: false };
    const parsed = JSON.parse(raw);
    return {
      endlessBest: Number.isFinite(parsed?.endlessBest) ? Math.max(0, Math.floor(parsed.endlessBest)) : 0,
      muted: Boolean(parsed?.muted),
    };
  } catch {
    return { endlessBest: 0, muted: false };
  }
}

export function saveMeta(partial) {
  const next = { ...loadMeta(), ...partial };
  try {
    localStorage.setItem(META_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}
