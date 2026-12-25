// Multi-touch controls for iPhone / iPad (1P full steering + drift + item + brake).

import { tr } from '../i18n.js';

export function buildTouchControls(container, stateRef, mode = '1p', stateRefP2 = null) {
  if (mode === '2p' && stateRefP2) {
    container.innerHTML = `
      <div class="touch-left" data-tp="p1">
        <button type="button" class="touch-btn steer-btn" data-p="p1" data-steer="-1">◀</button>
        <button type="button" class="touch-btn steer-btn" data-p="p1" data-steer="1">▶</button>
      </div>
      <div class="touch-right" data-tp="p1">
        <button type="button" class="touch-btn action-btn drift-btn" data-p="p1" data-hold="drift">${tr('touchDrift')}</button>
        <button type="button" class="touch-btn action-btn item-btn" data-p="p1" data-item="1">${tr('touchItem')}</button>
      </div>
      <div class="touch-left p2-top-left" style="top:54px;bottom:auto;" data-tp="p2">
        <button type="button" class="touch-btn steer-btn" data-p="p2" data-steer="-1">◀</button>
        <button type="button" class="touch-btn steer-btn" data-p="p2" data-steer="1">▶</button>
      </div>
      <div class="touch-right p2-top-right" style="top:54px;bottom:auto;" data-tp="p2">
        <button type="button" class="touch-btn action-btn drift-btn" data-p="p2" data-hold="drift">${tr('touchDrift')}</button>
        <button type="button" class="touch-btn action-btn item-btn" data-p="p2" data-item="1">${tr('touchItem')}</button>
      </div>
    `;
    const refs = { p1: stateRef, p2: stateRefP2 };
    container.querySelectorAll('[data-p][data-steer]').forEach(btn => {
      const ref = refs[btn.dataset.p];
      const dir = Number(btn.dataset.steer);
      btn.addEventListener('pointerdown', e => { e.preventDefault(); ref.steer = dir; btn.classList.add('pressed'); });
      const clr = () => { if (ref.steer === dir) ref.steer = 0; btn.classList.remove('pressed'); };
      btn.addEventListener('pointerup', clr);
      btn.addEventListener('pointercancel', clr);
    });
    container.querySelectorAll('[data-p][data-hold]').forEach(btn => {
      const ref = refs[btn.dataset.p];
      const k = btn.dataset.hold;
      btn.addEventListener('pointerdown', e => { e.preventDefault(); ref[k] = true; btn.classList.add('pressed'); });
      const clr = () => { ref[k] = false; btn.classList.remove('pressed'); };
      btn.addEventListener('pointerup', clr);
      btn.addEventListener('pointercancel', clr);
    });
    container.querySelectorAll('[data-p][data-item]').forEach(btn => {
      const ref = refs[btn.dataset.p];
      btn.addEventListener('pointerdown', e => { e.preventDefault(); ref.useItem = true; btn.classList.add('pressed'); });
      btn.addEventListener('pointerup', () => btn.classList.remove('pressed'));
      btn.addEventListener('pointercancel', () => btn.classList.remove('pressed'));
    });
    return;
  }

  container.innerHTML = `
    <div class="touch-left" id="touchSteerZone">
      <button type="button" class="touch-btn steer-btn" data-steer="-1">◀</button>
      <button type="button" class="touch-btn steer-btn" data-steer="1">▶</button>
    </div>
    <div class="touch-right">
      <button type="button" class="touch-btn action-btn brake-btn" id="touchBrake">${tr('touchBrake')}</button>
      <button type="button" class="touch-btn action-btn drift-btn" id="touchDrift">${tr('touchDrift')}</button>
      <button type="button" class="touch-btn action-btn item-btn" id="touchItem">${tr('touchItem')}</button>
    </div>
  `;

  const steerZone = container.querySelector('#touchSteerZone');
  const leftBtn = container.querySelector('[data-steer="-1"]');
  const rightBtn = container.querySelector('[data-steer="1"]');

  const setSteerFromPoint = (clientX) => {
    const rect = steerZone.getBoundingClientRect();
    const mid = rect.left + rect.width * 0.5;
    stateRef.steer = clientX < mid ? -1 : 1;
    leftBtn.classList.toggle('pressed', stateRef.steer === -1);
    rightBtn.classList.toggle('pressed', stateRef.steer === 1);
  };
  const clearSteer = () => {
    stateRef.steer = 0;
    leftBtn.classList.remove('pressed');
    rightBtn.classList.remove('pressed');
  };

  steerZone.addEventListener('pointerdown', e => {
    e.preventDefault();
    steerZone.setPointerCapture?.(e.pointerId);
    setSteerFromPoint(e.clientX);
  });
  steerZone.addEventListener('pointermove', e => {
    if (e.buttons > 0 || e.pointerType === 'touch') setSteerFromPoint(e.clientX);
  });
  steerZone.addEventListener('pointerup', clearSteer);
  steerZone.addEventListener('pointercancel', clearSteer);

  const bindHold = (el, key) => {
    el.addEventListener('pointerdown', e => {
      e.preventDefault();
      stateRef[key] = true;
      el.classList.add('pressed');
    });
    const off = () => {
      stateRef[key] = false;
      el.classList.remove('pressed');
    };
    el.addEventListener('pointerup', off);
    el.addEventListener('pointercancel', off);
    el.addEventListener('pointerleave', off);
  };

  bindHold(container.querySelector('#touchBrake'), 'brake');
  bindHold(container.querySelector('#touchDrift'), 'drift');

  const itemBtn = container.querySelector('#touchItem');
  itemBtn.addEventListener('pointerdown', e => {
    e.preventDefault();
    stateRef.useItem = true;
    itemBtn.classList.add('pressed');
  });
  itemBtn.addEventListener('pointerup', () => itemBtn.classList.remove('pressed'));
  itemBtn.addEventListener('pointercancel', () => itemBtn.classList.remove('pressed'));
}
