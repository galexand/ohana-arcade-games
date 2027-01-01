import { clamp, isTypingTarget } from '../../../shared/engine.js';

export class RingsInput {
  constructor(canvas, jumpBtn, dashBtn = null) {
    this.canvas = canvas;
    this.jumpBtn = jumpBtn;
    this.dashBtn = dashBtn;
    this.keys = new Set();
    this.active = false;
    this.jumpPressedQueued = false;
    this.jumpReleasedQueued = false;
    this.jumpHeld = false;
    this.dashPressedQueued = false;

    this.drag = { active: false, id: null, startX: 0, startY: 0, curX: 0, curY: 0, dx: 0, dy: 0 };
    this.onUserGesture = null;
    this.onTogglePause = null;
    this.onRestart = null;
    this._bind();
  }

  setActive(active) {
    this.active = Boolean(active);
    if (!this.active) this.clear();
  }

  clear() {
    this.keys.clear();
    this.jumpPressedQueued = false;
    this.jumpReleasedQueued = false;
    this.jumpHeld = false;
    this.dashPressedQueued = false;
    this.drag.active = false;
    this.drag.id = null;
    this.drag.dx = 0;
    this.drag.dy = 0;
    if (this.jumpBtn) this.jumpBtn.classList.remove('pressed');
    if (this.dashBtn) this.dashBtn.classList.remove('pressed');
  }

  _bind() {
    const wake = () => { if (this.onUserGesture) this.onUserGesture(); };

    window.addEventListener('keydown', (e) => {
      if (isTypingTarget(e.target)) return;
      wake();
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (e.code === 'KeyP' || e.code === 'Escape') {
        if (this.onTogglePause) this.onTogglePause();
        return;
      }
      if (e.code === 'KeyR' && this.active) {
        if (this.onRestart) this.onRestart();
        return;
      }
      const wasDown = this.keys.has(e.code);
      this.keys.add(e.code);
      if (!wasDown && this.active) {
        if (e.code === 'Space' || e.code === 'KeyZ' || e.code === 'KeyX') {
          this.jumpPressedQueued = true;
          this.jumpHeld = true;
        } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyE') {
          this.dashPressedQueued = true;
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      if (e.code === 'Space' || e.code === 'KeyZ' || e.code === 'KeyX') {
        if (this.active) this.jumpReleasedQueued = true;
        this.jumpHeld = false;
      }
    });
    window.addEventListener('blur', () => this.clear());

    // Unified PointerEvent floating joystick on canvas
    this.canvas.addEventListener('pointerdown', (e) => {
      wake();
      if (!this.active || this.drag.active) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      this.drag.active = true;
      this.drag.id = e.pointerId;
      this.drag.startX = this.drag.curX = e.clientX;
      this.drag.startY = this.drag.curY = e.clientY;
      this.drag.dx = 0;
      this.drag.dy = 0;
      try {
        this.canvas.setPointerCapture(e.pointerId);
      } catch (_) {}
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.active || !this.drag.active || e.pointerId !== this.drag.id) return;
      this.drag.curX = e.clientX;
      this.drag.curY = e.clientY;
      this.drag.dx = e.clientX - this.drag.startX;
      this.drag.dy = e.clientY - this.drag.startY;
    });

    const endPointer = (e) => {
      if (!this.drag.active || e.pointerId !== this.drag.id) return;
      this.drag.active = false;
      this.drag.id = null;
      this.drag.dx = 0;
      this.drag.dy = 0;
    };
    this.canvas.addEventListener('pointerup', endPointer);
    this.canvas.addEventListener('pointercancel', endPointer);

    if (this.jumpBtn) {
      const startJ = (e) => {
        e.preventDefault();
        e.stopPropagation();
        wake();
        if (!this.active) return;
        this.jumpPressedQueued = true;
        this.jumpHeld = true;
        this.jumpBtn.classList.add('pressed');
      };
      const endJ = (e) => {
        if (e) e.preventDefault();
        if (this.jumpHeld) this.jumpReleasedQueued = true;
        this.jumpHeld = false;
        this.jumpBtn.classList.remove('pressed');
      };
      this.jumpBtn.addEventListener('pointerdown', startJ);
      this.jumpBtn.addEventListener('pointerup', endJ);
      this.jumpBtn.addEventListener('pointercancel', endJ);
      this.jumpBtn.addEventListener('pointerleave', endJ);
    }

    if (this.dashBtn) {
      const startD = (e) => {
        e.preventDefault();
        e.stopPropagation();
        wake();
        if (!this.active) return;
        this.dashPressedQueued = true;
        this.dashBtn.classList.add('pressed');
      };
      const endD = (e) => {
        if (e) e.preventDefault();
        this.dashBtn.classList.remove('pressed');
      };
      this.dashBtn.addEventListener('pointerdown', startD);
      this.dashBtn.addEventListener('pointerup', endD);
      this.dashBtn.addEventListener('pointercancel', endD);
      this.dashBtn.addEventListener('pointerleave', endD);
    }
  }

  sample() {
    let moveX = 0;
    let moveZ = 0;
    if (this.drag.active) {
      moveX = clamp(this.drag.dx / 56, -1, 1);
      moveZ = clamp(-this.drag.dy / 56, -1, 1);
    } else {
      if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) moveX -= 1;
      if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) moveX += 1;
      if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) moveZ += 1;
      if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) moveZ -= 1;
    }

    const out = {
      moveX,
      moveZ,
      jumpPressed: this.jumpPressedQueued,
      jumpReleased: this.jumpReleasedQueued,
      dashPressed: this.dashPressedQueued,
    };
    this.jumpPressedQueued = false;
    this.jumpReleasedQueued = false;
    this.dashPressedQueued = false;
    return out;
  }
}
