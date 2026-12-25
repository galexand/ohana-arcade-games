import { hitTestIsoBox, isoUnproject } from './iso.js';

export function createInputController(canvas, cam, callbacks) {
  const keys = new Set();
  const touch = {
    mx: 0,
    my: 0,
    sprint: false,
    joyActive: false,
    joyId: null,
  };

  function screenToWorldDir(sx, sy) {
    // Convert screen-space WASD/joystick direction into isometric world axes:
    // screen right (+x)  -> world (+1, -1)
    // screen down  (+y)  -> world (+1, +1)
    const wx = sx + sy;
    const wy = sy - sx;
    const len = Math.hypot(wx, wy);
    if (len < 0.001) return { mx: 0, my: 0 };
    return { mx: wx / len, my: wy / len };
  }

  function onKeyDown(e) {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    const code = e.code;
    keys.add(code);

    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }

    if (code === 'Space' || code === 'KeyE' || code === 'Enter') {
      callbacks.onAction?.(code);
    } else if (code === 'Escape' || code === 'KeyP') {
      callbacks.onEscape?.();
    } else if (code === 'KeyM') {
      callbacks.onToggleMute?.();
    } else if (code.startsWith('Digit')) {
      const n = Number(code.slice(5));
      if (n >= 1 && n <= 9) callbacks.onDigit?.(n);
    }
  }

  function onKeyUp(e) {
    keys.delete(e.code);
  }

  function onBlur() {
    keys.clear();
    touch.mx = 0;
    touch.my = 0;
    touch.sprint = false;
    touch.joyActive = false;
    touch.joyId = null;
  }

  function onPointerDown(e) {
    if (e.button !== undefined && e.button !== 0) return;
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const level = callbacks.getLevel?.();
    if (!level) return;

    // Hit-test shelves front-to-back using isometric volume bounds
    let hitShelf = null;
    let bestKey = -Infinity;
    for (const s of level.shelves) {
      if (hitTestIsoBox(sx, sy, s, cam)) {
        const k = s.x + s.w * 0.5 + s.y + s.h * 0.5;
        if (k > bestKey) {
          bestKey = k;
          hitShelf = s;
        }
      }
    }
    if (hitShelf) {
      callbacks.onTapShelf?.(hitShelf);
      return;
    }

    if (hitTestIsoBox(sx, sy, level.checkout, cam)) {
      callbacks.onTapCheckout?.();
      return;
    }

    const pt = isoUnproject(sx, sy, cam);
    if (pt.wx >= 0 && pt.wx <= level.width && pt.wy >= 0 && pt.wy <= level.height) {
      callbacks.onTapFloor?.(pt.wx, pt.wy);
    }
  }

  // Bind touch joystick & buttons
  const joyZone = document.getElementById('touchJoystick');
  const joyKnob = document.getElementById('joyKnob');
  const btnSprint = document.getElementById('btnTouchSprint');
  const btnAction = document.getElementById('btnTouchAction');

  function updateKnob(clientX, clientY) {
    if (!joyZone || !joyKnob) return;
    const rect = joyZone.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const maxR = Math.max(24, rect.width * 0.36);
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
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

  function onJoyStart(e) {
    e.preventDefault();
    const t = e.changedTouches ? e.changedTouches[0] : e;
    touch.joyActive = true;
    touch.joyId = t.identifier ?? 'mouse';
    updateKnob(t.clientX, t.clientY);
  }
  function onJoyMove(e) {
    if (!touch.joyActive) return;
    e.preventDefault();
    const list = e.changedTouches ? [...e.changedTouches] : [e];
    const t = list.find((item) => (item.identifier ?? 'mouse') === touch.joyId);
    if (t) updateKnob(t.clientX, t.clientY);
  }
  function onJoyEnd(e) {
    if (!touch.joyActive) return;
    const list = e.changedTouches ? [...e.changedTouches] : [e];
    if (list.some((item) => (item.identifier ?? 'mouse') === touch.joyId)) {
      resetKnob();
    }
  }

  if (joyZone) {
    joyZone.addEventListener('touchstart', onJoyStart, { passive: false });
    joyZone.addEventListener('touchmove', onJoyMove, { passive: false });
    joyZone.addEventListener('touchend', onJoyEnd);
    joyZone.addEventListener('touchcancel', onJoyEnd);
    joyZone.addEventListener('pointerdown', onJoyStart);
    window.addEventListener('pointermove', onJoyMove);
    window.addEventListener('pointerup', onJoyEnd);
  }

  if (btnSprint) {
    const startSp = (e) => { e.preventDefault(); touch.sprint = true; btnSprint.classList.add('active'); };
    const endSp = () => { touch.sprint = false; btnSprint.classList.remove('active'); };
    btnSprint.addEventListener('touchstart', startSp, { passive: false });
    btnSprint.addEventListener('touchend', endSp);
    btnSprint.addEventListener('touchcancel', endSp);
    btnSprint.addEventListener('pointerdown', startSp);
    btnSprint.addEventListener('pointerup', endSp);
    btnSprint.addEventListener('pointerleave', endSp);
  }

  if (btnAction) {
    btnAction.addEventListener('click', (e) => {
      e.preventDefault();
      callbacks.onAction?.('touch');
    });
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    sample() {
      let sx = 0;
      let sy = 0;
      if (keys.has('ArrowLeft') || keys.has('KeyA')) sx -= 1;
      if (keys.has('ArrowRight') || keys.has('KeyD')) sx += 1;
      if (keys.has('ArrowUp') || keys.has('KeyW')) sy -= 1;
      if (keys.has('ArrowDown') || keys.has('KeyS')) sy += 1;
      if (Math.hypot(touch.mx, touch.my) > 0.1) {
        sx = touch.mx;
        sy = touch.my;
      }
      const dir = screenToWorldDir(sx, sy);
      const sprint = touch.sprint || keys.has('ShiftLeft') || keys.has('ShiftRight');
      return { mx: dir.mx, my: dir.my, sprint };
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      canvas.removeEventListener('pointerdown', onPointerDown);
    },
  };
}
