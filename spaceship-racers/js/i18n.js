// Bilingual EN / RO dictionary for SpaceShip Racers synced with localStorage.ohanaLang.

let lang = 'en';
try {
  lang = localStorage.getItem('ohanaLang') === 'ro' ? 'ro' : 'en';
} catch (e) {}

const listeners = new Set();

export const TEXT = {
  en: {
    gameTitle: 'SPACESHIP RACERS',
    gamesLink: '← Games',
    badgeSub: 'Synthwave 3D • Barrel Roll • Lasers • Leroy Chase',
    titleSub: 'Anti-gravity starfighter racing! Soar through Warp Rings, Barrel Roll to deflect Leroy’s lasers, recharge your shields, and conquer all 5 galactic tracks!',
    mode1p: '1P Galactic Cup',
    modeCup: 'Galactic Cup',
    modeQuick: 'Quick Race',
    mode1pDesc: 'Race 4 rival starfighters & fend off Leroy across 5 cosmic circuits!',
    mode2p: '2P Split-Screen',
    mode2pDesc: 'Head-to-head on one keyboard or iPad — top & bottom screens!',
    backBtn: 'Back',
    startRaceBtn: 'Launch!',
    selectTitle: 'Choose Pilot & Circuit',
    p1Label: 'Pilot 1',
    p2Label: 'Pilot 2',
    tracksLabel: 'Choose Circuit',
    statSpeed: 'Speed',
    statHandle: 'Agility',
    statShield: 'Shield',
    bestTimeLabel: 'Best',
    noRecord: 'No record',
    ship_stitch: 'Stitch',
    ship_lilo: 'Lilo',
    ship_angel: 'Angel',
    ship_jumba: 'Jumba',
    lvl_0: 'Beach Cruise',
    lvl_1: 'Mountain Pass',
    lvl_2: 'Space Launch',
    lvl_3: 'Alien Planet',
    lvl_4: 'Final Championship',
    placeSuffix_1: 'st',
    placeSuffix_2: 'nd',
    placeSuffix_3: 'rd',
    placeSuffix_other: 'th',
    shieldLabel: 'SHIELD',
    boostLabel: 'BOOST',
    overheatMsg: 'OVERHEAT!',
    rebootMsg: 'REBOOTING',
    ammoLabel: 'LASER',
    rollReady: 'ROLL READY',
    goBanner: 'WARP GO!',
    finishBanner: 'FINISH!',
    warpBoost: 'WARP BOOST!',
    slipstreamMsg: 'SLIPSTREAM!',
    interceptMsg: 'BOLT INTERCEPT! +75',
    cupStandings: 'Galactic Cup Standings',
    perk_twin_blaster: 'Twin Blasters: fires 2 plasma bolts per shot',
    perk_ohana_slip: 'Ohana Slipstream: wider magnet & faster boost refill',
    perk_siren_shield: 'Siren Shield: passive regen & faster Barrel Roll',
    perk_heavy_cannon: 'Heavy Cannon: piercing bolts & -30% hit penalty',
    shieldUp: 'SHIELD +35%',
    ammoUp: 'PLASMA +8',
    deflectMsg: 'DEFLECTED! +100',
    leroyAlert: '⚠️ LEROY INCOMING!',
    leroyRetreat: '😱 LEROY RETREATS! +300',
    enemyBoom: '+150!',
    pausedTitle: 'Paused',
    resumeBtn: 'Resume',
    restartBtn: 'Restart',
    menuBtn: 'Main Menu',
    nextTrackBtn: 'Next Circuit',
    resultsTitle: 'Race Complete!',
    championTitle: 'GALACTIC CHAMPION!',
    championSub: 'You conquered all 5 circuits and defeated Leroy’s fleet!',
    firstPlaceMsg: '🏆 1st Place Victory!',
    newBestMsg: '🎉 New Best Time!',
    timeLabel: 'Time',
    scoreLabel: 'Score',
    controlsHelp: 'P1: ←/→ bank, ↑ boost, Space/Z Barrel Roll, F/Enter/X Laser · P2: A/D bank, LShift/C Roll, Q/E/G Laser · P Pause',
    touchRoll: 'ROLL',
    touchLaser: 'FIRE',
    touchBoost: 'BOOST',
    p1Tag: 'P1',
    p2Tag: 'P2',
  },
  ro: {
    gameTitle: 'CURSE SPAȚIALE',
    gamesLink: '← Jocuri',
    badgeSub: 'Synthwave 3D • Barrel Roll • Lasere • Leroy',
    titleSub: 'Curse anti-gravitaționale cu nave spațiale! Treci prin Inele Warp, fă Barrel Roll ca să deviezi laserele lui Leroy, încarcă scutul și cucerește toate cele 5 trasee!',
    mode1p: 'Cupa Galactică 1J',
    modeCup: 'Cupa Galactică',
    modeQuick: 'Cursă Rapidă',
    mode1pDesc: 'Întrece 4 nave rivale și respinge-l pe Leroy prin 5 circuite cosmice!',
    mode2p: '2J Split-Screen',
    mode2pDesc: 'Duel pe aceeași tastatură sau iPad — ecran împărțit sus și jos!',
    backBtn: 'Înapoi',
    startRaceBtn: 'Lansare!',
    selectTitle: 'Alege Pilotul și Circuitul',
    p1Label: 'Pilot 1',
    p2Label: 'Pilot 2',
    tracksLabel: 'Alege Circuitul',
    statSpeed: 'Viteză',
    statHandle: 'Agilitate',
    statShield: 'Scut',
    bestTimeLabel: 'Record',
    noRecord: 'Fără record',
    ship_stitch: 'Stitch',
    ship_lilo: 'Lilo',
    ship_angel: 'Angel',
    ship_jumba: 'Jumba',
    lvl_0: 'Plimbare pe Plajă',
    lvl_1: 'Trecătoarea Muntelui',
    lvl_2: 'Lansare Spațială',
    lvl_3: 'Planeta Alienilor',
    lvl_4: 'Marele Campionat',
    placeSuffix_1: '',
    placeSuffix_2: '',
    placeSuffix_3: '',
    placeSuffix_other: '',
    shieldLabel: 'SCUT',
    boostLabel: 'BOOST',
    overheatMsg: 'SUPRAÎNCĂLZIT!',
    rebootMsg: 'REPORNIRE',
    ammoLabel: 'LASER',
    rollReady: 'ROLL GATA',
    goBanner: 'START!',
    finishBanner: 'SOSIRE!',
    warpBoost: 'WARP TURBO!',
    slipstreamMsg: 'ASPIRAȚIE!',
    interceptMsg: 'INTERCEPTAT! +75',
    cupStandings: 'Clasament Cupa Galactică',
    perk_twin_blaster: 'Laser Dublu: trage 2 proiectile odată',
    perk_ohana_slip: 'Aspirație Ohana: magnet mai larg & reîncărcare rapidă',
    perk_siren_shield: 'Scut Sirenă: regenerare pasivă & Barrel Roll rapid',
    perk_heavy_cannon: 'Tun Greu: proiectile perforante & daune -30%',
    shieldUp: 'SCUT +35%',
    ammoUp: 'PLASMA +8',
    deflectMsg: 'DEVIAT! +100',
    leroyAlert: '⚠️ ATACUL LUI LEROY!',
    leroyRetreat: '😱 LEROY SE RETRAGE! +300',
    enemyBoom: '+150!',
    pausedTitle: 'Pauză',
    resumeBtn: 'Continuă',
    restartBtn: 'Reîncepe',
    menuBtn: 'Meniu Principal',
    nextTrackBtn: 'Următorul Circuit',
    resultsTitle: 'Cursă Terminată!',
    championTitle: 'CAMPION GALACTIC!',
    championSub: 'Ai cucerit toate cele 5 circuite și ai învins flota lui Leroy!',
    firstPlaceMsg: '🏆 Victorie pe Locul 1!',
    newBestMsg: '🎉 Record Nou!',
    timeLabel: 'Timp',
    scoreLabel: 'Scor',
    controlsHelp: 'J1: ←/→ viraj, ↑ boost, Space/Z Barrel Roll, F/Enter/X Laser · J2: A/D, LShift/C Roll, Q/E/G Laser · P Pauză',
    touchRoll: 'ROLL',
    touchLaser: 'FOC',
    touchBoost: 'BOOST',
    p1Tag: 'J1',
    p2Tag: 'J2',
  },
};

export function getLang() { return lang; }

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
    for (const [k, v] of Object.entries(vars)) val = val.replaceAll(`{${k}}`, String(v));
  }
  return val;
}

export function formatPlace(place) {
  if (lang === 'ro') return `${place}`;
  if (place === 1) return `1${tr('placeSuffix_1')}`;
  if (place === 2) return `2${tr('placeSuffix_2')}`;
  if (place === 3) return `3${tr('placeSuffix_3')}`;
  return `${place}${tr('placeSuffix_other')}`;
}
