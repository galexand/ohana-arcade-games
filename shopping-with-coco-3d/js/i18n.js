let lang = 'en';
try {
  lang = localStorage.getItem('ohanaLang') === 'ro' ? 'ro' : 'en';
} catch {
  lang = 'en';
}

export const TEXT = {
  en: {
    backGames: '← Games',
    badge: 'LIDL & KAUFLAND QUEST',
    titleMain: 'SHOPPING WITH COCO 3D',
    titleSub: 'Behind-the-cart 3D supermarket across 10 branching levels',
    shopperLabel: 'SHOPPER',
    shopper_grandpa: 'Bunicul',
    shopper_coco: 'Coco',
    shopper_stitch: 'Stitch',
    levelGridLabel: 'SELECT LEVEL',
    play: 'START SHOPPING 🛒',
    controlsHint: 'W/S or ↑/↓ Walk • A/D or ←/→ Turn at glowing doorways • Space/E or Tap Shelf to Grab • Shift Sprint',
    topScores: '🏆 Top Scores',
    paperTitle: '📋 LIST',
    paused: 'PAUSED ⏸',
    pausedHint: 'Press P, Esc, or Resume to continue',
    resume: 'RESUME',
    restart: 'RESTART',
    mainMenu: 'MAIN MENU',
    levelClear: 'LEVEL CLEAR! ⭐',
    nextLevel: 'NEXT LEVEL ➡',
    replay: 'REPLAY',
    menu: 'MENU',
    gameOver: 'TIME EXPIRED! ⌛',
    gameOverSub: 'Your list was not finished in time — give it another try!',
    tryAgain: 'TRY AGAIN',
    victory: '🏆 HYPERMARKET MASTER! 🏆',
    scoreLabel: 'SCORE',
    timeBonusLabel: 'TIME BONUS',
    mistakesLabel: 'MISTAKES',
    streakLabel: 'MAX STREAK',
    cartLabel: 'CART',
    levelLabel: 'LVL',
    checkout: '💳 CHECKOUT',
    scanning: 'SCANNING...',
    itemAdded: '✓ ADDED TO CART (+{pts})',
    promoAdded: '🏷️ PROMO DEAL! (+{pts}, +5s)',
    alreadyInCart: '✓ Already in cart!',
    notOnList: '⚠️ NOT ON LIST! (-50)',
    scanIncomplete: '⚠️ {n} item(s) still missing!',
    save: 'SAVE',
    saved: 'SAVED ✓',
    namePlaceholder: 'Coco',
    top10: '🏆 TOP 10',
    lbTitle: '🏆 TOP SHOPPERS',
    noScoresYet: 'No high scores yet — be the first!',
    close: 'CLOSE',
    mapLabel: 'MAP',
    promoTag: 'PROMO',
    mixedAisle: 'MIXED AISLE',
    cat_bakery: 'BAKERY',
    cat_produce: 'PRODUCE',
    cat_dairy: 'DAIRY',
    cat_meat: 'BUTCHERY',
    cat_snacks: 'SNACKS',
    cat_household: 'HOUSEHOLD',
  },
  ro: {
    backGames: '← Jocuri',
    badge: 'MISIUNE LIDL & KAUFLAND',
    titleMain: 'CUMPĂRĂTURI CU COCO 3D',
    titleSub: 'Supermarket 3D din spatele căruciorului prin 10 nivele ramificate',
    shopperLabel: 'CUMPĂRĂTOR',
    shopper_grandpa: 'Bunicul',
    shopper_coco: 'Coco',
    shopper_stitch: 'Stitch',
    levelGridLabel: 'ALEGE NIVELUL',
    play: 'ÎNCEPE 🛒',
    controlsHint: 'W/S sau ↑/↓ Mergi • A/D sau ←/→ Cotește la deschiderile luminate • Space/E sau Atinge Raftul • Shift Fugi',
    topScores: '🏆 Top Scoruri',
    paperTitle: '📋 LISTĂ',
    paused: 'PAUZĂ ⏸',
    pausedHint: 'Apasă P, Esc sau Continuă pentru a relua',
    resume: 'CONTINUĂ',
    restart: 'RESTART',
    mainMenu: 'MENIU PRINCIPAL',
    levelClear: 'NIVEL COMPLETAT! ⭐',
    nextLevel: 'NIVELUL URMĂTOR ➡',
    replay: 'REJOACĂ',
    menu: 'MENIU',
    gameOver: 'TIMPUL A EXPIRAT! ⌛',
    gameOverSub: 'Lista nu a fost gata la timp — mai încearcă o dată!',
    tryAgain: 'ÎNCEARCĂ DIN NOU',
    victory: '🏆 MAESTRU AL HIPERMARKETULUI! 🏆',
    scoreLabel: 'SCOR',
    timeBonusLabel: 'BONUS TIMP',
    mistakesLabel: 'GREȘELI',
    streakLabel: 'SERIE MAX',
    cartLabel: 'COȘ',
    levelLabel: 'NIV',
    checkout: '💳 CASĂ DE MARCAT',
    scanning: 'SCANARE...',
    itemAdded: '✓ ADĂUGAT ÎN COȘ (+{pts})',
    promoAdded: '🏷️ PROMOȚIE! (+{pts}, +5s)',
    alreadyInCart: '✓ Deja în coș!',
    notOnList: '⚠️ NU E PE LISTĂ! (-50)',
    scanIncomplete: '⚠️ Mai lipsesc {n} produse!',
    save: 'SALVEAZĂ',
    saved: 'SALVAT ✓',
    namePlaceholder: 'Coco',
    top10: '🏆 TOP 10',
    lbTitle: '🏆 CEI MAI BUNI CUMPĂRĂTORI',
    noScoresYet: 'Niciun scor încă — fii primul!',
    close: 'ÎNCHIDE',
    mapLabel: 'HARTĂ',
    promoTag: 'PROMO',
    mixedAisle: 'RAION MIXT',
    cat_bakery: 'BRUTĂRIE',
    cat_produce: 'FRUCTE/LEG.',
    cat_dairy: 'LACTATE',
    cat_meat: 'MĂCELĂRIE',
    cat_snacks: 'GUSTĂRI',
    cat_household: 'MENAJ',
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
