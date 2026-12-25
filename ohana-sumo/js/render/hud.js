import { getFighterDef } from '../data/fighters.js';
import { t } from '../i18n.js';

export function createHudController(callbacks) {
  const hudTop = document.getElementById('hudTop');
  const p1Badge = document.getElementById('p1Badge');
  const p2Badge = document.getElementById('p2Badge');
  const hudRound = document.getElementById('hudRound');
  const hudTimer = document.getElementById('hudTimer');
  const btnMute = document.getElementById('btnMute');
  const btnPause = document.getElementById('btnPause');

  const controlsHint = document.getElementById('hudControls');
  const touchJoystick = document.getElementById('touchJoystick');
  const touchActions = document.getElementById('touchActions');
  const btnTouchPush = document.getElementById('btnTouchPush');
  const btnTouchDodge = document.getElementById('btnTouchDodge');

  btnMute?.addEventListener('click', () => callbacks.onToggleMute?.());
  btnPause?.addEventListener('click', () => callbacks.onPause?.());

  function badgeHtml(f, label) {
    const def = getFighterDef(f.id);
    const wins = f.slot === 'p1' ? callbacks.getWins().p1 : callbacks.getWins().p2;
    const pips = [0, 1].map((i) => `<span class="pip${i < wins ? ' won' : ''}" style="--c:${def.accent}"></span>`).join('');
    return `
      <span class="f-icon">${def.icon}</span>
      <span class="f-meta">
        <strong>${t(def.nameKey)} <small>${label}</small></strong>
        <span class="pips">${pips}</span>
      </span>
    `;
  }

  let lastKey = '';

  function update(state, isMuted) {
    const active = state.phase !== 'title' && state.phase !== 'matchEnd';
    hudTop.hidden = !active;
    controlsHint.hidden = !active || window.innerWidth <= 900;

    const showTouch = (state.phase === 'round' || state.phase === 'count') &&
      state.mode !== 'versus' &&
      (window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 900);
    if (touchJoystick) touchJoystick.hidden = !showTouch;
    if (touchActions) touchActions.hidden = !showTouch;
    if (btnTouchPush) btnTouchPush.textContent = `⚡ ${t('touchPush')}`;
    if (btnTouchDodge) btnTouchDodge.textContent = `💨 ${t('touchDodge')}`;

    if (btnMute) btnMute.textContent = isMuted ? '🔇' : '🔊';
    if (!active) return;

    const secsLeft = Math.max(0, Math.ceil(state.arena.tideStartSec - state.roundT));
    const timerTxt = state.shrinking ? `🌊 ${t('tideWarning')}` : `${secsLeft}s`;
    const roundTxt = state.mode === 'tournament'
      ? `${t('stageLabel', { n: state.stage + 1 })} • ${t('roundLabel', { n: state.round })}`
      : t('roundLabel', { n: state.round });

    const key = `${state.p1.id}|${state.p2.id}|${state.wins.p1}|${state.wins.p2}|${roundTxt}|${timerTxt}|${state.mode}`;
    if (key !== lastKey) {
      lastKey = key;
      p1Badge.innerHTML = badgeHtml(state.p1, t('p1Label'));
      p2Badge.innerHTML = badgeHtml(state.p2, state.mode === 'versus' ? t('p2Label') : t('cpuLabel'));
      hudRound.textContent = roundTxt;
      hudTimer.textContent = timerTxt;
      hudTimer.classList.toggle('urgent', state.shrinking || secsLeft <= 10);
      controlsHint.textContent = state.mode === 'versus' ? t('controls2p') : t('controls1p');
    }
  }

  return {
    update,
    invalidate() { lastKey = ''; },
  };
}
