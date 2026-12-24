// Bilingual EN / RO dictionary synced with localStorage.ohanaLang.

let lang = 'en';
try {
  lang = localStorage.getItem('ohanaLang') === 'ro' ? 'ro' : 'en';
} catch (e) {}

const listeners = new Set();

export const TEXT = {
  en: {
    gameTitle: 'JAZZ JACKRABBIT 2',
    gamesLink: '← Games',
    badgeSub: 'Re-Imagined • 3 Rabbits • 6 Worlds',
    titleSub: 'Turbo-charged 90s run-and-gun! Glide as Jazz, double-jump as Spaz, spin-kick as Lori, freeze enemies into ice blocks, and stop Devan Shell!',
    mode1p: '1P Adventure',
    mode1pDesc: 'Battle across 6 handcrafted multi-route worlds and defeat all 6 bosses!',
    mode2p: '2P Co-Op',
    mode2pDesc: 'Team up on one keyboard or iPad with smart zoom-to-fit camera & partner warp!',
    modeRush: '2P Gem Rush',
    modeRushDesc: '60-second competitive arena showdown! Freeze or bump your rival to steal gems!',
    leaderboardBtn: '🏆 Top Scores',
    selectTitle: 'Choose Hero & World',
    p1Label: 'Player 1',
    p2Label: 'Player 2',
    worldLabel: 'Choose World',
    startBtn: 'Start!',
    backBtn: 'Back',
    closeBtn: 'Close',
    resumeBtn: 'Resume',
    restartBtn: 'Restart',
    menuBtn: 'Main Menu',
    nextWorldBtn: 'Next World',
    controlsHelp: 'P1: Arrows move/jump, Down=Stomp/Drop, ./RShift/Enter/M fire, / switch weapon · P2: WASD, S=Stomp/Drop, F/Space/LShift fire, Q switch · P=Pause',
    // Characters
    char_jazz: 'Jazz',
    char_spaz: 'Spaz',
    char_lori: 'Lori',
    charAbility_jazz: 'Ear-Glide + Uppercut',
    charAbility_spaz: 'Double Jump + Karate Dash',
    charAbility_lori: 'High Jump + Spin-Kick',
    // Weapons
    wpn_blaster: 'Blaster',
    wpn_bouncer: 'Bouncer',
    wpn_freezer: 'Freezer',
    wpn_rf: 'RF Missiles',
    wpn_toaster: 'Toaster',
    wpn_seeker: 'Seeker',
    // Worlds
    world_carrotus: 'Carrotus Meadow',
    world_diamondus: 'Diamondus Caverns',
    world_tubeopolis: 'Tubeopolis City',
    world_jungleville: 'Jungleville Ruins',
    world_medivo: 'Medivo Frozen Keep',
    world_devan_fortress: 'Devan Fortress',
    // Bosses
    boss_roboTurtle: 'Robo-Turtle Mk.I',
    boss_crystalSpider: 'Crystal Arachno-Mech',
    boss_cyberSentinel: 'Cyber-Bouncer Sentinel',
    boss_tikiGolem: 'Ancient Tiki Golem',
    boss_frostBoss: 'Frost Knight Tortoise',
    boss_devanMecha: 'Devan Shell Mecha',
    // Gameplay / Popups
    sugarRush: 'SUGAR RUSH!',
    secretFound: 'SECRET!',
    checkpointMsg: 'CHECKPOINT!',
    bossIncoming: 'BOSS FIGHT!',
    pauseTitle: 'Paused',
    worldClearTitle: 'World Clear!',
    victoryTitle: 'You Saved Princess Eva!',
    victorySub: 'Devan Shell is defeated across all 6 worlds!',
    gameOverTitle: 'Game Over',
    rushOverTitle: 'Gem Rush Over!',
    rushWinner: '{name} Wins!',
    rushDraw: 'It’s a Tie!',
    scoreLabel: 'Score',
    gemsLabel: 'Gems',
    timeLabel: 'Time',
    starsLabel: 'Stars',
    saveScoreTitle: 'New High Score!',
    enterNamePlaceholder: 'Your name',
    saveBtn: 'Save',
    noScores: 'No scores yet — be the first!',
    phaseLabel: 'Phase {n}',
    infinite: '∞',
  },
  ro: {
    gameTitle: 'JAZZ JACKRABBIT 2',
    gamesLink: '← Jocuri',
    badgeSub: 'Re-imaginat • 3 Iepuri • 6 Lumi',
    titleSub: 'Acțiune retro la viteză maximă! Planează cu Jazz, sari dublu cu Spaz, rotește-te cu Lori, îngheață inamicii în blocuri de gheață și oprește-l pe Devan Shell!',
    mode1p: 'Aventură 1J',
    mode1pDesc: 'Luptă prin 6 lumi create manual cu rute multiple și învinge toți cei 6 boși!',
    mode2p: 'Co-Op 2J',
    mode2pDesc: 'Joacă în echipă pe aceeași tastatură sau iPad cu cameră inteligentă!',
    modeRush: 'Goana după Gemuri 2J',
    modeRushDesc: 'Arenă competitivă de 60 de secunde! Îngheață sau lovește rivalul pentru gemuri!',
    leaderboardBtn: '🏆 Clasament',
    selectTitle: 'Alege Eroul și Lumea',
    p1Label: 'Jucătorul 1',
    p2Label: 'Jucătorul 2',
    worldLabel: 'Alege Lumea',
    startBtn: 'Începe!',
    backBtn: 'Înapoi',
    closeBtn: 'Închide',
    resumeBtn: 'Continuă',
    restartBtn: 'Reîncepe',
    menuBtn: 'Meniu Principal',
    nextWorldBtn: 'Lumea Următoare',
    controlsHelp: 'J1: Săgeți, Jos=Izbitură, ./RShift/Enter/M foc, / armă · J2: WASD, S=Izbitură, F/Space/LShift foc, Q armă · P=Pauză',
    // Characters
    char_jazz: 'Jazz',
    char_spaz: 'Spaz',
    char_lori: 'Lori',
    charAbility_jazz: 'Planare + Uppercut',
    charAbility_spaz: 'Săritură Dublă + Dash Karate',
    charAbility_lori: 'Salt Înalt + Lovitură Rotită',
    // Weapons
    wpn_blaster: 'Blaster',
    wpn_bouncer: 'Bouncer',
    wpn_freezer: 'Înghețator',
    wpn_rf: 'Rachete RF',
    wpn_toaster: 'Aruncător Foc',
    wpn_seeker: 'Rachete Ghidate',
    // Worlds
    world_carrotus: 'Pajiștea Carrotus',
    world_diamondus: 'Peștera Diamondus',
    world_tubeopolis: 'Orașul Tubeopolis',
    world_jungleville: 'Ruinele Jungleville',
    world_medivo: 'Fortăreața Înghețată Medivo',
    world_devan_fortress: 'Fortăreața lui Devan',
    // Bosses
    boss_roboTurtle: 'Robo-Țestoasa Mk.I',
    boss_crystalSpider: 'Păianjenul de Cristal',
    boss_cyberSentinel: 'Santinela Cyber-Bouncer',
    boss_tikiGolem: 'Golemul Tiki Străvechi',
    boss_frostBoss: 'Cavalerul Țestoasă de Gheață',
    boss_devanMecha: 'Mecha lui Devan Shell',
    // Gameplay / Popups
    sugarRush: 'SUGAR RUSH!',
    secretFound: 'SECRET!',
    checkpointMsg: 'CHECKPOINT!',
    bossIncoming: 'LUPTĂ CU BOSUL!',
    pauseTitle: 'Pauză',
    worldClearTitle: 'Lume Terminată!',
    victoryTitle: 'Ai Salvat-o pe Prințesa Eva!',
    victorySub: 'Devan Shell a fost învins în toate cele 6 lumi!',
    gameOverTitle: 'Joc Terminat',
    rushOverTitle: 'Goana S-a Terminat!',
    rushWinner: '{name} Câștigă!',
    rushDraw: 'Egalitate!',
    scoreLabel: 'Scor',
    gemsLabel: 'Gemuri',
    timeLabel: 'Timp',
    starsLabel: 'Stele',
    saveScoreTitle: 'Record Nou!',
    enterNamePlaceholder: 'Numele tău',
    saveBtn: 'Salvează',
    noScores: 'Niciun scor încă — fii primul!',
    phaseLabel: 'Faza {n}',
    infinite: '∞',
  },
};

export function getLang() {
  return lang;
}

export function setLang(next) {
  const norm = next === 'ro' ? 'ro' : 'en';
  if (norm === lang) return;
  lang = norm;
  try { localStorage.setItem('ohanaLang', lang); } catch (e) {}
  for (const cb of listeners) cb(lang);
}

export function onLangChange(cb) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function t(key, params = {}) {
  const dict = TEXT[lang] || TEXT.en;
  let str = dict[key] ?? TEXT.en[key] ?? key;
  for (const [k, v] of Object.entries(params)) {
    str = str.replaceAll(`{${k}}`, String(v));
  }
  return str;
}
