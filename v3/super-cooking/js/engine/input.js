import { angleDiff, isTypingTarget } from '../../../shared/engine.js';

export function createInputController(canvas, callbacks) {
  let holdSpace = false;
  let holdPointer = false;
  let holdBtn = false;
  let draggingMix = false;
  let lastAngle = 0;

  function onPointerDown(e) {
    if (e.button !== undefined && e.button !== 0) return;
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const nx = px / Math.max(1, rect.width);
    const ny = py / Math.max(1, rect.height);

    holdPointer = true;
    const phase = callbacks.getPhase?.();
    if (phase === 'intro') {
      callbacks.onTapAction?.();
      return;
    }
    if (phase === 'ing') {
      callbacks.onTapCounter?.(px, py, rect.width, rect.height);
      return;
    }
    if (phase === 'act') {
      const kind = callbacks.getActKind?.();
      if (kind === 'mix') {
        draggingMix = true;
        lastAngle = Math.atan2(ny - 0.5, nx - 0.5);
      } else if (kind === 'boil') {
        // Holding fires gas burner
      } else {
        callbacks.onTapAction?.();
      }
    }
  }

  function onPointerMove(e) {
    if (!draggingMix) return;
    const rect = canvas.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height);
    const ang = Math.atan2(ny - 0.5, nx - 0.5);
    const d = angleDiff(lastAngle, ang);
    lastAngle = ang;
    callbacks.onSwirl?.(d);
  }

  function onPointerUp() {
    holdPointer = false;
    draggingMix = false;
  }

  function onKeyDown(e) {
    if (isTypingTarget(e.target)) return;
    const code = e.code;
    if (['Space', 'Enter'].includes(code)) e.preventDefault();
    if (code === 'Space' || code === 'Enter') {
      if (!e.repeat) callbacks.onTapAction?.();
      holdSpace = true;
    } else if (code === 'Escape' || code === 'KeyP') {
      callbacks.onPause?.();
    } else if (code === 'KeyM') {
      callbacks.onToggleMute?.();
    } else if (code === 'KeyN') {
      callbacks.onToggleMusic?.();
    } else if (code.startsWith('Digit')) {
      const idx = Number(code.slice(5)) - 1;
      if (idx >= 0 && idx < 6) callbacks.onPickIndex?.(idx);
    }
  }

  function onKeyUp(e) {
    if (e.code === 'Space' || e.code === 'Enter') holdSpace = false;
  }

  function onBlur() {
    holdSpace = false;
    holdPointer = false;
    holdBtn = false;
    draggingMix = false;
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);

  return {
    setHoldButton(down) {
      holdBtn = Boolean(down);
    },
    sample() {
      return { holdAction: holdSpace || holdPointer || holdBtn };
    },
  };
}
