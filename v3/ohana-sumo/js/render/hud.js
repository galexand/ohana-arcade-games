import { getFighterDef, TOURNAMENT_LADDER } from '../data/fighters.js';
import { t } from '../i18n.js';

function createBadgeView(container) {
  if (!container) return null;
  container.textContent = '';

  const iconEl = document.createElement('span');
  iconEl.className = 'f-icon';

  const metaEl = document.createElement('span');
  metaEl.className = 'f-meta';

  const titleEl = document.createElement('strong');
  const nameNode = document.createTextNode('');
  const spaceNode = document.createTextNode(' ');
  const roleEl = document.createElement('small');
  titleEl.append(nameNode, spaceNode, roleEl);

  const rowEl = document.createElement('span');
  rowEl.className = 'f-subrow';

  const pipsEl = document.createElement('span');
  pipsEl.className = 'pips';
  const pip0 = document.createElement('span');
  pip0.className = 'pip';
  const pip1 = document.createElement('span');
  pip1.className = 'pip';
  pipsEl.append(pip0, pip1);

  const kiaiWrap = document.createElement('span');
  kiaiWrap.className = 'kiai-bar';
  const kiaiFill = document.createElement('span');
  kiaiFill.className = 'kiai-fill';
  kiaiWrap.appendChild(kiaiFill);

  rowEl.append(pipsEl, kiaiWrap);
  metaEl.append(titleEl, rowEl);
  container.append(iconEl, metaEl);

  return {
    iconEl,
    nameNode,
    roleEl,
    pips: [pip0, pip1],
    kiaiWrap,
    kiaiFill,
    lastMetaKey: '',
    lastKiaiPct: -1,
    lastKiaiMax: false,
  };
}

export function createHudController(callbacks) {
  const hudTop = document.getElementById('hudTop');
  const p1View = createBadgeView(document.getElementById('p1Badge'));
  const p2View = createBadgeView(document.getElementById('p2Badge'));
  const hudRound = document.getElementById('hudRound');
  const hudTimer = document.getElementById('hudTimer');
  const btnMusic = document.getElementById('btnMusic');
  const btnMute = document.getElementById('btnMute');
  const btnPause = document.getElementById('btnPause');
  const hudHome = document.querySelector('.hud-home');

  const controlsHint = document.getElementById('hudControls');
  const touchJoystick = document.getElementById('touchJoystick');
  const touchActions = document.getElementById('touchActions');
  const btnTouchPush = document.getElementById('btnTouchPush');
  const btnTouchDodge = document.getElementById('btnTouchDodge');
  const btnTouchSpecial = document.getElementById('btnTouchSpecial');

  const touchP2Joystick = document.getElementById('touchP2Joystick');
  const touchP2Actions = document.getElementById('touchP2Actions');
  const btnP2Push = document.getElementById('touchP2BtnPush');
  const btnP2Dodge = document.getElementById('touchP2BtnDodge');
  const btnP2Special = document.getElementById('touchP2BtnSpecial');

  btnMusic?.addEventListener('click', () => callbacks.onToggleMusic?.());
  btnMute?.addEventListener('click', () => callbacks.onToggleMute?.());
  btnPause?.addEventListener('click', () => callbacks.onPause?.());

  // Cache coarse-pointer media query once instead of polling matchMedia at 60Hz
  let isCoarsePointer = false;
  if (typeof window !== 'undefined' && window.matchMedia) {
    const mql = window.matchMedia('(pointer: coarse)');
    isCoarsePointer = mql.matches;
    mql.addEventListener?.('change', (e) => { isCoarsePointer = e.matches; });
  }

  let lastTopHidden = null;
  let lastHintHidden = null;
  let lastTouch1Hidden = null;
  let lastTouch2Hidden = null;
  let lastTouchSplit = null;
  let lastStaticKey = '';
  let lastAudioKey = '';
  let lastP1SpecialReady = null;
  let lastP2SpecialReady = null;

  function updateBadge(view, f, wins, roleLabel) {
    if (!view) return;
    const metaKey = `${f.id}|${wins}|${roleLabel}`;
    if (metaKey !== view.lastMetaKey) {
      view.lastMetaKey = metaKey;
      const def = getFighterDef(f.id);
      view.iconEl.textContent = def.icon;
      view.nameNode.nodeValue = t(def.nameKey);
      view.roleEl.textContent = roleLabel;
      for (let i = 0; i < 2; i++) {
        view.pips[i].style.setProperty('--c', def.accent);
        view.pips[i].classList.toggle('won', i < wins);
      }
    }
    const pct = Math.round(Math.min(100, Math.max(0, f.kiai || 0)));
    if (pct !== view.lastKiaiPct) {
      view.lastKiaiPct = pct;
      view.kiaiFill.style.width = `${pct}%`;
    }
    const isMax = pct >= 100;
    if (isMax !== view.lastKiaiMax) {
      view.lastKiaiMax = isMax;
      view.kiaiWrap.classList.toggle('max', isMax);
    }
  }

  function update(state, isMuted, isMusicMuted = false) {
    const active = state.phase !== 'title' && state.phase !== 'matchEnd';
    if (hudTop && lastTopHidden !== !active) {
      lastTopHidden = !active;
      hudTop.hidden = !active;
    }

    const narrowOrTouch = isCoarsePointer || window.innerWidth <= 900;
    const hideHint = !active || narrowOrTouch;
    if (controlsHint && lastHintHidden !== hideHint) {
      lastHintHidden = hideHint;
      controlsHint.hidden = hideHint;
    }

    const inBout = state.phase === 'round' || state.phase === 'count';
    const showTouch1 = inBout && narrowOrTouch;
    const showTouch2 = inBout && narrowOrTouch && state.mode === 'versus';

    if (lastTouch1Hidden !== !showTouch1) {
      lastTouch1Hidden = !showTouch1;
      if (touchJoystick) touchJoystick.hidden = !showTouch1;
      if (touchActions) touchActions.hidden = !showTouch1;
    }
    if (lastTouch2Hidden !== !showTouch2) {
      lastTouch2Hidden = !showTouch2;
      if (touchP2Joystick) touchP2Joystick.hidden = !showTouch2;
      if (touchP2Actions) touchP2Actions.hidden = !showTouch2;
    }
    if (lastTouchSplit !== showTouch2) {
      lastTouchSplit = showTouch2;
      document.body.classList.toggle('versus-touch', showTouch2);
    }

    const p1Ready = (state.p1.kiai || 0) >= 100;
    if (btnTouchSpecial && p1Ready !== lastP1SpecialReady) {
      lastP1SpecialReady = p1Ready;
      btnTouchSpecial.classList.toggle('ready', p1Ready);
    }
    const p2Ready = (state.p2.kiai || 0) >= 100;
    if (btnP2Special && p2Ready !== lastP2SpecialReady) {
      lastP2SpecialReady = p2Ready;
      btnP2Special.classList.toggle('ready', p2Ready);
    }

    const audioKey = `${isMuted ? 1 : 0}|${isMusicMuted ? 1 : 0}|${t('pause')}`;
    if (audioKey !== lastAudioKey) {
      lastAudioKey = audioKey;
      if (btnMute) {
        btnMute.textContent = isMuted ? '🔇' : '🔊';
        const lbl = isMuted ? t('unmute') : t('mute');
        btnMute.setAttribute('aria-label', lbl);
        btnMute.title = lbl;
      }
      if (btnMusic) {
        const musicOff = isMuted || isMusicMuted;
        btnMusic.textContent = musicOff ? '🎵' : '🎶';
        btnMusic.classList.toggle('off', musicOff);
        const mLbl = musicOff ? t('musicOff') : t('musicOn');
        btnMusic.setAttribute('aria-label', mLbl);
        btnMusic.title = mLbl;
      }
      if (btnPause) {
        btnPause.setAttribute('aria-label', t('pause'));
        btnPause.title = t('pause');
      }
      if (hudHome) {
        hudHome.title = t('backToHub');
      }
      const pushTxt = `⚡ ${t('touchPush')}`;
      const dodgeTxt = `💨 ${t('touchDodge')}`;
      const specTxt = `🔥 ${t('touchSpecial')}`;
      if (btnTouchPush) btnTouchPush.textContent = pushTxt;
      if (btnTouchDodge) btnTouchDodge.textContent = dodgeTxt;
      if (btnTouchSpecial) btnTouchSpecial.textContent = specTxt;
      if (btnP2Push) btnP2Push.textContent = pushTxt;
      if (btnP2Dodge) btnP2Dodge.textContent = dodgeTxt;
      if (btnP2Special) btnP2Special.textContent = specTxt;
    }

    if (!active) return;

    updateBadge(p1View, state.p1, state.wins.p1, t('p1Label'));
    updateBadge(p2View, state.p2, state.wins.p2, state.mode === 'versus' ? t('p2Label') : t('cpuLabel'));

    const secsLeft = Math.max(0, Math.ceil(state.arena.tideStartSec - state.roundT));
    const timerTxt = state.shrinking ? `🌊 ${t('tideWarning')}` : `${secsLeft}s`;
    const roundTxt = state.mode === 'tournament'
      ? `${t('stageLabel', { n: state.stage + 1, total: TOURNAMENT_LADDER.length })} • ${t('roundLabel', { n: state.round })}`
      : t('roundLabel', { n: state.round });
    const urgent = state.shrinking || secsLeft <= 10;

    const staticKey = `${roundTxt}|${timerTxt}|${urgent ? 1 : 0}|${state.mode}`;
    if (staticKey !== lastStaticKey) {
      lastStaticKey = staticKey;
      if (hudRound) hudRound.textContent = roundTxt;
      if (hudTimer) {
        hudTimer.textContent = timerTxt;
        hudTimer.classList.toggle('urgent', urgent);
      }
      if (controlsHint) {
        controlsHint.textContent = state.mode === 'versus' ? t('controls2p') : t('controls1p');
      }
    }
  }

  return {
    update,
    invalidate() {
      lastStaticKey = '';
      lastAudioKey = '';
      if (p1View) p1View.lastMetaKey = '';
      if (p2View) p2View.lastMetaKey = '';
    },
  };
}
