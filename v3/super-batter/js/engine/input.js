import { isTypingTarget } from '../../../shared/engine.js';

export function attachInput(
  canvas,
  { onSwing, onStartCharge, onReleaseCharge, isBallNearPlate, onPause, onMute, onMusicMute },
) {
  let activePointerId = null;
  let keyCharging = false;

  function beginPress() {
    // If an incoming pitch is already close to the plate, fire instant 0-latency swing!
    if (isBallNearPlate?.()) {
      onSwing?.();
      return false;
    }
    onStartCharge?.();
    return true;
  }

  function endPress(wasCharging) {
    if (wasCharging) {
      onReleaseCharge?.();
    }
  }

  function onPointerDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (activePointerId !== null) return;
    e.preventDefault();
    try { canvas.setPointerCapture(e.pointerId); } catch {}
    const charging = beginPress();
    activePointerId = charging ? e.pointerId : null;
  }

  function onPointerUp(e) {
    if (activePointerId !== null && e.pointerId === activePointerId) {
      try { canvas.releasePointerCapture(e.pointerId); } catch {}
      activePointerId = null;
      endPress(true);
    }
  }

  function onKeyDown(e) {
    if (isTypingTarget(e.target)) return;
    if (e.repeat) return;
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Enter') {
      e.preventDefault();
      keyCharging = beginPress();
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
      return;
    }
    if (e.code === 'KeyN') {
      e.preventDefault();
      onMusicMute?.();
    }
  }

  function onKeyUp(e) {
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Enter') {
      if (keyCharging) {
        keyCharging = false;
        endPress(true);
      }
    }
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  return () => {
    canvas.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerUp);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
  };
}
