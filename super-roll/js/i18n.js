export const DICT = {
  en: {
    gameTitle: 'Super Roll',
    subtitle: 'Momentum Rolling-Ball Adventure • 20 Levels',
    chooseSkin: 'Choose Hero Ball',
    chooseLevel: 'Choose Level',
    backToHub: 'Ohana Arcade',
    mute: 'Mute audio',
    unmute: 'Unmute audio',
    pause: 'Pause',
    resume: 'Resume',
    restart: 'Restart',
    nextLevel: 'Next Level →',
    mainMenu: 'Menu',
    lvlLabel: 'LVL {n}',
    ringsLabel: 'Rings',
    timeLabel: 'Time',
    bestLabel: 'Best',
    checkpointCallout: 'CHECKPOINT!',
    comboCallout: 'COMBO ×{n}!',
    goldRingCallout: 'GOLD RING ×3!',
    boostCallout: 'BOOST!',
    dashCallout: 'DASH!',
    respawnCallout: 'RESPAWNING...',
    levelDoneTitle: 'Level Complete!',
    champTitle: '🏆 Rolling Champion!',
    champSub: 'You rolled through all 20 Ohana worlds!',
    pausedTitle: 'Paused',
    pausedSub: 'Catch your breath before the next leap.',
    controlsTip: 'A/D or ◀▶ Roll • Space/W/▲ Jump & Double-Jump • Shift/S Spin-Dash • R Restart',
    lockedHint: 'Clear the previous level first!',
    world_hawaii: 'Hawaii Hills',
    world_beach: 'Sunny Beach',
    world_alien: "Jumba's Planet",
    world_sunset: 'Sunset Cliffs',
    world_space: 'Deep Space',
    skin_stitch: 'Stitch',
    skin_angel: 'Angel',
    skin_reuben: 'Reuben',
    skin_leroy: 'Leroy',
    touchJump: 'Jump',
    touchDash: 'Dash',
  },
  ro: {
    gameTitle: 'Super Rostogol',
    subtitle: 'Aventură cu Bilă și Viteză • 20 Nivele',
    chooseSkin: 'Alege Bila Eroului',
    chooseLevel: 'Alege Nivelul',
    backToHub: 'Ohana Arcade',
    mute: 'Oprește sunetul',
    unmute: 'Pornește sunetul',
    pause: 'Pauză',
    resume: 'Continuă',
    restart: 'Reîncepe',
    nextLevel: 'Următorul →',
    mainMenu: 'Meniu',
    lvlLabel: 'NIV {n}',
    ringsLabel: 'Cercuri',
    timeLabel: 'Timp',
    bestLabel: 'Record',
    checkpointCallout: 'CHECKPOINT!',
    comboCallout: 'COMBO ×{n}!',
    goldRingCallout: 'CERC DE AUR ×3!',
    boostCallout: 'TURBO!',
    dashCallout: 'DASH!',
    respawnCallout: 'REÎNVIERE...',
    levelDoneTitle: 'Nivel Terminat!',
    champTitle: '🏆 Campionul Bilei!',
    champSub: 'Ai trecut prin toate cele 20 de lumi Ohana!',
    pausedTitle: 'Pauză',
    pausedSub: 'Ia o pauză înainte de următorul salt.',
    controlsTip: 'A/D sau ◀▶ Rulează • Space/W/▲ Salt & Dublu-Salt • Shift/S Spin-Dash • R Reia',
    lockedHint: 'Termină nivelul anterior!',
    world_hawaii: 'Dealurile Hawaii',
    world_beach: 'Plaja Însorită',
    world_alien: 'Planeta lui Jumba',
    world_sunset: 'Stâncile la Apus',
    world_space: 'Spațiul Adânc',
    skin_stitch: 'Stitch',
    skin_angel: 'Angel',
    skin_reuben: 'Reuben',
    skin_leroy: 'Leroy',
    touchJump: 'Salt',
    touchDash: 'Dash',
  },
};

let currentLang = 'en';
try {
  const s = localStorage.getItem('ohanaLang');
  if (s === 'ro' || s === 'en') currentLang = s;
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
  if (vars) for (const [k, v] of Object.entries(vars)) str = str.replaceAll(`{${k}}`, String(v));
  return str;
}
