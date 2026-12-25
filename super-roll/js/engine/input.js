export function createInputController(callbacks) {
  const keys = new Set();
  const touch = { left: false, right: false, jumpHeld: false };

  function onKeyDown(e) {
    const code = e.code;
    const rep = keys.has(code);
    keys.add(code);
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(code)) e.preventDefault();
    if (!rep) {
      if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') callbacks.onJump?.();
      else if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyS' || code === 'ArrowDown') callbacks.onDash?.();
      else if (code === 'KeyR') callbacks.onRestart?.();
      else if (code === 'KeyP' || code === 'Escape') callbacks.onPause?.();
      else if (code === 'KeyM') callbacks.onToggleMute?.();
    }
  }
  function onKeyUp(e) { keys.delete(e.code); }
  function onBlur() { keys.clear(); touch.left = false; touch.right = false; touch.jumpHeld = false; }

  function bindHold(id, prop, onDown = null) {
    const el = document.getElementById(id);
    if (!el) return;
    const down = (e) => { e.preventDefault(); if (prop) touch[prop] = true; onDown?.(); };
    const up = () => { if (prop) touch[prop] = false; };
    el.addEventListener('touchstart', down, { passive: false });
    el.addEventListener('touchend', up);
    el.addEventListener('touchcancel', up);
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointerleave', up);
  }
  bindHold('btnLeft', 'left');
  bindHold('btnRight', 'right');
  bindHold('btnJump', 'jumpHeld', () => callbacks.onJump?.());
  bindHold('btnDash', null, () => callbacks.onDash?.());

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);

  return {
    sample() {
      const right = keys.has('ArrowRight') || keys.has('KeyD') || touch.right;
      const left = keys.has('ArrowLeft') || keys.has('KeyA') || touch.left;
      const steer = (right ? 1 : 0) - (left ? 1 : 0);
      const jumpHeld = keys.has('Space') || keys.has('ArrowUp') || keys.has('KeyW') || touch.jumpHeld;
      return { steer, jumpHeld };
    },
  };
}
