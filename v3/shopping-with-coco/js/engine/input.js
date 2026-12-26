import { bindHoldButton, bindPointerJoystick, isTypingTarget } from '../../../shared/engine.js';
import { hitTestIsoBox, isoUnproject } from './iso.js';

export function createInputController(canvas, cam, callbacks) {
  const keys = new Set();

  const joy = bindPointerJoystick({
    zone: document.getElementById('touchJoystick'),
    knob: document.getElementById('joyKnob'),
  });
  const sprintBtn = bindHoldButton(document.getElementById('btnTouchSprint'));
  const btnAction = document.getElementById('btnTouchAction');

  function screenToWorldDir(sx, sy) {
    const wx = sx + sy;
    const wy = sy - sx;
    const len = Math.hypot(wx, wy);
    if (len < 0.001) return { mx: 0, my: 0 };
    return { mx: wx / len, my: wy / len };
  }

  function onKeyDown(e) {
    if (isTypingTarget(e.target)) return;
    const code = e.code;
    const isRepeat = keys.has(code);
    keys.add(code);

    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }

    if (isRepeat) return;

    if (code === 'Space' || code === 'KeyE' || code === 'Enter') {
      callbacks.onAction?.(code);
    } else if (code === 'KeyG') {
      callbacks.onGrabNeeded?.();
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

  function reset() {
    keys.clear();
    joy.reset();
    sprintBtn.reset();
  }

  function onPointerDown(e) {
    if (e.button !== undefined && e.button !== 0) return;
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const level = callbacks.getLevel?.();
    if (!level) return;

    // Exact 6-vertex isometric convex hexagon hit-test (front-to-back)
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

  btnAction?.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    callbacks.onAction?.('touch');
  });

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', reset);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    reset,
    sample() {
      let sx = 0;
      let sy = 0;
      if (keys.has('ArrowLeft') || keys.has('KeyA')) sx -= 1;
      if (keys.has('ArrowRight') || keys.has('KeyD')) sx += 1;
      if (keys.has('ArrowUp') || keys.has('KeyW')) sy -= 1;
      if (keys.has('ArrowDown') || keys.has('KeyS')) sy += 1;
      if (Math.hypot(joy.state.mx, joy.state.my) > 0.1) {
        sx = joy.state.mx;
        sy = joy.state.my;
      }
      const dir = screenToWorldDir(sx, sy);
      const sprint = sprintBtn.state.held || keys.has('ShiftLeft') || keys.has('ShiftRight');
      return { mx: dir.mx, my: dir.my, sprint };
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', reset);
      canvas.removeEventListener('pointerdown', onPointerDown);
    },
  };
}
