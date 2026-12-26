// Zero-thrash diffed Race HUD overlay for 1P & 2P split-screen viewports.
// Mounts DOM once per viewport count and updates only changed properties so
// CSS @keyframes animations and clickable item slots stay rock-solid!

import { tr, formatPlace } from '../i18n.js';
import { getItem, ITEMS } from '../data/items.js';
import { TOTAL_LAPS } from '../data/tracks.js';
import { formatTime } from '../storage.js';

let mountedMode = 0; // 0 = unmounted, 1 = 1P, 2 = 2P
let cachedNodes = null;
let itemCallbackRef = null;

function mountHud(container, humans, isSplit) {
  container.innerHTML = `
    ${humans.map((r) => `
      <div class="vp-hud ${isSplit ? 'split' : ''}" data-vp-player="${r.playerIndex}">
        <div class="vp-top-left">
          <div class="place-badge place-1" data-role="placeBadge">
            <span class="place-num" data-role="placeNum">1st</span>
            <span class="place-of">/6</span>
          </div>
          ${isSplit ? `<span class="player-tag">${r.playerIndex === 0 ? tr('p1Tag') : tr('p2Tag')}</span>` : ''}
          <div class="lap-pill">${tr('lapLabel')} <strong data-role="lapNum">1/${TOTAL_LAPS}</strong></div>
          <div class="coin-pill" title="${tr('coinLabel')}">🪙 <strong data-role="coinNum">0</strong></div>
        </div>
        <div class="incoming-alert" data-role="warn" style="display:none">⚠️ ${tr('incomingWarn')}</div>
        <button type="button" class="item-slot" data-use-item="${r.playerIndex}">
          <span class="item-emoji" data-role="itemEmoji">·</span>
        </button>
        <div class="vp-bottom-right">
          <span class="offroad-tag" data-role="offroad" style="display:none">${tr('wrongWay')}</span>
          <div class="speed-card">
            <div class="speed-num" data-role="speedNum">0 <small>km/h</small></div>
            <div class="drift-track">
              <div class="drift-fill" data-role="driftFill" style="width:0%"></div>
            </div>
          </div>
        </div>
      </div>
    `).join('')}
    <div class="race-timer-chip" data-role="timer">0:00.0</div>
    <div class="center-banner" data-role="banner" style="display:none"></div>
  `;

  container.querySelectorAll('[data-use-item]').forEach(btn => {
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      itemCallbackRef?.(Number(btn.dataset.useItem));
    });
  });

  cachedNodes = {
    timer: container.querySelector('[data-role="timer"]'),
    banner: container.querySelector('[data-role="banner"]'),
    vps: humans.map((r) => {
      const root = container.querySelector(`[data-vp-player="${r.playerIndex}"]`);
      return {
        placeBadge: root.querySelector('[data-role="placeBadge"]'),
        placeNum: root.querySelector('[data-role="placeNum"]'),
        lapNum: root.querySelector('[data-role="lapNum"]'),
        coinNum: root.querySelector('[data-role="coinNum"]'),
        warn: root.querySelector('[data-role="warn"]'),
        itemBtn: root.querySelector('[data-use-item]'),
        itemEmoji: root.querySelector('[data-role="itemEmoji"]'),
        offroad: root.querySelector('[data-role="offroad"]'),
        speedNum: root.querySelector('[data-role="speedNum"]'),
        driftFill: root.querySelector('[data-role="driftFill"]'),
      };
    }),
  };
  mountedMode = humans.length;
}

export function renderHud(container, world, onTapItem) {
  itemCallbackRef = onTapItem;
  if (!world) {
    container.classList.add('hidden');
    container.innerHTML = '';
    mountedMode = 0;
    cachedNodes = null;
    return;
  }

  const humans = world.getHumanRacers();
  const isSplit = humans.length === 2;
  container.classList.remove('hidden');
  container.classList.toggle('split-mode', isSplit);

  if (mountedMode !== humans.length || !cachedNodes || !container.contains(cachedNodes.timer)) {
    mountHud(container, humans, isSplit);
  }

  humans.forEach((r, idx) => {
    const n = cachedNodes.vps[idx];
    if (!n) return;
    const placeText = formatPlace(r.place);
    const lapDisplay = Math.min(TOTAL_LAPS, Math.max(1, r.lap));
    const kmh = Math.round(r.speed * 0.045);

    const pCls = `place-badge place-${r.place}`;
    if (n.placeBadge.className !== pCls) n.placeBadge.className = pCls;
    if (n.placeNum.textContent !== placeText) n.placeNum.textContent = placeText;
    const lapStr = `${lapDisplay}/${TOTAL_LAPS}`;
    if (n.lapNum.textContent !== lapStr) n.lapNum.textContent = lapStr;
    const cStr = String(r.coins || 0);
    if (n.coinNum.textContent !== cStr) n.coinNum.textContent = cStr;

    const warnShow = r.incomingWarn ? '' : 'none';
    if (n.warn.style.display !== warnShow) n.warn.style.display = warnShow;

    let itemIcon = '·';
    let itemCls = 'item-slot';
    if (r.itemSpinT > 0) {
      itemIcon = ITEMS[Math.floor(r.itemSpinT * 18) % ITEMS.length].icon;
      itemCls = 'item-slot spinning';
    } else if (r.item) {
      itemIcon = getItem(r.item).icon;
      itemCls = 'item-slot ready';
    }
    if (n.itemBtn.className !== itemCls) n.itemBtn.className = itemCls;
    if (n.itemEmoji.textContent !== itemIcon) n.itemEmoji.textContent = itemIcon;

    const offShow = r.offRoad ? '' : 'none';
    if (n.offroad.style.display !== offShow) n.offroad.style.display = offShow;
    const spdHtml = `${kmh} <small>km/h</small>`;
    if (n.speedNum.innerHTML !== spdHtml) n.speedNum.innerHTML = spdHtml;

    // Show Countdown Rev Charge on the drift meter during countdown!
    if (world.phase === 'countdown') {
      const revPct = Math.min(100, Math.round((r.revCharge || 0) * 100));
      n.driftFill.style.width = `${revPct}%`;
      n.driftFill.style.background = revPct > 95 ? '#ef4444' : revPct >= 80 ? '#f472b6' : revPct >= 55 ? '#38bdf8' : '#fde047';
    } else {
      const driftPct = r.driftActive ? Math.min(100, Math.round((r.driftTime / 2.3) * 100)) : 0;
      n.driftFill.style.width = `${driftPct}%`;
      n.driftFill.style.background = r.driftTier === 3 ? '#f472b6' : r.driftTier === 2 ? '#fb923c' : '#38bdf8';
    }
  });

  const tStr = formatTime(world.raceTime);
  if (cachedNodes.timer.textContent !== tStr) cachedNodes.timer.textContent = tStr;

  if (world.phase === 'countdown') {
    const num = Math.max(1, Math.ceil(world.countdownTimer));
    const bCls = `center-banner countdown-pop c-${num}`;
    if (cachedNodes.banner.style.display !== '') cachedNodes.banner.style.display = '';
    if (cachedNodes.banner.className !== bCls) cachedNodes.banner.className = bCls;
    if (cachedNodes.banner.textContent !== String(num)) cachedNodes.banner.textContent = String(num);
  } else if (world.goBannerT > 0) {
    const bCls = 'center-banner go-pop';
    if (cachedNodes.banner.style.display !== '') cachedNodes.banner.style.display = '';
    if (cachedNodes.banner.className !== bCls) cachedNodes.banner.className = bCls;
    const goTxt = tr('goBanner');
    if (cachedNodes.banner.textContent !== goTxt) cachedNodes.banner.textContent = goTxt;
  } else if (cachedNodes.banner.style.display !== 'none') {
    cachedNodes.banner.style.display = 'none';
  }
}

export function showBanner(layer, text, styleClass = '') {
  const el = document.createElement('div');
  el.className = `toast-banner ${styleClass}`.trim();
  el.textContent = text;
  layer.appendChild(el);
  while (layer.children.length > 2) layer.removeChild(layer.firstChild);
  setTimeout(() => { if (el.parentNode === layer) el.remove(); }, 1800);
}
