let lang = 'en';
try {
  lang = localStorage.getItem('ohanaLang') === 'ro' ? 'ro' : 'en';
} catch {
  lang = 'en';
}

export const TEXT = {
  en: {
    backGames: '← Games',
    badge: 'OHANA ARENA',
    title1: 'SNAKE',
    title2: 'BATTLE 🐍',
    sub: 'Neon Multi-Snake Arena',
    modeLabel: 'MODE',
    skinLabel: 'SKIN',
    arenaLabel: 'ARENA',
    modeEndless: 'Endless',
    modeBoss: 'Boss Hunt',
    mode2p: '2P Split',
    play: 'PLAY 🐍',
    bestShort: 'BEST: {n}',
    controlsHint: 'Steer with mouse/finger or WASD/Arrows • Hold Click/Space/⚡ to Boost • 2P: P1 WASD+Space, P2 Arrows+Enter',
    leaderboard: '🏆 Leaderboard',
    topScores: '🏆 TOP SNAKES',
    noScoresYet: 'No high scores yet — be the first!',
    close: 'CLOSE',
    paused: 'PAUSED',
    resume: 'RESUME',
    restart: 'RESTART',
    mainMenu: 'MAIN MENU',
    scoreLabel: 'SCORE',
    lengthLabel: 'LENGTH',
    killsLabel: 'KOs',
    bestLabel: 'BEST',
    comboLabel: 'COMBO',
    maxLenLabel: 'MAX LEN',
    maxComboLabel: 'MAX COMBO',
    getReady: 'SHIELD READY! 🛡️',
    bossIncoming: '⚠️ MECHA-VIPER BOSS INCOMING!',
    bossDefeated: '👑 BOSS DEFEATED! +{n}',
    gameOver: 'GAME OVER',
    matchOver: 'MATCH OVER',
    winnerP1: '🏆 PLAYER 1 WINS!',
    winnerP2: '🏆 PLAYER 2 WINS!',
    drawMatch: '🤝 DOUBLE KO — DRAW!',
    newBest: '🎉 New Best Score!',
    killedBySnake: 'You crashed into {name}!',
    killedByRobot: '{name} cut you off!',
    killedByBoss: 'Crushed by Mecha-Viper!',
    killedByWall: 'You hit the arena wall!',
    save: 'SAVE',
    saved: 'SAVED ✓',
    namePlaceholder: 'Your name',
    playAgain: 'PLAY AGAIN',
    top10: '🏆 TOP 10',
    menu: 'MENU',
    p1Label: 'P1',
    p2Label: 'P2',
    p1Keys: 'WASD + SPACE',
    p2Keys: 'ARROWS + ENTER',
    skin_stitch: 'Stitch',
    skin_lilo: 'Lilo',
    skin_viper: 'Viper',
    skin_galaxy: 'Galaxy',
    skin_dragon: 'Dragon',
    skin_cyber: 'Cyber',
    arena_jungle: 'Neon Jungle',
    arena_coral: 'Coral Lagoon',
    arena_galactic: 'Galactic Grid',
    arena_volcano: 'Volcano Caldera',
    pu_magnet: 'MAGNET',
    pu_shield: 'SHIELD',
    pu_turbo: 'TURBO',
    pu_double: '2× PTS',
    shieldSaved: 'SHIELD!',
    lbMeta: 'LEN {len} • {kills} KO',
  },
  ro: {
    backGames: '← Jocuri',
    badge: 'ARENA OHANA',
    title1: 'LUPTA',
    title2: 'ȘERPILOR 🐍',
    sub: 'Arenă Neon cu Mai Mulți Șerpi',
    modeLabel: 'MOD',
    skinLabel: 'ASPECT',
    arenaLabel: 'ARENĂ',
    modeEndless: 'Infinit',
    modeBoss: 'Șef Boss',
    mode2p: '2J Ecran',
    play: 'JOACĂ 🐍',
    bestShort: 'RECORD: {n}',
    controlsHint: 'Condu cu maus/deget sau WASD/Săgeți • Ține Click/Space/⚡ pentru Boost • 2J: J1 WASD+Space, J2 Săgeți+Enter',
    leaderboard: '🏆 Clasament',
    topScores: '🏆 CEI MAI BUNI ȘERPI',
    noScoresYet: 'Niciun scor încă — fii primul!',
    close: 'ÎNCHIDE',
    paused: 'PAUZĂ',
    resume: 'CONTINUĂ',
    restart: 'RESTART',
    mainMenu: 'MENIU PRINCIPAL',
    scoreLabel: 'SCOR',
    lengthLabel: 'LUNGIME',
    killsLabel: 'KO',
    bestLabel: 'RECORD',
    comboLabel: 'COMBO',
    maxLenLabel: 'LUNG. MAX',
    maxComboLabel: 'COMBO MAX',
    getReady: 'SCUT ACTIV! 🛡️',
    bossIncoming: '⚠️ ȘARPELE MECHA-VIPER SE APROPIE!',
    bossDefeated: '👑 BOSS ÎNVINS! +{n}',
    gameOver: 'JOC TERMINAT',
    matchOver: 'MECI TERMINAT',
    winnerP1: '🏆 JUCĂTORUL 1 CÂȘTIGĂ!',
    winnerP2: '🏆 JUCĂTORUL 2 CÂȘTIGĂ!',
    drawMatch: '🤝 DUBLU KO — EGALITATE!',
    newBest: '🎉 Record Nou!',
    killedBySnake: 'Te-ai lovit de {name}!',
    killedByRobot: '{name} ți-a tăiat calea!',
    killedByBoss: 'Strivit de Mecha-Viper!',
    killedByWall: 'Ai lovit peretele arenei!',
    save: 'SALVEAZĂ',
    saved: 'SALVAT ✓',
    namePlaceholder: 'Numele tău',
    playAgain: 'JOACĂ DIN NOU',
    top10: '🏆 TOP 10',
    menu: 'MENIU',
    p1Label: 'J1',
    p2Label: 'J2',
    p1Keys: 'WASD + SPACE',
    p2Keys: 'SĂGEȚI + ENTER',
    skin_stitch: 'Stitch',
    skin_lilo: 'Lilo',
    skin_viper: 'Viperă',
    skin_galaxy: 'Galaxie',
    skin_dragon: 'Dragon',
    skin_cyber: 'Cyber',
    arena_jungle: 'Junglă Neon',
    arena_coral: 'Lagună Corali',
    arena_galactic: 'Grilă Galactică',
    arena_volcano: 'Vulcan Caldera',
    pu_magnet: 'MAGNET',
    pu_shield: 'SCUT',
    pu_turbo: 'TURBO',
    pu_double: '2× PCT',
    shieldSaved: 'SCUT!',
    lbMeta: 'LUNG {len} • {kills} KO',
  },
};

export function getLang() {
  return lang;
}

export function setLang(next) {
  lang = next === 'ro' ? 'ro' : 'en';
  try {
    localStorage.setItem('ohanaLang', lang);
  } catch {
    // ignore storage errors
  }
  return lang;
}

export function t(key, vars) {
  const dict = TEXT[lang] || TEXT.en;
  let str = dict[key] ?? TEXT.en[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      str = str.replaceAll(`{${k}}`, String(v));
    }
  }
  return str;
}
