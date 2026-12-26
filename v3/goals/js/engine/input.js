export function createInputController(canvas, callbacks) {
  const keys = new Set();
  let dragging = false;
  let activePointerId = null;
  let preDragState = null;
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
        // True WYSIWYG gesture curve: bowing finger right launches ball right & curls back left!
        sign = cross >= 0 ? -1 : 1;
      }
    }
    const curveAmt = Math.max(0, Math.min(1, Math.abs(maxPerp) / (minDim * 0.12)));
    return { aimX, power, curveAmt, curveSign: sign };
  }

  function computeKeeperSwipe(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    const nx = ((clientX - r.left) / Math.max(1, r.width) - 0.5) * 2.4;
    const ny = 1 - Math.max(0, Math.min(1, ((clientY - r.top) / Math.max(1, r.height) - 0.25) / 0.5));
    return { normX: Math.max(-1, Math.min(1, nx)), normY: Math.max(0, Math.min(1, ny)) };
  }

  function onPointerDown(e) {
    if (e.button !== undefined && e.button !== 0) return;
    if (activePointerId !== null) return;

    // Human Goalkeeper Dive tap/swipe when defending!
    if (callbacks.canKeepDive?.()) {
      const d = computeKeeperSwipe(e.clientX, e.clientY);
      callbacks.onKeepDive?.(d.normX, d.normY);
      return;
    }

    if (!callbacks.canAim?.()) return;
    const r = canvas.getBoundingClientRect();
    activePointerId = e.pointerId;
    canvas.setPointerCapture?.(e.pointerId);
    dragging = true;
    preDragState = callbacks.getAimSnapshot?.() || null;
    startX = curX = e.clientX - r.left;
    startY = curY = e.clientY - r.top;
    path = [{ x: startX, y: startY }];
  }

  function onPointerMove(e) {
    if (!dragging || e.pointerId !== activePointerId) return;
    const r = canvas.getBoundingClientRect();
    curX = e.clientX - r.left;
    curY = e.clientY - r.top;
    path.push({ x: curX, y: curY });
    if (path.length > 50) path.shift();
    callbacks.onAimUpdate?.(computeDrag());
  }

  function finishPointer(e, cancelled = false) {
    if (!dragging || (e && e.pointerId !== undefined && e.pointerId !== activePointerId)) return;
    dragging = false;
    activePointerId = null;
    if (!cancelled && Math.hypot(curX - startX, curY - startY) >= 22) {
      callbacks.onShoot?.(computeDrag());
    } else if (preDragState) {
      callbacks.onAimUpdate?.(preDragState);
    }
    preDragState = null;
  }

  function onKeyDown(e) {
    // Never hijack Space, M, or letters when typing in an <input>!
    if (e.target && e.target.closest && e.target.closest('input, textarea, [contenteditable]')) {
      return;
    }
    const code = e.code;
    keys.add(code);
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(code)) e.preventDefault();

    if (code === 'Escape') {
      if (callbacks.onEscape?.()) return;
      callbacks.onPause?.();
      return;
    }
    if (code === 'KeyP') {
      callbacks.onPause?.();
      return;
    }
    if (code === 'KeyM' && !e.repeat) {
      callbacks.onToggleMute?.();
      return;
    }
    if (code === 'KeyF' && !e.repeat) {
      callbacks.onToggleSuper?.();
      return;
    }

    // Human Goalkeeper keyboard dive (in Cup defend, Endless bonus save, or 2P Keeper!)
    if (callbacks.canKeepDive?.() && !e.repeat) {
      const p2IsKeeper = callbacks.isP2Keeper?.();
      if (p2IsKeeper) {
        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Enter', 'ShiftRight'].includes(code)) {
          const nx = keys.has('ArrowRight') ? 0.85 : keys.has('ArrowLeft') ? -0.85 : 0;
          const ny = keys.has('ArrowUp') ? 0.88 : 0.42;
          callbacks.onKeepDive?.(nx, ny);
        }
      } else {
        const useWasd = callbacks.is2P?.();
        const left = useWasd ? keys.has('KeyA') : (keys.has('ArrowLeft') || keys.has('KeyA'));
        const right = useWasd ? keys.has('KeyD') : (keys.has('ArrowRight') || keys.has('KeyD'));
        const up = useWasd ? keys.has('KeyW') : (keys.has('ArrowUp') || keys.has('KeyW'));
        const trig = useWasd
          ? ['KeyA', 'KeyD', 'KeyW', 'Space'].includes(code)
          : ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'KeyA', 'KeyD', 'KeyW', 'Space', 'Enter'].includes(code);
        if (trig) {
          const nx = right ? 0.85 : left ? -0.85 : 0;
          const ny = up ? 0.88 : 0.42;
          callbacks.onKeepDive?.(nx, ny);
        }
      }
      if (!callbacks.canAim?.()) return;
    }

    if ((code === 'Space' || code === 'Enter') && !e.repeat) {
      if (callbacks.is2P?.()) {
        const p1Shoot = callbacks.getShooterPlayer?.() === 0;
        if ((p1Shoot && code === 'Space') || (!p1Shoot && code === 'Enter')) {
          callbacks.onKeyShoot?.();
        }
      } else {
        callbacks.onKeyShoot?.();
      }
    } else if (code === 'KeyQ' && !e.repeat) {
      callbacks.onCurve?.(-1);
    } else if (code === 'KeyE' && !e.repeat) {
      callbacks.onCurve?.(1);
    } else if (code === 'KeyC' && !e.repeat) {
      callbacks.onToggleCurve?.();
    }
  }

  function onKeyUp(e) { keys.delete(e.code); }
  function clearAll() {
    keys.clear();
    if (dragging) finishPointer(null, true);
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', (e) => finishPointer(e, false));
  window.addEventListener('pointercancel', (e) => finishPointer(e, true));
  canvas.addEventListener('lostpointercapture', (e) => finishPointer(e, true));
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', clearAll);

  return {
    sampleKeyAim(is2P = false, shooterPlayer = 0) {
      if (is2P) {
        if (shooterPlayer === 0) {
          return {
            dx: (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0),
            dy: (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0),
          };
        }
        return {
          dx: (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0),
          dy: (keys.has('ArrowUp') ? 1 : 0) - (keys.has('ArrowDown') ? 1 : 0),
        };
      }
      return {
        dx: (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0),
        dy: (keys.has('ArrowUp') || keys.has('KeyW') ? 1 : 0) - (keys.has('ArrowDown') || keys.has('KeyS') ? 1 : 0),
      };
    },
    isDragging() { return dragging; },
    clearAll,
  };
}
