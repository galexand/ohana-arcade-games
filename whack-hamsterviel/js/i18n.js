const STORAGE_KEY = 'ohanaLang';

export const STRINGS = {
  en: {
    backHub: 'Ohana Arcade',
    title: 'Whack Hämsterviel',
    subtitle: 'Bonk the villains. Spare the Ohana!',
    bestLabel: 'Best',
    endlessBestLabel: 'Survival',
    modeClassic: 'Classic 45s',
    modeClassicDesc: 'Timed arcade blitz with Fever 2× & Ohana Bonus',
    modeSurvival: 'Survival ♥♥♥',
    modeSurvivalDesc: 'Endless escalation — miss a friend or lose a villain, lose a heart',
    play: 'Play',
    playAgain: 'Play Again',
    resume: 'Resume',
    restart: 'Restart',
    menu: 'Menu',
    pause: 'Pause',
    pausedTitle: 'Paused',
    pausedSub: 'Take a breather on the beach.',
    soundOn: 'Sound On',
    soundOff: 'Muted',
    score: 'Score',
    time: 'Time',
    hearts: 'Hearts',
    combo: 'Combo',
    fever: 'FEVER ×2',
    frozen: 'FROZEN',
    keysHint: 'Tap / Click or keys QWE · ASD · ZXC / 1–9 · P Pause · M Mute',
    legendTitle: 'Who Pops Up',
    legH: 'Hämsterviel (+10)',
    legA: 'Helmet (2 Hits, +25)',
    legG: 'Golden (3× Points)',
    legF: 'Freeze Flower (3.5s)',
    legB: 'Shockwave Bot (Clear All)',
    legFriend: 'Friends (Do NOT bonk!)',
    go: 'BONK!',
    newRecord: 'NEW RECORD!',
    ohanaBonus: 'OHANA BONUS +100',
    gameOverClassic: "Time's Up!",
    gameOverSurvival: 'Out of Hearts!',
    statScore: 'Score',
    statBonked: 'Bonked',
    statMaxCombo: 'Max Combo',
    statFriends: 'Friends Hit',
    statAccuracy: 'Accuracy',
    statWave: 'Wave',
    statOhana: 'Ohana Bonus',
    statYes: '+100',
    statNo: '—',
    popClang: 'CLANG!',
    popCrack: 'CRACK!',
    popGolden: 'GOLD ×3!',
    popFreeze: 'FREEZE!',
    popShock: 'SHOCKWAVE!',
    popFever: 'FEVER ×2!',
    popOuch: 'OUCH!',
    popOhana: 'NO! OHANA!',
    popEscaped: 'ESCAPED!',
    popCombo: '{n}× STREAK!',
    waveLabel: 'Wave {n}',
    langBtn: 'RO',
  },
  ro: {
    backHub: 'Ohana Arcade',
    title: 'Whack Hämsterviel',
    subtitle: 'Pocnește răufăcătorii. Protejează Ohana!',
    bestLabel: 'Record',
    endlessBestLabel: 'Supraviețuire',
    modeClassic: 'Clasic 45s',
    modeClassicDesc: 'Blitz arcade contra cronometru cu Fever 2× și Bonus Ohana',
    modeSurvival: 'Supraviețuire ♥♥♥',
    modeSurvivalDesc: 'Valuri fără sfârșit — dacă ratezi sau lovești prieteni, pierzi o inimă',
    play: 'Joacă',
    playAgain: 'Joacă din nou',
    resume: 'Continuă',
    restart: 'Reîncepe',
    menu: 'Meniu',
    pause: 'Pauză',
    pausedTitle: 'Pauză',
    pausedSub: 'O scurtă pauză pe plajă.',
    soundOn: 'Sunet Pornit',
    soundOff: 'Mut',
    score: 'Scor',
    time: 'Timp',
    hearts: 'Inimi',
    combo: 'Combo',
    fever: 'FEVER ×2',
    frozen: 'ÎNGHEȚAT',
    keysHint: 'Atinge / Click sau taste QWE · ASD · ZXC / 1–9 · P Pauză · M Mut',
    legendTitle: 'Cine Iese din Vizuini',
    legH: 'Hämsterviel (+10)',
    legA: 'Cască (2 Lovituri, +25)',
    legG: 'Auriu (3× Puncte)',
    legF: 'Floare de Gheață (3.5s)',
    legB: 'Robot Undă (Curăță Tot)',
    legFriend: 'Prieteni (NU lovi!)',
    go: 'POCNEȘTE!',
    newRecord: 'RECORD NOU!',
    ohanaBonus: 'BONUS OHANA +100',
    gameOverClassic: 'Timpul a Expirat!',
    gameOverSurvival: 'Fără Inimi!',
    statScore: 'Scor',
    statBonked: 'Pocniți',
    statMaxCombo: 'Combo Max',
    statFriends: 'Prieteni Loviți',
    statAccuracy: 'Precizie',
    statWave: 'Val',
    statOhana: 'Bonus Ohana',
    statYes: '+100',
    statNo: '—',
    popClang: 'CLANG!',
    popCrack: 'CRAC!',
    popGolden: 'AUR ×3!',
    popFreeze: 'ÎNGHEȚ!',
    popShock: 'UNDĂ ȘOC!',
    popFever: 'FEVER ×2!',
    popOuch: 'AU!',
    popOhana: 'NU! OHANA!',
    popEscaped: 'A SCĂPAT!',
    popCombo: 'SERIE {n}×!',
    waveLabel: 'Valul {n}',
    langBtn: 'EN',
  },
};

export function getLang() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'ro' || saved === 'en') return saved;
  } catch {
    // ignore storage errors
  }
  return 'en';
}

export function setLang(lang) {
  const next = lang === 'ro' ? 'ro' : 'en';
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // ignore storage errors
  }
  return next;
}

export function t(lang, key, vars = null) {
  const dict = STRINGS[lang] || STRINGS.en;
  let str = dict[key] ?? STRINGS.en[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      str = str.replace(`{${k}}`, String(v));
    }
  }
  return str;
}
