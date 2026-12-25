export const DICT = {
  en: {
    gameTitle: 'Ohana Sumo',
    subtitle: 'Beach & Caldera Dohyō Brawler',
    modeDuel: '1P Duel',
    modeTournament: '🏆 Tournament',
    modeVersus: '👥 2P Versus',
    chooseFighter: 'Choose Fighter',
    chooseArena: 'Choose Arena',
    chooseDiff: 'AI Level',
    diffEasy: 'Easy',
    diffNormal: 'Normal',
    diffGrandmaster: 'Grandmaster',
    fightBtn: 'HAJIME! Fight',
    backToHub: 'Ohana Arcade',
    mute: 'Mute audio',
    unmute: 'Unmute audio',
    pause: 'Pause',
    resume: 'Resume',
    restart: 'Rematch',
    mainMenu: 'Main Menu',
    nextBout: 'Next Bout →',
    close: 'Close',
    hajime: 'HAJIME!',
    roundLabel: 'Round {n}',
    stageLabel: 'Stage {n}/3',
    tideWarning: 'Tide Rising!',
    drawText: 'TIE! Replay Round!',
    roundWinText: '{name} wins the round!',
    matchWinTitle: '🏆 {name} Wins!',
    tourneyWinTitle: '👑 Tournament Champion!',
    tourneyLostTitle: 'Eliminated!',
    finalScore: 'Final Score: {a} – {b}',
    wlRecord: '{w}W · {l}L',
    clashCallout: 'CLASH!',
    shoveCallout: 'SHOVE!',
    dodgeCallout: 'DODGE!',
    megaCallout: 'MEGA WEIGHT!',
    turboCallout: 'TURBO!',
    sandwichCallout: 'SNACK WAVE!',
    ventCallout: 'ERUPTION!',
    outCallout: 'RING OUT!',
    pausedTitle: 'Paused',
    pausedSub: 'Catch your breath before the next shove.',
    controls1p: 'WASD / Arrows move • Tap Space: Shove • Hold Space: Charge Dash • Shift: Dodge',
    controls2p: 'P1: WASD + Space + Shift  |  P2: Arrows + Enter + /',
    touchPush: 'Push / Hold',
    touchDodge: 'Dodge',
    chargeLabel: 'Dash',
    dodgeLabel: 'Dodge',
    fighter_stitch_name: 'Stitch',
    fighter_stitch_tag: 'Balanced • 4 Arms',
    fighter_reuben_name: 'Reuben',
    fighter_reuben_tag: 'Heavy • Sandwich',
    fighter_angel_name: 'Angel',
    fighter_angel_tag: 'Fast • Sonic Dodge',
    fighter_gantu_name: 'Gantu',
    fighter_gantu_tag: 'Colossus • Power',
    arena_beach_name: 'Sunset Beach',
    arena_volcano_name: 'Volcano Caldera',
    arena_ice_name: 'Glacial Ice',
    arena_galactic_name: 'Galactic Pad',
    p1Label: 'P1',
    p2Label: 'P2',
    cpuLabel: 'CPU',
  },
  ro: {
    gameTitle: 'Sumo Ohana',
    subtitle: 'Lupte pe Plajă și în Vulcan',
    modeDuel: 'Duel 1J',
    modeTournament: '🏆 Turneu',
    modeVersus: '👥 2J Versus',
    chooseFighter: 'Alege Luptătorul',
    chooseArena: 'Alege Arena',
    chooseDiff: 'Nivel AI',
    diffEasy: 'Ușor',
    diffNormal: 'Normal',
    diffGrandmaster: 'Maestru',
    fightBtn: 'HAJIME! Luptă',
    backToHub: 'Ohana Arcade',
    mute: 'Oprește sunetul',
    unmute: 'Pornește sunetul',
    pause: 'Pauză',
    resume: 'Continuă',
    restart: 'Revanșă',
    mainMenu: 'Meniu Principal',
    nextBout: 'Următoarea Luptă →',
    close: 'Închide',
    hajime: 'HAJIME!',
    roundLabel: 'Runda {n}',
    stageLabel: 'Etapa {n}/3',
    tideWarning: 'Vine Valul!',
    drawText: 'EGALITATE! Se repetă!',
    roundWinText: '{name} câștigă runda!',
    matchWinTitle: '🏆 {name} Câștigă!',
    tourneyWinTitle: '👑 Campionul Turneului!',
    tourneyLostTitle: 'Eliminat!',
    finalScore: 'Scor Final: {a} – {b}',
    wlRecord: '{w}V · {l}Î',
    clashCallout: 'CIOCNIRE!',
    shoveCallout: 'ÎMPINGERE!',
    dodgeCallout: 'ESCHIVĂ!',
    megaCallout: 'GREUTATE MAX!',
    turboCallout: 'TURBO!',
    sandwichCallout: 'VAL SANDVIȘ!',
    ventCallout: 'ERUPȚIE!',
    outCallout: 'AFARĂ!',
    pausedTitle: 'Pauză',
    pausedSub: 'Trage-ți sufletul înainte de următorul atac.',
    controls1p: 'WASD / Săgeți mișcare • Apasă Space: Împinge • Ține Space: Dash • Shift: Eschivă',
    controls2p: 'J1: WASD + Space + Shift  |  J2: Săgeți + Enter + /',
    touchPush: 'Atac / Ține',
    touchDodge: 'Eschivă',
    chargeLabel: 'Dash',
    dodgeLabel: 'Eschivă',
    fighter_stitch_name: 'Stitch',
    fighter_stitch_tag: 'Echilibrat • 4 Brațe',
    fighter_reuben_name: 'Reuben',
    fighter_reuben_tag: 'Greu • Sandviș',
    fighter_angel_name: 'Angel',
    fighter_angel_tag: 'Rapid • Eschivă',
    fighter_gantu_name: 'Gantu',
    fighter_gantu_tag: 'Colos • Forță',
    arena_beach_name: 'Plaja la Apus',
    arena_volcano_name: 'Caldera Vulcan',
    arena_ice_name: 'Banchiza de Gheață',
    arena_galactic_name: 'Platforma Galactică',
    p1Label: 'J1',
    p2Label: 'J2',
    cpuLabel: 'AI',
  },
};

let currentLang = 'en';
try {
  const saved = localStorage.getItem('ohanaLang');
  if (saved === 'ro' || saved === 'en') currentLang = saved;
} catch {}

export function getLang() {
  return currentLang;
}

export function setLang(lang) {
  currentLang = lang === 'ro' ? 'ro' : 'en';
  try {
    localStorage.setItem('ohanaLang', currentLang);
  } catch {}
  return currentLang;
}

export function t(key, vars = null) {
  const pack = DICT[currentLang] || DICT.en;
  let str = pack[key] ?? DICT.en[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      str = str.replaceAll(`{${k}}`, String(v));
    }
  }
  return str;
}
