const KEY_MAP = {
  Digit1: 0,
  Digit2: 1,
  Digit3: 2,
  Digit4: 3,
  Digit5: 4,
  Digit6: 5,
  Digit7: 6,
  Digit8: 7,
  Digit9: 8,
  KeyQ: 0,
  KeyW: 1,
  KeyE: 2,
  KeyA: 3,
  KeyS: 4,
  KeyD: 5,
  KeyZ: 6,
  KeyX: 7,
  KeyC: 8,
  Numpad7: 0,
  Numpad8: 1,
  Numpad9: 2,
  Numpad4: 3,
  Numpad5: 4,
  Numpad6: 5,
  Numpad1: 6,
  Numpad2: 7,
  Numpad3: 8,
};

export function attachInput(canvas, { onTapPoint, onTapHole, onPause, onMute }) {
  let touchActiveAt = 0;

  function toLocal(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  }

  function onTouchStart(e) {
    touchActiveAt = performance.now();
    e.preventDefault();
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      const pt = toLocal(t.clientX, t.clientY);
      onTapPoint(pt.x, pt.y);
    }
  }

  function onMouseDown(e) {
    if (e.button !== 0) return;
    if (performance.now() - touchActiveAt < 500) return;
    const pt = toLocal(e.clientX, e.clientY);
    onTapPoint(pt.x, pt.y);
  }

  function onKeyDown(e) {
    if (e.repeat) return;
    if (e.code === 'KeyP' || e.code === 'Escape') {
      e.preventDefault();
      onPause?.();
      return;
    }
    if (e.code === 'KeyM') {
      e.preventDefault();
      onMute?.();
      return;
    }
    if (Object.prototype.hasOwnProperty.call(KEY_MAP, e.code)) {
      e.preventDefault();
      onTapHole?.(KEY_MAP[e.code]);
    }
  }

  canvas.addEventListener('touchstart', onTouchStart, { passive: false });
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('keydown', onKeyDown);

  return () => {
    canvas.removeEventListener('touchstart', onTouchStart);
    canvas.removeEventListener('mousedown', onMouseDown);
    window.removeEventListener('keydown', onKeyDown);
  };
}
