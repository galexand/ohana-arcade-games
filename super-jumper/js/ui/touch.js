// Multi-touch controls for iPhone / iPad.

import { tr } from '../i18n.js';

export function buildTouchControls(container, stateRef, onOpenWorldMap) {
  container.innerHTML = `
    <div class="touch-left">
      <button type="button" class="touch-btn" id="tLeft">◀</button>
      <button type="button" class="touch-btn" id="tRight">▶</button>
    </div>
    <div class="touch-right">
      <button type="button" class="touch-btn mini-btn" id="tWorld">🌍</button>
      <button type="button" class="touch-btn fire-btn" id="tFire">✦ ${tr('touchFire')}</button>
      <button type="button" class="touch-btn jump-btn" id="tJump">⬆ ${tr('touchJump')}</button>
    </div>
  `;

  const bind = (id, prop) => {
    const el = container.querySelector(id);
    const on = e => { e.preventDefault(); stateRef[prop] = true; el.classList.add('pressed'); };
    const off = () => { stateRef[prop] = false; el.classList.remove('pressed'); };
    el.addEventListener('pointerdown', on);
    el.addEventListener('pointerup', off);
    el.addEventListener('pointercancel', off);
    el.addEventListener('pointerleave', off);
  };
  bind('#tLeft', 'left');
  bind('#tRight', 'right');
  bind('#tJump', 'jump');
  bind('#tFire', 'fire');
  container.querySelector('#tWorld').addEventListener('click', () => onOpenWorldMap?.());
}
