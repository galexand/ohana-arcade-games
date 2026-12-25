// Bilingual EN / RO dictionary for Super Jumper 2 synced with localStorage.ohanaLang.

let lang = 'en';
try {
  lang = localStorage.getItem('ohanaLang') === 'ro' ? 'ro' : 'en';
} catch (e) {}

const listeners = new Set();

export const TEXT = {
  en: {
    gameTitle: 'SUPER JUMPER',
    gamesLink: '← Games',
    badgeSub: '12 Worlds • Stitch & Lilo • 6 Friends • 3 Bosses',
    titleSub: 'The ultimate Hawaiian platform adventure! Team up with Ohana friends, fly the Galactic Spacecraft, blast villains with the Plasma Pistol, and win the Golden Medal!',
    modeStitch: 'Play as Stitch',
    modeStitchDesc: 'Agile blue hero! Fast run, crisp double-jump & powerful spin-stomp.',
    modeLilo: 'Play as Lilo',
    modeLiloDesc: 'Floaty high jump, longer plasma shots & tropical hibiscus boost!',
    mode2p: '2P Co-Op',
    mode2pDesc: 'Stitch + Lilo together on one keyboard with smart catch-up camera!',
    leaderboardBtn: '🏆 High Scores',
    selectWorldTitle: 'Choose World',
    backBtn: 'Back',
    closeBtn: 'Close',
    resumeBtn: 'Resume',
    restartBtn: 'Restart',
    menuBtn: 'Main Menu',
    nextWorldBtn: 'Next World',
    worldLabel: 'WORLD {n}',
    controlsHelp: 'P1: Arrows move/jump, Space jump, F/Enter fire · P2: WASD move/jump, LShift/G fire · P pause · N world map',
    // Heroes
    hero_stitch: 'Stitch',
    hero_lilo: 'Lilo',
    // 6 Ohana Friends
    friend_lilo: 'Lilo',
    friend_nani: 'Nani',
    friend_david: 'David',
    friend_pleakley: 'Pleakley',
    friend_angel: 'Angel',
    friend_jumba: 'Jumba',
    friendBuff_lilo: 'Speed+',
    friendBuff_nani: '+1 Heart',
    friendBuff_david: 'Jump+',
    friendBuff_pleakley: 'Magnet',
    friendBuff_angel: 'Heal!',
    friendBuff_jumba: 'Shield',
    // 12 Worlds
    world_0: 'Kokaua Town',
    world_1: "Lilo's Backyard",
    world_2: 'Hawaiian Reef',
    world_3: 'Sunny Shoreline',
    world_4: 'Pier Playground',
    world_5: 'Beach Bluffs',
    world_6: "Babyfier's Trail",
    world_7: "Amnesio's Ruins",
    world_8: "Sample's Crater",
    world_9: "Fibber's Wasteland",
    world_10: "Lilo's House",
    world_11: "Stitch's School",
    // Bosses
    boss_gantu: 'Gantu Battle Cruiser',
    boss_hamster: 'Dr. Hämsterviel Mech',
    boss_leroy: 'Leroy & Gantu Finale',
    // Popups & Ceremonies
    checkpointMsg: 'CHECKPOINT!',
    pistolMsg: 'PLASMA PISTOL!',
    shipMsg: 'SPACECRAFT READY!',
    paniniMsg: 'PANINI! +1♥',
    iceCreamMsg: 'ICE CREAM! +150',
    amnesioMsg: 'Amnesio! Dizzy!',
    sampleMsg: 'Sample! Hyper Speed!',
    dupeMsg: 'Dupe! Half Power!',
    mertleMsg: 'Mertle! Nap Time!',
    fibberMsg: 'Fibber! -2 Hearts!',
    babyfierMsg: 'Babyfier! Mini!',
    reviveMsg: 'PARTNER REVIVED!',
    comboMsg: '5x COMBO! +1♥',
    totalStarsLabel: 'Stars',
    p1Tag: 'P1',
    p2Tag: 'P2',
    bossIncoming: 'BOSS FIGHT!',
    pauseTitle: 'Paused',
    worldClearTitle: 'World Clear!',
    victoryTitle: 'Golden Medal Ceremony!',
    victorySub: 'The Grand Councilwoman honors Lilo & Stitch across all 12 worlds!',
    gameOverTitle: 'Game Over',
    scoreLabel: 'Score',
    coinsLabel: 'Coins',
    starsLabel: 'Stars',
    saveScoreTitle: 'New High Score!',
    enterNamePlaceholder: 'Your name',
    saveBtn: 'Save',
    noScores: 'No scores yet — be the first!',
    touchJump: 'JUMP',
    touchDown: 'DOWN',
    touchFire: 'FIRE',
  },
  ro: {
    gameTitle: 'SUPER JUMPER',
    gamesLink: '← Jocuri',
    badgeSub: '12 Lumi • Stitch & Lilo • 6 Prieteni • 3 Boși',
    titleSub: 'Aventura supremă de platforme din Hawaii! Fă echipă cu prietenii Ohana, pilotează Nava Spațială, trage cu Pistolul Plasma și câștigă Medalia de Aur!',
    modeStitch: 'Joacă cu Stitch',
    modeStitchDesc: 'Erou albastru agil! Alergare rapidă, dublu-salt și izbitură puternică.',
    modeLilo: 'Joacă cu Lilo',
    modeLiloDesc: 'Salt înalt și plutitor, pistol cu rază lungă și boost de hibiscus!',
    mode2p: 'Co-Op 2J',
    mode2pDesc: 'Stitch + Lilo împreună pe aceeași tastatură cu cameră inteligentă!',
    leaderboardBtn: '🏆 Clasament',
    selectWorldTitle: 'Alege Lumea',
    backBtn: 'Înapoi',
    closeBtn: 'Închide',
    resumeBtn: 'Continuă',
    restartBtn: 'Reîncepe',
    menuBtn: 'Meniu Principal',
    nextWorldBtn: 'Lumea Următoare',
    worldLabel: 'LUMEA {n}',
    controlsHelp: 'J1: Săgeți mișcare/salt, Spațiu salt, F/Enter foc · J2: WASD, LShift/G foc · P pauză · N harta lumilor',
    // Heroes
    hero_stitch: 'Stitch',
    hero_lilo: 'Lilo',
    // 6 Ohana Friends
    friend_lilo: 'Lilo',
    friend_nani: 'Nani',
    friend_david: 'David',
    friend_pleakley: 'Pleakley',
    friend_angel: 'Angel',
    friend_jumba: 'Jumba',
    friendBuff_lilo: 'Viteză+',
    friendBuff_nani: '+1 Inimă',
    friendBuff_david: 'Salt+',
    friendBuff_pleakley: 'Magnet',
    friendBuff_angel: 'Vindecare!',
    friendBuff_jumba: 'Scut',
    // 12 Worlds
    world_0: 'Orașul Kokaua',
    world_1: 'Curtea lui Lilo',
    world_2: 'Reciful din Hawaii',
    world_3: 'Țărmul Însorit',
    world_4: 'Debarcaderul',
    world_5: 'Faleza Plajei',
    world_6: 'Cărarea lui Babyfier',
    world_7: 'Ruinele lui Amnesio',
    world_8: 'Craterul lui Sample',
    world_9: 'Pustiul lui Fibber',
    world_10: 'Casa lui Lilo',
    world_11: 'Școala lui Stitch',
    // Bosses
    boss_gantu: 'Crucișătorul lui Gantu',
    boss_hamster: 'Mech-ul lui Hämsterviel',
    boss_leroy: 'Finalul Leroy & Gantu',
    // Popups & Ceremonies
    checkpointMsg: 'CHECKPOINT!',
    pistolMsg: 'PISTOL PLASMA!',
    shipMsg: 'NAVĂ SPAȚIALĂ!',
    paniniMsg: 'PANINI! +1♥',
    iceCreamMsg: 'ÎNGHEȚATĂ! +150',
    amnesioMsg: 'Amnesio! Amețit!',
    sampleMsg: 'Sample! Hiper-Viteză!',
    dupeMsg: 'Dupe! Putere Înjumătățită!',
    mertleMsg: 'Mertle! Pui de somn!',
    fibberMsg: 'Fibber! -2 Inimi!',
    babyfierMsg: 'Babyfier! Mini!',
    reviveMsg: 'PARTENER SALVAT!',
    comboMsg: 'COMBO 5x! +1♥',
    totalStarsLabel: 'Stele',
    p1Tag: 'J1',
    p2Tag: 'J2',
    bossIncoming: 'LUPTĂ CU BOȘUL!',
    pauseTitle: 'Pauză',
    worldClearTitle: 'Lume Terminată!',
    victoryTitle: 'Ceremonia Medaliei de Aur!',
    victorySub: 'Marea Consilieră îi onorează pe Lilo & Stitch prin toate cele 12 lumi!',
    gameOverTitle: 'Joc Terminat',
    scoreLabel: 'Scor',
    coinsLabel: 'Monede',
    starsLabel: 'Stele',
    saveScoreTitle: 'Record Nou!',
    enterNamePlaceholder: 'Numele tău',
    saveBtn: 'Salvează',
    noScores: 'Niciun scor încă — fii primul!',
    touchJump: 'SALT',
    touchDown: 'JOS',
    touchFire: 'FOC',
  },
};

export function getLang() {
  return lang;
}

export function setLang(next) {
  const clean = next === 'ro' ? 'ro' : 'en';
  if (clean === lang) return;
  lang = clean;
  try { localStorage.setItem('ohanaLang', lang); } catch (e) {}
  listeners.forEach(fn => fn(lang));
}

export function onLangChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function tr(key, vars = null) {
  const dict = TEXT[lang] || TEXT.en;
  let val = dict[key];
  if (val === undefined) val = TEXT.en[key];
  if (val === undefined) return key;
  if (typeof val === 'string' && vars) {
    for (const [k, v] of Object.entries(vars)) {
      val = val.replaceAll(`{${k}}`, String(v));
    }
  }
  return val;
}
