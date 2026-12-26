function isTypingTarget(el) {
  if (!el || !el.tagName) return false;
  const tag = el.tagName.toUpperCase();
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
}

function bindTouchPad(prefix = '') {
  const state = {
    mx: 0,
    my: 0,
    actionHeld: false,
    dodgeQueued: false,
    specialQueued: false,
    joyPointerId: null,
    pushPointerId: null,
  };

  const joyZone = document.getElementById(prefix ? `${prefix}Joystick` : 'touchJoystick');
  const joyKnob = document.getElementById(prefix ? `${prefix}JoyKnob` : 'joyKnob');
  const btnPush = document.getElementById(prefix ? `${prefix}BtnPush` : 'btnTouchPush');
  const btnDodge = document.getElementById(prefix ? `${prefix}BtnDodge` : 'btnTouchDodge');
  const btnSpecial = document.getElementById(prefix ? `${prefix}BtnSpecial` : 'btnTouchSpecial');

  function updateKnob(clientX, clientY) {
    if (!joyZone || !joyKnob) return;
    const r = joyZone.getBoundingClientRect();
    const cx = r.left + r.width * 0.5;
    const cy = r.top + r.height * 0.5;
    const maxR = Math.max(22, r.width * 0.36);
    let dx = clientX - cx;
    let dy = clientY - cy;
    const d = Math.hypot(dx, dy);
    if (d > maxR) {
      dx = (dx / d) * maxR;
      dy = (dy / d) * maxR;
    }
    joyKnob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
    state.mx = dx / maxR;
    state.my = dy / maxR;
  }

  function resetKnob() {
    if (joyKnob) joyKnob.style.transform = 'translate(0px, 0px)';
    state.mx = 0;
    state.my = 0;
    state.joyPointerId = null;
  }

  function resetAll() {
    resetKnob();
    state.actionHeld = false;
    state.pushPointerId = null;
    btnPush?.classList.remove('active');
  }

  if (joyZone) {
    joyZone.addEventListener('pointerdown', (e) => {
      if (state.joyPointerId !== null) return;
      e.preventDefault();
      state.joyPointerId = e.pointerId;
      try { joyZone.setPointerCapture(e.pointerId); } catch {}
      updateKnob(e.clientX, e.clientY);
    });
    joyZone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== state.joyPointerId) return;
      e.preventDefault();
      updateKnob(e.clientX, e.clientY);
    });
    const endJoy = (e) => {
      if (e.pointerId !== state.joyPointerId) return;
      try { joyZone.releasePointerCapture(e.pointerId); } catch {}
      resetKnob();
    };
    joyZone.addEventListener('pointerup', endJoy);
    joyZone.addEventListener('pointercancel', endJoy);
  }

  if (btnPush) {
    btnPush.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      state.pushPointerId = e.pointerId;
      state.actionHeld = true;
      btnPush.classList.add('active');
      try { btnPush.setPointerCapture(e.pointerId); } catch {}
    });
    const endPush = (e) => {
      if (state.pushPointerId !== null && e.pointerId !== state.pushPointerId) return;
      try { btnPush.releasePointerCapture(e.pointerId); } catch {}
      state.pushPointerId = null;
      state.actionHeld = false;
      btnPush.classList.remove('active');
    };
    btnPush.addEventListener('pointerup', endPush);
    btnPush.addEventListener('pointercancel', endPush);
  }

  if (btnDodge) {
    btnDodge.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      state.dodgeQueued = true;
    });
  }

  if (btnSpecial) {
    btnSpecial.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      state.specialQueued = true;
    });
  }

  return { state, resetAll };
}

export function createInputController(callbacks) {
  const keys = new Set();
  let p1DodgeQueued = false;
  let p2DodgeQueued = false;
  let p1SpecialQueued = false;
  let p2SpecialQueued = false;

  const pad1 = bindTouchPad('');
  const pad2 = bindTouchPad('touchP2');

  function onKeyDown(e) {
    if (isTypingTarget(e.target)) return;
    const code = e.code;
    const activeGameplay = callbacks.isGameplayActive ? callbacks.isGameplayActive() : true;
    const isRepeat = keys.has(code);

    if (activeGameplay && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }

    keys.add(code);

    if (!isRepeat) {
      if (code === 'KeyP' || code === 'Escape') {
        callbacks.onPause?.();
        return;
      }
      if (code === 'KeyM') {
        callbacks.onToggleMute?.();
        return;
      }
      if (!activeGameplay) return;

      const versus = Boolean(callbacks.isVersus?.());
      if (code === 'ShiftLeft' || (!versus && code === 'ShiftRight')) {
        p1DodgeQueued = true;
      }
      if (code === 'KeyF' || code === 'KeyQ') {
        p1SpecialQueued = true;
      }
      if (versus) {
        if (code === 'Slash' || code === 'ShiftRight') {
          p2DodgeQueued = true;
        }
        if (code === 'Comma' || code === 'Quote') {
          p2SpecialQueued = true;
        }
      }
    }
  }

  function onKeyUp(e) {
    keys.delete(e.code);
  }

  function reset() {
    keys.clear();
    p1DodgeQueued = false;
    p2DodgeQueued = false;
    p1SpecialQueued = false;
    p2SpecialQueued = false;
    pad1.resetAll();
    pad2.resetAll();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', reset);

  return {
    reset,
    sample(isVersus) {
      const t1 = pad1.state;
      const t2 = pad2.state;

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
      if (Math.hypot(t1.mx, t1.my) > 0.1) {
        mx1 = t1.mx;
        my1 = t1.my;
      }
      const action1 = keys.has('Space') || keys.has('KeyE') || t1.actionHeld;
      const dodge1 = p1DodgeQueued || t1.dodgeQueued;
      const special1 = p1SpecialQueued || t1.specialQueued;
      p1DodgeQueued = false;
      p1SpecialQueued = false;
      t1.dodgeQueued = false;
      t1.specialQueued = false;

      let mx2 = 0;
      let my2 = 0;
      let action2 = false;
      let dodge2 = false;
      let special2 = false;
      if (isVersus) {
        if (keys.has('ArrowLeft')) mx2 -= 1;
        if (keys.has('ArrowRight')) mx2 += 1;
        if (keys.has('ArrowUp')) my2 -= 1;
        if (keys.has('ArrowDown')) my2 += 1;
        if (Math.hypot(t2.mx, t2.my) > 0.1) {
          mx2 = t2.mx;
          my2 = t2.my;
        }
        action2 = keys.has('Enter') || keys.has('Period') || t2.actionHeld;
        dodge2 = p2DodgeQueued || t2.dodgeQueued;
        special2 = p2SpecialQueued || t2.specialQueued;
        p2DodgeQueued = false;
        p2SpecialQueued = false;
        t2.dodgeQueued = false;
        t2.specialQueued = false;
      }

      return {
        p1: { mx: mx1, my: my1, actionHeld: action1, dodgePressed: dodge1, specialPressed: special1 },
        p2: { mx: mx2, my: my2, actionHeld: action2, dodgePressed: dodge2, specialPressed: special2 },
      };
    },
  };
}
