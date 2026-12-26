// Slide-friendly multi-touch controls for iPhone / iPad (incl. down for Spacecraft!).

import { tr } from '../i18n.js';

export function buildTouchControls(container, stateRef, onOpenWorldMap) {
  container.innerHTML = `
    <div class="touch-left" id="tPad">
      <button type="button" class="touch-btn" id="tLeft">◀</button>
      <button type="button" class="touch-btn" id="tRight">▶</button>
    </div>
    <div class="touch-right">
      <button type="button" class="touch-btn mini-btn" id="tWorld">🌍</button>
      <button type="button" class="touch-btn mini-btn" id="tDown" aria-label="${tr('touchDown')}">⬇</button>
      <button type="button" class="touch-btn fire-btn" id="tFire">✦ ${tr('touchFire')}</button>
      <button type="button" class="touch-btn jump-btn" id="tJump">⬆ ${tr('touchJump')}</button>
    </div>
  `;

  // Unified D-pad pointer tracking so sliding thumb ◀ ↔ ▶ works smoothly!
  const pad = container.querySelector('#tPad');
  const leftBtn = container.querySelector('#tLeft');
  const rightBtn = container.querySelector('#tRight');
  const updatePad = (clientX) => {
    const rect = pad.getBoundingClientRect();
    const mid = rect.left + rect.width * 0.5;
    stateRef.left = clientX < mid;
    stateRef.right = clientX >= mid;
    leftBtn.classList.toggle('pressed', stateRef.left);
    rightBtn.classList.toggle('pressed', stateRef.right);
  };
  const clearPad = () => {
    stateRef.left = false;
    stateRef.right = false;
    leftBtn.classList.remove('pressed');
    rightBtn.classList.remove('pressed');
  };
  pad.addEventListener('pointerdown', e => {
    e.preventDefault();
    pad.setPointerCapture?.(e.pointerId);
    updatePad(e.clientX);
  });
  pad.addEventListener('pointermove', e => {
    if (e.buttons > 0 || e.pointerType === 'touch') updatePad(e.clientX);
  });
  pad.addEventListener('pointerup', clearPad);
  pad.addEventListener('pointercancel', clearPad);

  const bind = (id, prop) => {
    const el = container.querySelector(id);
    const on = e => { e.preventDefault(); stateRef[prop] = true; el.classList.add('pressed'); };
    const off = () => { stateRef[prop] = false; el.classList.remove('pressed'); };
    el.addEventListener('pointerdown', on);
    el.addEventListener('pointerup', off);
    el.addEventListener('pointercancel', off);
    el.addEventListener('pointerleave', off);
  };
  bind('#tDown', 'down');
  bind('#tJump', 'jump');
  bind('#tFire', 'fire');
  container.querySelector('#tWorld').addEventListener('click', () => onOpenWorldMap?.());
}
