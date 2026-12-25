let lang = 'en';
try {
  lang = localStorage.getItem('ohanaLang') === 'ro' ? 'ro' : 'en';
} catch {
  lang = 'en';
}

export const TEXT = {
  en: {
    backGames: '← Games',
    badge: '3D PLATFORMER · 20 LEVELS',
    titleSub: 'Double-jump, launch pads, bounce tiles & ring combos!',
    play: 'PLAY',
    levels: 'LEVELS',
    skins: 'SKINS',
    skinPicker: 'CHOOSE YOUR BALL',
    done: 'DONE',
    back: 'BACK',
    controlsHint: 'Drag or WASD/Arrows to roll • Space/⬆ Jump & Double-Jump • Launch, Bounce, Speed & Crumble platforms!',
    pause: 'PAUSED',
    resume: 'RESUME',
    restart: 'RESTART',
    mainMenu: 'MAIN MENU',
    level: 'Level {n}',
    levelComplete: 'LEVEL COMPLETE!',
    nextLevel: 'NEXT LEVEL ➡',
    replay: 'REPLAY',
    champion: '🏆 CHAMPION! 🏆',
    conquered: 'You rolled, bounced, and soared through all 20 levels!',
    scoreLabel: 'SCORE',
    ringsLabel: 'RINGS',
    timeLabel: 'TIME',
    comboLabel: 'MAX COMBO',
    equipped: 'EQUIPPED',
    tapEquip: 'TAP TO EQUIP',
    unlockAt: 'Beat Lvl {n}',
    newSkin: '🎉 New Skin Unlocked: {name}!',
    checkpointHit: 'Checkpoint!',
    respawning: 'Back to checkpoint!',
    goldRing: 'GOLD RING +{n}!',
    speedBoost: 'SPEED BOOST!',
    doubleJumpMsg: 'DOUBLE JUMP!',
    theme_space: 'Space',
    theme_sky: 'Sky',
    theme_neon: 'Neon',
    theme_sunset: 'Sunset',
    skin_classic: 'Classic',
    skin_beach: 'Beach Ball',
    skin_soccer: 'Soccer',
    skin_watermelon: 'Watermelon',
    skin_planet: 'Planet',
    skin_galaxy: 'Galaxy',
    skin_gold: 'Gold',
    skin_stitch: 'Stitch',
  },
  ro: {
    backGames: '← Jocuri',
    badge: 'PLATFORMER 3D · 20 NIVELE',
    titleSub: 'Dublu-salt, rampe de lansare, trambuline și combo de cercuri!',
    play: 'JOACĂ',
    levels: 'NIVELE',
    skins: 'SKINURI',
    skinPicker: 'ALEGE-ȚI MINGEA',
    done: 'GATA',
    back: 'ÎNAPOI',
    controlsHint: 'Trage sau WASD/Săgeți pentru rostogolire • Space/⬆ Salt & Dublu-Salt • Lansare, Trambulină, Viteză și Dale Fragile!',
    pause: 'PAUZĂ',
    resume: 'CONTINUĂ',
    restart: 'RESTART',
    mainMenu: 'MENIU PRINCIPAL',
    level: 'Nivel {n}',
    levelComplete: 'NIVEL TERMINAT!',
    nextLevel: 'NIVELUL URMĂTOR ➡',
    replay: 'REJOACĂ',
    champion: '🏆 CAMPION! 🏆',
    conquered: 'Ai rostogolit, sărit și zburat prin toate cele 20 de nivele!',
    scoreLabel: 'SCOR',
    ringsLabel: 'CERCURI',
    timeLabel: 'TIMP',
    comboLabel: 'COMBO MAX',
    equipped: 'ECHIPAT',
    tapEquip: 'ATINGE PENTRU ECHIPARE',
    unlockAt: 'Treci Niv. {n}',
    newSkin: '🎉 Skin Nou Deblocat: {name}!',
    checkpointHit: 'Punct de control!',
    respawning: 'Înapoi la punctul de control!',
    goldRing: 'CERC DE AUR +{n}!',
    speedBoost: 'VITEZĂ TURBO!',
    doubleJumpMsg: 'DUBLU SALT!',
    theme_space: 'Spațiu',
    theme_sky: 'Cer',
    theme_neon: 'Neon',
    theme_sunset: 'Apus',
    skin_classic: 'Clasică',
    skin_beach: 'Plajă',
    skin_soccer: 'Fotbal',
    skin_watermelon: 'Pepene',
    skin_planet: 'Planetă',
    skin_galaxy: 'Galaxie',
    skin_gold: 'Aur',
    skin_stitch: 'Stitch',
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
  let s = dict[key] ?? TEXT.en[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      s = s.replaceAll(`{${k}}`, String(v));
    }
  }
  return s;
}
