export function attachInput(canvas, { onSwing, onPause, onMute }) {
  let touchAt = 0;

  function onTouchStart(e) {
    touchAt = performance.now();
    e.preventDefault();
    onSwing?.();
  }

  function onMouseDown(e) {
    if (e.button !== 0) return;
    if (performance.now() - touchAt < 500) return;
    onSwing?.();
  }

  function onKeyDown(e) {
    if (e.repeat) return;
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Enter') {
      e.preventDefault();
      onSwing?.();
      return;
    }
    if (e.code === 'KeyP' || e.code === 'Escape') {
      e.preventDefault();
      onPause?.();
      return;
    }
    if (e.code === 'KeyM') {
      e.preventDefault();
      onMute?.();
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
