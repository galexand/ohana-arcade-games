// Zero-thrash diffed sci-fi HUD for 1P full-screen & 2P Split-Screen:
// mounts once per viewport count so CSS animations (.leroy-warn, .shield-track) run smoothly!

import { tr, formatPlace } from '../i18n.js';
import { formatTime } from '../storage.js';

let mountedCount = 0;
let cached = null;

function mountHud(container, humans, isSplit, totalRacers) {
  container.innerHTML = `
    ${humans.map((ship) => `
      <div class="vp-hud ${isSplit ? 'split' : ''}" data-vp="${ship.playerIndex}">
        <div class="vp-top-left">
          <div class="place-badge"><span class="place-num" data-role="place">1st</span><span class="place-of">/${totalRacers}</span></div>
          ${isSplit ? `<span class="p-tag">${ship.playerIndex === 0 ? tr('p1Tag') : tr('p2Tag')}</span>` : ''}
          <div class="gauge-stack">
            <div class="shield-box">
              <small data-role="shLabel">${tr('shieldLabel')}</small>
              <div class="shield-track"><i data-role="shFill" style="width:100%"></i></div>
            </div>
            <div class="shield-box">
              <small data-role="bLabel">${tr('boostLabel')}</small>
              <div class="shield-track boost-track"><i data-role="bFill" style="width:100%"></i></div>
            </div>
          </div>
        </div>
        <div class="vp-top-right">
          <div class="ammo-pill" data-role="ammo">✦ 12</div>
          <div class="roll-pill ready" data-role="roll">🌀 ${tr('rollReady')}</div>
        </div>
        <div class="leroy-warn" data-role="leroy" style="display:none">${tr('leroyAlert')}</div>
        <div class="vp-bottom-right">
          <div class="mach-card"><strong data-role="mach">M 0.0</strong><small data-role="pct">0%</small></div>
        </div>
        <div class="progress-bar">
          <div class="progress-fill" data-role="prog" style="width:0%"></div>
          <span class="radar-dot leroy-dot" data-role="lDot" style="display:none"></span>
          <span class="radar-dot self-dot" data-role="sDot" style="left:0%"></span>
        </div>
      </div>
    `).join('')}
    <div class="timer-chip" data-role="timer">0:00.00 · ⭐ 0</div>
    <div class="center-banner" data-role="banner" style="display:none"></div>
  `;

  cached = {
    timer: container.querySelector('[data-role="timer"]'),
    banner: container.querySelector('[data-role="banner"]'),
    vps: humans.map((ship) => {
      const root = container.querySelector(`[data-vp="${ship.playerIndex}"]`);
      return {
        place: root.querySelector('[data-role="place"]'),
        shLabel: root.querySelector('[data-role="shLabel"]'),
        shFill: root.querySelector('[data-role="shFill"]'),
        bLabel: root.querySelector('[data-role="bLabel"]'),
        bFill: root.querySelector('[data-role="bFill"]'),
        ammo: root.querySelector('[data-role="ammo"]'),
        roll: root.querySelector('[data-role="roll"]'),
        leroy: root.querySelector('[data-role="leroy"]'),
        mach: root.querySelector('[data-role="mach"]'),
        pct: root.querySelector('[data-role="pct"]'),
        prog: root.querySelector('[data-role="prog"]'),
        lDot: root.querySelector('[data-role="lDot"]'),
        sDot: root.querySelector('[data-role="sDot"]'),
      };
    }),
  };
  mountedCount = humans.length;
}

export function renderHud(container, world) {
  if (!world) {
    container.classList.add('hidden');
    container.innerHTML = '';
    mountedCount = 0;
    cached = null;
    return;
  }
  const humans = world.getHumanRacers();
  const isSplit = humans.length === 2;
  container.classList.remove('hidden');
  container.classList.toggle('split-mode', isSplit);

  if (mountedCount !== humans.length || !cached || !container.contains(cached.timer)) {
    mountHud(container, humans, isSplit, world.racers.length);
  }

  humans.forEach((ship, idx) => {
    const n = cached.vps[idx];
    if (!n) return;
    const pct = Math.min(100, Math.round(ship.progress * 100));
    const shieldPct = Math.max(0, Math.round((ship.shield / ship.maxShield) * 100));
    const boostPct = Math.max(0, Math.round(ship.boostEnergy ?? 100));
    const overheated = (ship.overheatT || 0) > 0;
    const rollReady = ship.rollCd <= 0;
    const speedMach = (ship.speed / 3800).toFixed(1);

    const pTxt = formatPlace(ship.place);
    if (n.place.textContent !== pTxt) n.place.textContent = pTxt;

    const shLbl = ship.shield <= 0 ? tr('rebootMsg') : tr('shieldLabel');
    if (n.shLabel.textContent !== shLbl) n.shLabel.textContent = shLbl;
    const sw = `${shieldPct}%`;
    if (n.shFill.style.width !== sw) n.shFill.style.width = sw;
    const sc = shieldPct < 30 ? '#ef4444' : '#38bdf8';
    if (n.shFill.style.background !== sc) n.shFill.style.background = sc;

    const bLbl = overheated ? tr('overheatMsg') : tr('boostLabel');
    if (n.bLabel.textContent !== bLbl) n.bLabel.textContent = bLbl;
    const bw = `${boostPct}%`;
    if (n.bFill.style.width !== bw) n.bFill.style.width = bw;
    const bc = overheated ? '#f97316' : (ship.boosting ? '#fde047' : '#a855f7');
    if (n.bFill.style.background !== bc) n.bFill.style.background = bc;

    const aTxt = `✦ ${ship.ammo}`;
    if (n.ammo.textContent !== aTxt) n.ammo.textContent = aTxt;
    const rCls = `roll-pill ${rollReady ? 'ready' : ''}`;
    if (n.roll.className !== rCls) n.roll.className = rCls;
    const rTxt = `🌀 ${rollReady ? tr('rollReady') : ship.rollCd.toFixed(1) + 's'}`;
    if (n.roll.textContent !== rTxt) n.roll.textContent = rTxt;

    // Distance-gated Leroy alert (fixes 2P false alert for trailing P2!)
    const leroyClose = world.leroy.active && Math.abs(world.leroy.z - ship.z) < 4500;
    const lShow = leroyClose ? '' : 'none';
    if (n.leroy.style.display !== lShow) n.leroy.style.display = lShow;

    const mTxt = `M ${speedMach}`;
    if (n.mach.textContent !== mTxt) n.mach.textContent = mTxt;
    const pcTxt = `${pct}%`;
    if (n.pct.textContent !== pcTxt) n.pct.textContent = pcTxt;
    if (n.prog.style.width !== pcTxt) n.prog.style.width = pcTxt;
    if (n.sDot.style.left !== pcTxt) n.sDot.style.left = pcTxt;

    if (world.leroy.active) {
      const lp = Math.max(0, Math.min(100, Math.round((world.leroy.z / world.level.finishDist) * 100)));
      if (n.lDot.style.display !== '') n.lDot.style.display = '';
      n.lDot.style.left = `${lp}%`;
    } else if (n.lDot.style.display !== 'none') {
      n.lDot.style.display = 'none';
    }
  });

  const tTxt = `${formatTime(world.raceTime)} · ⭐ ${world.score}`;
  if (cached.timer.textContent !== tTxt) cached.timer.textContent = tTxt;

  if (world.phase === 'countdown') {
    const num = String(Math.max(1, Math.ceil(world.countdownTimer)));
    if (cached.banner.style.display !== '') cached.banner.style.display = '';
    if (cached.banner.className !== 'center-banner') cached.banner.className = 'center-banner';
    if (cached.banner.textContent !== num) cached.banner.textContent = num;
  } else if (world.goBannerT > 0) {
    const gTxt = tr('goBanner');
    if (cached.banner.style.display !== '') cached.banner.style.display = '';
    if (cached.banner.className !== 'center-banner go') cached.banner.className = 'center-banner go';
    if (cached.banner.textContent !== gTxt) cached.banner.textContent = gTxt;
  } else if (cached.banner.style.display !== 'none') {
    cached.banner.style.display = 'none';
  }
}

export function showBanner(layer, text) {
  const el = document.createElement('div');
  el.className = 'toast-banner';
  el.textContent = text;
  layer.appendChild(el);
  while (layer.children.length > 2) layer.removeChild(layer.firstChild);
  setTimeout(() => { if (el.parentNode === layer) el.remove(); }, 1800);
}
