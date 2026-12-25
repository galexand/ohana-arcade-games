// Pointer-captured multi-touch controls for iPhone / iPad (1P & dual-viewport 2P + BOOST!).

import { tr } from '../i18n.js';

function bindHold(el, stateRef, key) {
  const off = () => { stateRef[key] = false; el.classList.remove('pressed'); };
  el.addEventListener('pointerdown', e => {
    e.preventDefault();
    el.setPointerCapture?.(e.pointerId);
    stateRef[key] = true;
    el.classList.add('pressed');
  });
  el.addEventListener('pointerup', off);
  el.addEventListener('pointercancel', off);
  el.addEventListener('lostpointercapture', off);
}

function bindSteerZone(zone, stateRef) {
  const setFrom = (x) => {
    const r = zone.getBoundingClientRect();
    stateRef.steer = x < r.left + r.width / 2 ? -1 : 1;
  };
  const off = () => { stateRef.steer = 0; };
  zone.addEventListener('pointerdown', e => {
    e.preventDefault();
    zone.setPointerCapture?.(e.pointerId);
    setFrom(e.clientX);
  });
  zone.addEventListener('pointermove', e => {
    if (e.buttons > 0 || e.pointerType === 'touch') setFrom(e.clientX);
  });
  zone.addEventListener('pointerup', off);
  zone.addEventListener('pointercancel', off);
  zone.addEventListener('lostpointercapture', off);
}

export function buildTouchControls(container, stateRef, mode = '1p', stateRefP2 = null) {
  if (mode === '2p' && stateRefP2) {
    container.innerHTML = `
      <div class="touch-left p2-top-left" data-tp="p2" id="srSteer2">
        <button type="button" class="touch-btn" data-dir="-1">◀</button>
        <button type="button" class="touch-btn" data-dir="1">▶</button>
      </div>
      <div class="touch-right p2-top-right" data-tp="p2">
        <button type="button" class="touch-btn boost-btn" id="srBoost2">🔥 ${tr('touchBoost')}</button>
        <button type="button" class="touch-btn roll-btn" id="srRoll2">🌀 ${tr('touchRoll')}</button>
        <button type="button" class="touch-btn laser-btn" id="srLaser2">✦ ${tr('touchLaser')}</button>
      </div>
      <div class="touch-left" data-tp="p1" id="srSteer">
        <button type="button" class="touch-btn" data-dir="-1">◀</button>
        <button type="button" class="touch-btn" data-dir="1">▶</button>
      </div>
      <div class="touch-right" data-tp="p1">
        <button type="button" class="touch-btn boost-btn" id="srBoost">🔥 ${tr('touchBoost')}</button>
        <button type="button" class="touch-btn roll-btn" id="srRoll">🌀 ${tr('touchRoll')}</button>
        <button type="button" class="touch-btn laser-btn" id="srLaser">✦ ${tr('touchLaser')}</button>
      </div>
    `;
    bindSteerZone(container.querySelector('#srSteer'), stateRef);
    bindHold(container.querySelector('#srBoost'), stateRef, 'gas');
    bindHold(container.querySelector('#srLaser'), stateRef, 'fire');
    container.querySelector('#srRoll').addEventListener('pointerdown', e => { e.preventDefault(); stateRef.roll = true; });

    bindSteerZone(container.querySelector('#srSteer2'), stateRefP2);
    bindHold(container.querySelector('#srBoost2'), stateRefP2, 'gas');
    bindHold(container.querySelector('#srLaser2'), stateRefP2, 'fire');
    container.querySelector('#srRoll2').addEventListener('pointerdown', e => { e.preventDefault(); stateRefP2.roll = true; });
    return;
  }

  container.innerHTML = `
    <div class="touch-left" id="srSteer">
      <button type="button" class="touch-btn" data-dir="-1">◀</button>
      <button type="button" class="touch-btn" data-dir="1">▶</button>
    </div>
    <div class="touch-right">
      <button type="button" class="touch-btn boost-btn" id="srBoost">🔥 ${tr('touchBoost')}</button>
      <button type="button" class="touch-btn roll-btn" id="srRoll">🌀 ${tr('touchRoll')}</button>
      <button type="button" class="touch-btn laser-btn" id="srLaser">✦ ${tr('touchLaser')}</button>
    </div>
  `;

  bindSteerZone(container.querySelector('#srSteer'), stateRef);
  bindHold(container.querySelector('#srBoost'), stateRef, 'gas');
  bindHold(container.querySelector('#srLaser'), stateRef, 'fire');
  container.querySelector('#srRoll').addEventListener('pointerdown', e => {
    e.preventDefault();
    stateRef.roll = true;
  });
}
