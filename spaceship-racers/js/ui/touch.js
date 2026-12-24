// Multi-touch controls for iPhone / iPad.

import { tr } from '../i18n.js';

export function buildTouchControls(container, stateRef) {
  container.innerHTML = `
    <div class="touch-left" id="srSteer">
      <button type="button" class="touch-btn" data-dir="-1">◀</button>
      <button type="button" class="touch-btn" data-dir="1">▶</button>
    </div>
    <div class="touch-right">
      <button type="button" class="touch-btn roll-btn" id="srRoll">🌀 ${tr('touchRoll')}</button>
      <button type="button" class="touch-btn laser-btn" id="srLaser">✦ ${tr('touchLaser')}</button>
    </div>
  `;

  const zone = container.querySelector('#srSteer');
  const setFrom = (x) => {
    const r = zone.getBoundingClientRect();
    stateRef.steer = x < r.left + r.width / 2 ? -1 : 1;
  };
  zone.addEventListener('pointerdown', e => { e.preventDefault(); setFrom(e.clientX); });
  zone.addEventListener('pointermove', e => { if (e.buttons > 0 || e.pointerType === 'touch') setFrom(e.clientX); });
  zone.addEventListener('pointerup', () => { stateRef.steer = 0; });
  zone.addEventListener('pointercancel', () => { stateRef.steer = 0; });

  const rollBtn = container.querySelector('#srRoll');
  rollBtn.addEventListener('pointerdown', e => { e.preventDefault(); stateRef.roll = true; });
  const laserBtn = container.querySelector('#srLaser');
  laserBtn.addEventListener('pointerdown', e => { e.preventDefault(); stateRef.fire = true; });
  laserBtn.addEventListener('pointerup', () => { stateRef.fire = false; });
  laserBtn.addEventListener('pointercancel', () => { stateRef.fire = false; });
}
