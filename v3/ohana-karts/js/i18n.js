// Bilingual EN / RO dictionary synced with localStorage.ohanaLang.

let lang = 'en';
try {
  lang = localStorage.getItem('ohanaLang') === 'ro' ? 'ro' : 'en';
} catch (e) {}

const listeners = new Set();

export const TEXT = {
  en: {
    gameTitle: 'OHANA KARTS',
    gamesLink: '← Games',
    badgeSub: 'Pseudo-3D • Drift Boost • 7 Power-Ups • 2 Cups',
    titleSub: 'Mario-Kart-style tropical & galactic racing! Drift for 3-tier Mini-Turbos, fire power-ups, soar off beach ramps, and earn the Grand Councilwoman Golden Medal!',
    modeGp: '1P Grand Prix',
    modeGpDesc: 'Race a 3-track cup across 6 drivers for the Gold Trophy!',
    modeQuick: 'Quick Race',
    modeQuickDesc: 'Pick any of the 6 tracks, choose 50cc / 100cc / 150cc, and chase your best time!',
    mode2p: '2P Split-Screen',
    mode2pDesc: 'Head-to-head on one keyboard or iPad — top & bottom screens!',
    backBtn: 'Back',
    startRaceBtn: 'Start Race!',
    selectTitle: 'Choose Driver, Cup & Class',
    selectCupLabel: 'Choose Cup',
    selectTrackLabel: 'Choose Track',
    selectClassLabel: 'Engine Class',
    selectP1Label: 'Player 1',
    selectP2Label: 'Player 2',
    autoAccelLabel: 'Auto-Gas',
    statSpeed: 'Speed',
    statAccel: 'Accel',
    statHandle: 'Drift',
    statWeight: 'Weight',
    perkLabel: 'Perk',
    perk_plasma_drift: 'Plasma Drift: +18% turbo duration & starts with 2 coins',
    perk_ohana_spirit: 'Ohana Spirit: stronger coin speed & faster 0.70s slipstream',
    perk_siren_charm: 'Siren Charm: +2.5s shield & steals 1 coin on boosted bump',
    perk_double_deli: 'Double Deli: twin sandwiches & mini-boost on drop',
    perk_mad_science: 'Mad Science: +22% projectile speed & 4 coconut bounces',
    perk_red_menace: 'Red Menace: 28% faster hit recovery & +35% bump push',
    bestTimeLabel: 'Best',
    noRecord: 'No record',
    raceOf: 'Race {cur}/{total}',
    cup_aloha: 'Aloha Cup',
    cup_galactic: 'Galactic Cup',
    track_beach: 'Kauaʻi Beach',
    track_island: 'Tiki Jungle',
    track_house: 'Nani’s House',
    track_planet: 'Turo Crystal',
    track_space: 'Deep Space',
    track_rainbow: 'Rainbow Ohana',
    racer_stitch: 'Stitch',
    racer_lilo: 'Lilo',
    racer_angel: 'Angel',
    racer_reuben: 'Reuben',
    racer_jumba: 'Jumba',
    racer_leroy: 'Leroy',
    item_turbo: 'Hibiscus Turbo',
    item_sandwich: 'PB Sandwich',
    item_coconut: 'Plasma Coconut',
    item_homing: 'Experiment Orb',
    item_shield: 'Bubble Shield',
    item_thunder: 'Gantu Thunder',
    item_star: 'Star Rush',
    lapLabel: 'LAP',
    finalLap: 'FINAL LAP!',
    goBanner: 'GO!',
    rocketStart: 'ROCKET BOOST!',
    slipstream: 'SLIPSTREAM!',
    trickBoost: 'AIR TRICK!',
    hitBanner: 'DIRECT HIT!',
    blockedBanner: 'BLOCKED!',
    incomingWarn: 'INCOMING!',
    ultraTurbo: 'ULTRA TURBO!',
    coinLabel: 'Coins',
    wrongWay: 'OFF ROAD',
    rescueBanner: 'RESCUED!',
    burnoutBanner: 'BURNOUT!',
    finishBanner: 'FINISH!',
    pausedTitle: 'Paused',
    resumeBtn: 'Resume',
    restartBtn: 'Restart',
    menuBtn: 'Main Menu',
    nextRaceBtn: 'Next Race',
    podiumTitle: 'Race Results',
    cupResultsTitle: 'Cup Ceremony!',
    pointsLabel: 'pts',
    timeLabel: 'Time',
    bestLapLabel: 'Best Lap',
    newBestBadge: 'NEW RECORD!',
    goldMedal: 'GOLDEN MEDAL!',
    silverMedal: 'SILVER TROPHY!',
    bronzeMedal: 'BRONZE TROPHY!',
    councilwomanLine: 'The Grand Councilwoman honors your Ohana speed! 🌺',
    tryAgainLine: 'So close — tune your drifts and try again!',
    controlsHelp: 'P1: ←/→ steer, ↑ gas, ↓ brake, Space/RShift/Z drift, Enter/./X item · P2: A/D steer, W/S, LShift/C drift, F/Q/E item · P pause',
    touchDrift: 'DRIFT',
    touchItem: 'ITEM',
    touchBrake: 'BRK',
    p1Tag: 'P1',
    p2Tag: 'P2',
    placeSuffix_1: 'st',
    placeSuffix_2: 'nd',
    placeSuffix_3: 'rd',
    placeSuffix_other: 'th',
    taunt_stitch: ['Aloha, cuz!', 'Turbo Stitch!', 'Too slow!'],
    taunt_lilo: ['Ohana power!', 'Catch me!', 'Yeehaw!'],
    taunt_angel: ['Sweet speed!', 'Bye-bye!', 'Ohana!'],
    taunt_reuben: ['Lunch time!', 'Watch the mayo!', 'Cuz!'],
    taunt_jumba: ['Evil genius!', 'Science wins!', 'Aha!'],
    taunt_leroy: ['Outta my way!', 'Ha ha ha!', 'Red rules!'],
  },
  ro: {
    gameTitle: 'OHANA KARTS',
    gamesLink: '← Jocuri',
    badgeSub: 'Pseudo-3D • Drift Turbo • 7 Puteri • 2 Cupe',
    titleSub: 'Cursă tropicală și galactică în stil Mario Kart! Fă drift pentru Mini-Turbo în 3 trepte, folosește puteri, sari de pe rampe și câștigă Medalia de Aur!',
    modeGp: 'Grand Prix 1J',
    modeGpDesc: 'Concurează o cupă cu 3 trasee contra 5 rivali pentru Trofeul de Aur!',
    modeQuick: 'Cursă Rapidă',
    modeQuickDesc: 'Alege oricare din cele 6 trasee, 50cc / 100cc / 150cc și bate recordul!',
    mode2p: '2J Split-Screen',
    mode2pDesc: 'Duel pe aceeași tastatură sau iPad — ecran împărțit sus și jos!',
    backBtn: 'Înapoi',
    startRaceBtn: 'Start Cursă!',
    selectTitle: 'Alege Pilotul, Cupa și Clasa',
    selectCupLabel: 'Alege Cupa',
    selectTrackLabel: 'Alege Traseul',
    selectClassLabel: 'Putere Motor',
    selectP1Label: 'Jucătorul 1',
    selectP2Label: 'Jucătorul 2',
    autoAccelLabel: 'Gaz Automat',
    statSpeed: 'Viteză',
    statAccel: 'Accel.',
    statHandle: 'Drift',
    statWeight: 'Greutate',
    perkLabel: 'Abilitate',
    perk_plasma_drift: 'Drift Plasma: +18% durată turbo și începe cu 2 monede',
    perk_ohana_spirit: 'Spirit Ohana: bonus mai mare la monede & aspirație 0.70s',
    perk_siren_charm: 'Șarm de Sirenă: scut +2.5s și fură 1 monedă la ciocnire turbo',
    perk_double_deli: 'Dublu Deli: 2 sandvișuri și mini-turbo la aruncare',
    perk_mad_science: 'Geniu Nebun: proiectile +22% viteză & 4 ricoșeuri',
    perk_red_menace: 'Amenințarea Roșie: recuperare -28% & împingere +35%',
    bestTimeLabel: 'Record',
    noRecord: 'Fără record',
    raceOf: 'Cursa {cur}/{total}',
    cup_aloha: 'Cupa Aloha',
    cup_galactic: 'Cupa Galactică',
    track_beach: 'Plaja Kauaʻi',
    track_island: 'Jungla Tiki',
    track_house: 'Casa lui Nani',
    track_planet: 'Planeta Turo',
    track_space: 'Spațiul Adânc',
    track_rainbow: 'Curcubeul Ohana',
    racer_stitch: 'Stitch',
    racer_lilo: 'Lilo',
    racer_angel: 'Angel',
    racer_reuben: 'Reuben',
    racer_jumba: 'Jumba',
    racer_leroy: 'Leroy',
    item_turbo: 'Turbo Hibiscus',
    item_sandwich: 'Sandviș PB',
    item_coconut: 'Nucă Plasma',
    item_homing: 'Glob Ghidat',
    item_shield: 'Scut Bulă',
    item_thunder: 'Fulger Gantu',
    item_star: 'Goana Stelară',
    lapLabel: 'TUR',
    finalLap: 'ULTIMUL TUR!',
    goBanner: 'START!',
    rocketStart: 'START RACHETĂ!',
    slipstream: 'ASPIRAȚIE!',
    trickBoost: 'SALT TURBO!',
    hitBanner: 'LOVITURĂ!',
    blockedBanner: 'BLOCAT!',
    incomingWarn: 'PERICOL!',
    ultraTurbo: 'ULTRA TURBO!',
    coinLabel: 'Monede',
    wrongWay: 'ÎN AFARĂ',
    rescueBanner: 'SALVAT!',
    burnoutBanner: 'SUPRATURAT!',
    finishBanner: 'SOSIRE!',
    pausedTitle: 'Pauză',
    resumeBtn: 'Continuă',
    restartBtn: 'Reîncepe',
    menuBtn: 'Meniu Principal',
    nextRaceBtn: 'Următoarea Cursă',
    podiumTitle: 'Rezultate Cursă',
    cupResultsTitle: 'Ceremonia Cupei!',
    pointsLabel: 'pct',
    timeLabel: 'Timp',
    bestLapLabel: 'Cel mai bun tur',
    newBestBadge: 'RECORD NOU!',
    goldMedal: 'MEDALIA DE AUR!',
    silverMedal: 'TROFEUL DE ARGINT!',
    bronzeMedal: 'TROFEUL DE BRONZ!',
    councilwomanLine: 'Marea Consilieră îți onorează viteza Ohana! 🌺',
    tryAgainLine: 'Așa aproape — exersează drift-ul și mai încearcă!',
    controlsHelp: 'J1: ←/→ direcție, ↑ gaz, ↓ frână, Space/RShift/Z drift, Enter/./X putere · J2: A/D, W/S, LShift/C drift, F/Q/E putere · P pauză',
    touchDrift: 'DRIFT',
    touchItem: 'PUTERE',
    touchBrake: 'FRÂNĂ',
    p1Tag: 'J1',
    p2Tag: 'J2',
    placeSuffix_1: '',
    placeSuffix_2: '',
    placeSuffix_3: '',
    placeSuffix_other: '',
    taunt_stitch: ['Aloha, cuz!', 'Turbo Stitch!', 'Prea încet!'],
    taunt_lilo: ['Putere Ohana!', 'Prinde-mă!', 'Yeehaw!'],
    taunt_angel: ['Viteză dulce!', 'Pa-pa!', 'Ohana!'],
    taunt_reuben: ['Pauză de masă!', 'Atenție la sos!', 'Cuz!'],
    taunt_jumba: ['Geniu rău!', 'Știința câștigă!', 'Aha!'],
    taunt_leroy: ['La o parte!', 'Ha ha ha!', 'Roșu domină!'],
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

export function formatPlace(place) {
  if (lang === 'ro') return `${place}`;
  if (place === 1) return `1${tr('placeSuffix_1')}`;
  if (place === 2) return `2${tr('placeSuffix_2')}`;
  if (place === 3) return `3${tr('placeSuffix_3')}`;
  return `${place}${tr('placeSuffix_other')}`;
}
