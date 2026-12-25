export function createInputController(callbacks) {
  const keys = new Set();
  let p1DodgeQueued = false;
  let p2DodgeQueued = false;
  const touch = {
    mx: 0,
    my: 0,
    actionHeld: false,
    dodgeQueued: false,
    joyActive: false,
    joyId: null,
  };

  function onKeyDown(e) {
    const code = e.code;
    const isRepeat = keys.has(code);
    keys.add(code);

    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }

    if (!isRepeat) {
      if (code === 'ShiftLeft' || (callbacks.isVersus?.() ? false : code === 'ShiftRight')) {
        p1DodgeQueued = true;
      }
      if (code === 'Slash' || (callbacks.isVersus?.() && code === 'ShiftRight')) {
        p2DodgeQueued = true;
      }
      if (code === 'KeyP' || code === 'Escape') {
        callbacks.onPause?.();
      } else if (code === 'KeyM') {
        callbacks.onToggleMute?.();
      }
    }
  }

  function onKeyUp(e) {
    keys.delete(e.code);
  }

  function onBlur() {
    keys.clear();
    touch.mx = 0;
    touch.my = 0;
    touch.actionHeld = false;
    touch.joyActive = false;
    touch.joyId = null;
  }

  const joyZone = document.getElementById('touchJoystick');
  const joyKnob = document.getElementById('joyKnob');
  const btnPush = document.getElementById('btnTouchPush');
  const btnDodge = document.getElementById('btnTouchDodge');

  function updateKnob(cx0, cy0) {
    if (!joyZone || !joyKnob) return;
    const r = joyZone.getBoundingClientRect();
    const cx = r.left + r.width * 0.5;
    const cy = r.top + r.height * 0.5;
    const maxR = Math.max(24, r.width * 0.36);
    let dx = cx0 - cx;
    let dy = cy0 - cy;
    const d = Math.hypot(dx, dy);
    if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
    joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    touch.mx = dx / maxR;
    touch.my = dy / maxR;
  }

  function resetKnob() {
    if (joyKnob) joyKnob.style.transform = 'translate(0px, 0px)';
    touch.mx = 0;
    touch.my = 0;
    touch.joyActive = false;
    touch.joyId = null;
  }

  if (joyZone) {
    const start = (e) => {
      e.preventDefault();
      const t = e.changedTouches ? e.changedTouches[0] : e;
      touch.joyActive = true;
      touch.joyId = t.identifier ?? 'mouse';
      updateKnob(t.clientX, t.clientY);
    };
    const move = (e) => {
      if (!touch.joyActive) return;
      e.preventDefault();
      const list = e.changedTouches ? [...e.changedTouches] : [e];
      const t = list.find((it) => (it.identifier ?? 'mouse') === touch.joyId);
      if (t) updateKnob(t.clientX, t.clientY);
    };
    const end = (e) => {
      if (!touch.joyActive) return;
      const list = e.changedTouches ? [...e.changedTouches] : [e];
      if (list.some((it) => (it.identifier ?? 'mouse') === touch.joyId)) resetKnob();
    };
    joyZone.addEventListener('touchstart', start, { passive: false });
    joyZone.addEventListener('touchmove', move, { passive: false });
    joyZone.addEventListener('touchend', end);
    joyZone.addEventListener('touchcancel', end);
    joyZone.addEventListener('pointerdown', start);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
  }

  if (btnPush) {
    const down = (e) => { e.preventDefault(); touch.actionHeld = true; btnPush.classList.add('active'); };
    const up = () => { touch.actionHeld = false; btnPush.classList.remove('active'); };
    btnPush.addEventListener('touchstart', down, { passive: false });
    btnPush.addEventListener('touchend', up);
    btnPush.addEventListener('touchcancel', up);
    btnPush.addEventListener('pointerdown', down);
    btnPush.addEventListener('pointerup', up);
    btnPush.addEventListener('pointerleave', up);
  }
  if (btnDodge) {
    btnDodge.addEventListener('touchstart', (e) => { e.preventDefault(); touch.dodgeQueued = true; }, { passive: false });
    btnDodge.addEventListener('click', (e) => { e.preventDefault(); touch.dodgeQueued = true; });
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);

  return {
    sample(isVersus) {
      let mx1 = 0;
      let my1 = 0;
      if (keys.has('KeyA')) mx1 -= 1;
      if (keys.has('KeyD')) mx1 += 1;
      if (keys.has('KeyW')) my1 -= 1;
      if (keys.has('KeyS')) my1 += 1;
      if (!isVersus) {
        if (keys.has('ArrowLeft')) mx1 -= 1;
        if (keys.has('ArrowRight')) mx1 += 1;
        if (keys.has('ArrowUp')) my1 -= 1;
        if (keys.has('ArrowDown')) my1 += 1;
      }
      if (Math.hypot(touch.mx, touch.my) > 0.1) {
        mx1 = touch.mx;
        my1 = touch.my;
      }
      const action1 = keys.has('Space') || keys.has('KeyE') || touch.actionHeld;
      const dodge1 = p1DodgeQueued || touch.dodgeQueued;
      p1DodgeQueued = false;
      touch.dodgeQueued = false;

      let mx2 = 0;
      let my2 = 0;
      let action2 = false;
      let dodge2 = false;
      if (isVersus) {
        if (keys.has('ArrowLeft')) mx2 -= 1;
        if (keys.has('ArrowRight')) mx2 += 1;
        if (keys.has('ArrowUp')) my2 -= 1;
        if (keys.has('ArrowDown')) my2 += 1;
        action2 = keys.has('Enter') || keys.has('Period');
        dodge2 = p2DodgeQueued;
        p2DodgeQueued = false;
      }

      return {
        p1: { mx: mx1, my: my1, actionHeld: action1, dodgePressed: dodge1 },
        p2: { mx: mx2, my: my2, actionHeld: action2, dodgePressed: dodge2 },
      };
    },
  };
}
