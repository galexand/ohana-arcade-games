export const DICT = {
  en: {
    gameTitle: 'Goals',
    subtitle: '3D Beach Stadium Penalty Shootout',
    modeCampaign: '🏆 12 Stadiums',
    modeEndless: '🔥 Endless Shootout',
    pickStadium: 'Choose Stadium',
    startEndless: 'Start Endless (3 Lives)',
    leaderboard: 'Top Scores',
    backToHub: 'Ohana Arcade',
    mute: 'Mute audio',
    unmute: 'Unmute audio',
    pause: 'Pause',
    resume: 'Resume',
    restart: 'Retry',
    nextLevel: 'Next Stadium →',
    mainMenu: 'Menu',
    close: 'Close',
    saveScore: 'Save Score',
    saved: 'Saved!',
    emptyLb: 'No scores yet — bend one top bins!',
    namePlaceholder: 'Your name (e.g. Lilo)',
    levelLabel: 'LVL {n}',
    endlessLabel: 'ENDLESS',
    windLabel: 'WIND {dir} {spd}',
    goalCallout: 'GOOOL!!',
    topBinsCallout: 'TOP BINS! +150',
    postInCallout: 'POST & IN!',
    savedCallout: 'SAVED!',
    wallCallout: 'BLOCKED!',
    postCallout: 'CROSSBAR / POST!',
    wideCallout: 'WIDE!',
    overCallout: 'OVER!',
    shortCallout: 'TOO WEAK!',
    streakCallout: 'STREAK ×{n}!',
    curveOn: 'CURVE {dir}',
    aimHint: 'Drag from ball & bend to curve • Keys: ◀▶ ▲▼ • Q/E Curve • Space Shoot',
    levelClearTitle: 'Stadium Cleared!',
    champTitle: '🏆 Golden Boot Champion!',
    champSub: 'All 12 Beach, Sunset & Night stadiums conquered!',
    failedTitle: 'Out of Shots!',
    failedSub: 'Aim for the corners or bend it around the wall!',
    endlessOverTitle: 'Shootout Over!',
    scoreLabel: 'Score',
    goalsLabel: 'Goals',
    endlessBestLabel: 'Best Endless',
    pausedTitle: 'Paused',
    pausedSub: 'Study the wind flag before your next strike.',
    lockedHint: 'Clear the previous stadium first!',
    theme_0: 'DAY',
    theme_1: 'SUNSET',
    theme_2: 'NIGHT',
  },
  ro: {
    gameTitle: 'Goluri',
    subtitle: 'Șuturi la Poartă 3D pe Plajă',
    modeCampaign: '🏆 12 Stadioane',
    modeEndless: '🔥 Serie Infinită',
    pickStadium: 'Alege Stadionul',
    startEndless: 'Pornește (3 Vieți)',
    leaderboard: 'Top Scoruri',
    backToHub: 'Ohana Arcade',
    mute: 'Oprește sunetul',
    unmute: 'Pornește sunetul',
    pause: 'Pauză',
    resume: 'Continuă',
    restart: 'Reîncearcă',
    nextLevel: 'Următorul →',
    mainMenu: 'Meniu',
    close: 'Închide',
    saveScore: 'Salvează Scorul',
    saved: 'Salvat!',
    emptyLb: 'Niciun scor încă — trimite una la vinclu!',
    namePlaceholder: 'Numele tău (ex. Lilo)',
    levelLabel: 'NIV {n}',
    endlessLabel: 'INFINIT',
    windLabel: 'VÂNT {dir} {spd}',
    goalCallout: 'GOOOL!!',
    topBinsCallout: 'VINCLU! +150',
    postInCallout: 'BARĂ-GOL!',
    savedCallout: 'APĂRAT!',
    wallCallout: 'BLOCAT!',
    postCallout: 'BARĂ!',
    wideCallout: 'PE LÂNGĂ!',
    overCallout: 'PESTE BARĂ!',
    shortCallout: 'PREA SLAB!',
    streakCallout: 'SERIE ×{n}!',
    curveOn: 'EFECT {dir}',
    aimHint: 'Trage și curbează pentru efect • Taste: ◀▶ ▲▼ • Q/E Efect • Space Șut',
    levelClearTitle: 'Stadion Cucerit!',
    champTitle: '🏆 Campion Gheata de Aur!',
    champSub: 'Toate cele 12 stadioane de Zi, Apus și Noapte cucerite!',
    failedTitle: 'Fără Șuturi!',
    failedSub: 'Țintește colțurile sau dă efect pe lângă zid!',
    endlessOverTitle: 'Serie Încheiată!',
    scoreLabel: 'Scor',
    goalsLabel: 'Goluri',
    endlessBestLabel: 'Record Infinit',
    pausedTitle: 'Pauză',
    pausedSub: 'Verifică steagul de vânt înainte de șut.',
    lockedHint: 'Termină stadionul anterior!',
    theme_0: 'ZI',
    theme_1: 'APUS',
    theme_2: 'NOAPTE',
  },
};

let currentLang = 'en';
try {
  const saved = localStorage.getItem('ohanaLang');
  if (saved === 'ro' || saved === 'en') currentLang = saved;
} catch {}

export function getLang() { return currentLang; }
export function setLang(lang) {
  currentLang = lang === 'ro' ? 'ro' : 'en';
  try { localStorage.setItem('ohanaLang', currentLang); } catch {}
  return currentLang;
}
export function t(key, vars = null) {
  const pack = DICT[currentLang] || DICT.en;
  let str = pack[key] ?? DICT.en[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) str = str.replaceAll(`{${k}}`, String(v));
  }
  return str;
}
