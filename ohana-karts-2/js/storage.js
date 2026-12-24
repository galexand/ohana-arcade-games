// LocalStorage persistence for best times, cup trophies, and preferences.

const BESTS_KEY = 'ohanaKarts2Bests';
const CUPS_KEY = 'ohanaKarts2Cups';
const AUTO_ACCEL_KEY = 'ohanaKarts2AutoAccel';

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}

function writeJSON(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch (e) {}
}

export function getBestTime(trackId, cc) {
  const data = readJSON(BESTS_KEY, {});
  const rec = data[`${trackId}_${cc}`];
  return rec && typeof rec.total === 'number' ? rec : null;
}

export function saveRaceRecord(trackId, cc, totalSec, bestLapSec) {
  const data = readJSON(BESTS_KEY, {});
  const k = `${trackId}_${cc}`;
  const prev = data[k];
  const isNewTotal = !prev || totalSec < prev.total;
  const nextBestLap = prev && typeof prev.bestLap === 'number'
    ? Math.min(prev.bestLap, bestLapSec || prev.bestLap)
    : bestLapSec;
  if (isNewTotal || !prev || (bestLapSec && bestLapSec < (prev.bestLap || Infinity))) {
    data[k] = {
      total: isNewTotal ? totalSec : prev.total,
      bestLap: nextBestLap,
    };
    writeJSON(BESTS_KEY, data);
  }
  return isNewTotal;
}

export function getCupTrophy(cupId, cc) {
  const data = readJSON(CUPS_KEY, {});
  return data[`${cupId}_${cc}`] || null; // 'gold' | 'silver' | 'bronze' | null
}

const RANK = { bronze: 1, silver: 2, gold: 3 };
export function saveCupTrophy(cupId, cc, medal) {
  if (!medal) return;
  const data = readJSON(CUPS_KEY, {});
  const k = `${cupId}_${cc}`;
  const prev = data[k];
  if (!prev || (RANK[medal] || 0) > (RANK[prev] || 0)) {
    data[k] = medal;
    writeJSON(CUPS_KEY, data);
  }
}

export function loadAutoAccel(defaultVal = true) {
  try {
    const raw = localStorage.getItem(AUTO_ACCEL_KEY);
    if (raw === null) return defaultVal;
    return raw === '1';
  } catch (e) {
    return defaultVal;
  }
}

export function saveAutoAccel(enabled) {
  try {
    localStorage.setItem(AUTO_ACCEL_KEY, enabled ? '1' : '0');
  } catch (e) {}
}

export function formatTime(sec) {
  if (typeof sec !== 'number' || !isFinite(sec) || sec < 0) return '--:--.--';
  const totalMs = Math.round(sec * 1000);
  const mins = Math.floor(totalMs / 60000);
  const rem = totalMs % 60000;
  const s = Math.floor(rem / 1000);
  const cs = Math.floor((rem % 1000) / 10);
  return `${mins}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}
