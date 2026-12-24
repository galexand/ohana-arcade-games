// Serialization, Auto-Save, 3 Manual Save Slots & Campaign progress persistence.

const AUTO_SAVE_KEY = 'heroesEarthAutoSave';
const SLOT_KEY = (n) => `heroesEarthSlot_${n}`;
const CAMPAIGN_KEY = 'heroesEarthCampaign';

function encodeFogLayer(grid) {
  return grid.map(row => {
    let s = '';
    for (let i = 0; i < row.length; i++) s += row[i] ? '1' : '0';
    return s;
  });
}

function decodeFogLayer(rows, w, h) {
  const out = Array.from({ length: h }, (_, y) => {
    const arr = new Uint8Array(w);
    const s = rows && rows[y] ? rows[y] : '';
    for (let x = 0; x < w && x < s.length; x++) {
      arr[x] = s[x] === '1' ? 1 : 0;
    }
    return arr;
  });
  return out;
}

export function serializeState(state) {
  const copy = {
    ...state,
    fog: state.fog.map(f => ({
      explored: encodeFogLayer(f.explored),
      visible: encodeFogLayer(f.visible),
    })),
    // Clear ephemeral path references if any contain cycles (none do, clean anyway)
    heroes: state.heroes.map(h => ({ ...h })),
  };
  return JSON.stringify(copy);
}

export function deserializeState(raw) {
  if (!raw) return null;
  const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
  if (!parsed || !parsed.map || !Array.isArray(parsed.players)) return null;
  const w = parsed.map.width;
  const h = parsed.map.height;
  parsed.fog = (parsed.fog || []).map(f => ({
    explored: decodeFogLayer(f.explored, w, h),
    visible: decodeFogLayer(f.visible, w, h),
  }));
  return parsed;
}

function makeMeta(state) {
  return {
    savedAt: Date.now(),
    mode: state.mode,
    scenarioId: state.scenarioId,
    day: state.day,
    week: state.week,
    month: state.month,
    factionId: state.players[state.activePlayerIndex]?.factionId || 'ohana',
    missionIndex: state.campaign ? state.campaign.missionIndex : null,
  };
}

export function saveAuto(state) {
  try {
    localStorage.setItem(AUTO_SAVE_KEY, JSON.stringify({ meta: makeMeta(state), data: serializeState(state) }));
    return true;
  } catch (e) {
    return false;
  }
}

export function hasAutoSave() {
  try {
    return Boolean(localStorage.getItem(AUTO_SAVE_KEY));
  } catch (e) {
    return false;
  }
}

export function getAutoSaveMeta() {
  try {
    const raw = localStorage.getItem(AUTO_SAVE_KEY);
    if (!raw) return null;
    return JSON.parse(raw).meta || null;
  } catch (e) {
    return null;
  }
}

export function loadAuto() {
  try {
    const raw = localStorage.getItem(AUTO_SAVE_KEY);
    if (!raw) return null;
    const envelope = JSON.parse(raw);
    return deserializeState(envelope.data);
  } catch (e) {
    return null;
  }
}

export function saveSlot(slot, state) {
  try {
    localStorage.setItem(SLOT_KEY(slot), JSON.stringify({ meta: makeMeta(state), data: serializeState(state) }));
    return true;
  } catch (e) {
    return false;
  }
}

export function loadSlot(slot) {
  try {
    const raw = localStorage.getItem(SLOT_KEY(slot));
    if (!raw) return null;
    const envelope = JSON.parse(raw);
    return deserializeState(envelope.data);
  } catch (e) {
    return null;
  }
}

export function deleteSlot(slot) {
  try {
    localStorage.removeItem(SLOT_KEY(slot));
    return true;
  } catch (e) {
    return false;
  }
}

export function listSaveSlots() {
  const out = [];
  for (let i = 1; i <= 3; i++) {
    let meta = null;
    try {
      const raw = localStorage.getItem(SLOT_KEY(i));
      if (raw) meta = JSON.parse(raw).meta || null;
    } catch (e) {}
    out.push({ slot: i, meta });
  }
  return out;
}

export function defaultCampaignProgress() {
  return {
    unlocked: [true, false, false, false, false, false],
    completed: [false, false, false, false, false, false],
    carryHero: null,
  };
}

export function loadCampaignProgress() {
  try {
    const raw = localStorage.getItem(CAMPAIGN_KEY);
    if (!raw) return defaultCampaignProgress();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.unlocked) || parsed.unlocked.length !== 6) return defaultCampaignProgress();
    return parsed;
  } catch (e) {
    return defaultCampaignProgress();
  }
}

export function saveCampaignProgress(cp) {
  try {
    localStorage.setItem(CAMPAIGN_KEY, JSON.stringify(cp));
    return true;
  } catch (e) {
    return false;
  }
}

export function resetCampaignProgress() {
  const fresh = defaultCampaignProgress();
  saveCampaignProgress(fresh);
  return fresh;
}
