import { bindHoldButton, isTypingTarget } from '../../../shared/engine.js';

export function createInputController(callbacks) {
  const keys = new Set();
  const touch = { left: false, right: false, jumpHeld: false, crouchHeld: false };

  function onKeyDown(e) {
    if (isTypingTarget(e.target)) return;
    const code = e.code;
    const rep = keys.has(code);
    keys.add(code);
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(code)) {
      e.preventDefault();
    }
    if (!rep) {
      if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
        callbacks.onJump?.();
      } else if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyE') {
        callbacks.onDash?.();
      } else if (code === 'KeyS' || code === 'ArrowDown') {
        callbacks.onSlam?.();
      } else if (code === 'KeyR') {
        callbacks.onRestart?.();
      } else if (code === 'KeyP' || code === 'Escape') {
        callbacks.onPause?.();
      } else if (code === 'KeyM') {
        callbacks.onToggleMute?.();
      }
    }
  }

  function onKeyUp(e) { keys.delete(e.code); }

  function onBlur() {
    keys.clear();
    touch.left = false;
    touch.right = false;
    touch.jumpHeld = false;
    touch.crouchHeld = false;
  }

  const btnLeft = document.getElementById('btnLeft');
  const btnRight = document.getElementById('btnRight');
  const btnJump = document.getElementById('btnJump');
  const btnDash = document.getElementById('btnDash');
  const btnSlam = document.getElementById('btnSlam');

  if (btnLeft) bindHoldButton(btnLeft, (down) => { touch.left = down; });
  if (btnRight) bindHoldButton(btnRight, (down) => { touch.right = down; });
  if (btnJump) {
    bindHoldButton(btnJump, (down) => {
      touch.jumpHeld = down;
      if (down) callbacks.onJump?.();
    });
  }
  if (btnDash) {
    bindHoldButton(btnDash, (down) => {
      if (down) callbacks.onDash?.();
    });
  }
  if (btnSlam) {
    bindHoldButton(btnSlam, (down) => {
      touch.crouchHeld = down;
      if (down) callbacks.onSlam?.();
    });
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);

  return {
    sample() {
      const right = keys.has('ArrowRight') || keys.has('KeyD') || touch.right;
      const left = keys.has('ArrowLeft') || keys.has('KeyA') || touch.left;
      const steer = (right ? 1 : 0) - (left ? 1 : 0);
      const jumpHeld = keys.has('Space') || keys.has('ArrowUp') || keys.has('KeyW') || touch.jumpHeld;
      const crouchHeld = keys.has('KeyS') || keys.has('ArrowDown') || touch.crouchHeld;
      return { steer, jumpHeld, crouchHeld };
    },
  };
}
