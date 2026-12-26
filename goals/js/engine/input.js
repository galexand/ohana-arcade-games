export function createInputController(canvas, callbacks) {
  const keys = new Set();
  let dragging = false;
  let startX = 0;
  let startY = 0;
  let curX = 0;
  let curY = 0;
  let path = [];

  function computeDrag() {
    const minDim = Math.min(window.innerWidth, window.innerHeight);
    const dx = curX - startX;
    const dy = curY - startY;
    const aimX = Math.max(-1.25, Math.min(1.25, dx / (minDim * 0.36)));
    const power = Math.max(0.05, Math.min(1, -dy / (minDim * 0.36)));
    let maxPerp = 0;
    let sign = 1;
    const lineLen = Math.hypot(dx, dy) || 1;
    for (const p of path) {
      const cross = (dx * (p.y - startY) - dy * (p.x - startX)) / lineLen;
      if (Math.abs(cross) > Math.abs(maxPerp)) {
        maxPerp = cross;
        sign = cross >= 0 ? 1 : -1;
      }
    }
    const curveAmt = Math.max(0, Math.min(1, Math.abs(maxPerp) / (minDim * 0.12)));
    return { aimX, power, curveAmt, curveSign: sign };
  }

  function onPointerDown(e) {
    if (e.button !== undefined && e.button !== 0) return;
    if (!callbacks.canAim?.()) return;
    const r = canvas.getBoundingClientRect();
    dragging = true;
    startX = curX = e.clientX - r.left;
    startY = curY = e.clientY - r.top;
    path = [{ x: startX, y: startY }];
  }
  function onPointerMove(e) {
    if (!dragging) return;
    const r = canvas.getBoundingClientRect();
    curX = e.clientX - r.left;
    curY = e.clientY - r.top;
    path.push({ x: curX, y: curY });
    if (path.length > 50) path.shift();
    callbacks.onAimUpdate?.(computeDrag());
  }
  function onPointerUp() {
    if (!dragging) return;
    dragging = false;
    if (Math.hypot(curX - startX, curY - startY) >= 22) {
      callbacks.onShoot?.(computeDrag());
    }
  }

  function onKeyDown(e) {
    const code = e.code;
    keys.add(code);
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(code)) e.preventDefault();
    if (code === 'Space' || code === 'Enter') {
      if (!e.repeat) callbacks.onKeyShoot?.();
    } else if (code === 'KeyQ' && !e.repeat) {
      callbacks.onCurve?.(-1);
    } else if (code === 'KeyE' && !e.repeat) {
      callbacks.onCurve?.(1);
    } else if (code === 'KeyC' && !e.repeat) {
      callbacks.onToggleCurve?.();
    } else if (code === 'KeyP' || code === 'Escape') {
      callbacks.onPause?.();
    } else if (code === 'KeyM') {
      callbacks.onToggleMute?.();
    }
  }
  function onKeyUp(e) { keys.delete(e.code); }

  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  return {
    sampleKeyAim() {
      return {
        dx: (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0),
        dy: (keys.has('ArrowUp') || keys.has('KeyW') ? 1 : 0) - (keys.has('ArrowDown') || keys.has('KeyS') ? 1 : 0),
      };
    },
    isDragging() { return dragging; },
  };
}
