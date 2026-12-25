function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

export class RingsInput {
  constructor(canvas, jumpBtn) {
    this.canvas = canvas;
    this.jumpBtn = jumpBtn;
    this.keys = new Set();
    this.active = false;
    this.jumpPressedQueued = false;
    this.jumpReleasedQueued = false;
    this.jumpHeld = false;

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
    this.drag.active = false;
    this.drag.id = null;
    this.drag.dx = 0;
    this.drag.dy = 0;
    if (this.jumpBtn) this.jumpBtn.classList.remove('pressed');
  }

  _bind() {
    const wake = () => { if (this.onUserGesture) this.onUserGesture(); };

    window.addEventListener('keydown', (e) => {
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
      if (!wasDown && this.active && (e.code === 'Space' || e.code === 'KeyZ' || e.code === 'KeyX')) {
        this.jumpPressedQueued = true;
        this.jumpHeld = true;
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

    // Touch floating joystick on canvas
    this.canvas.addEventListener('touchstart', (e) => {
      wake();
      if (!this.active) return;
      e.preventDefault();
      if (!this.drag.active && e.changedTouches.length) {
        const t = e.changedTouches[0];
        this.drag.active = true;
        this.drag.id = t.identifier;
        this.drag.startX = this.drag.curX = t.clientX;
        this.drag.startY = this.drag.curY = t.clientY;
        this.drag.dx = 0;
        this.drag.dy = 0;
      }
    }, { passive: false });

    this.canvas.addEventListener('touchmove', (e) => {
      if (!this.active || !this.drag.active) return;
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier === this.drag.id) {
          this.drag.curX = t.clientX;
          this.drag.curY = t.clientY;
          this.drag.dx = t.clientX - this.drag.startX;
          this.drag.dy = t.clientY - this.drag.startY;
        }
      }
    }, { passive: false });

    const endTouch = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === this.drag.id) {
          this.drag.active = false;
          this.drag.id = null;
          this.drag.dx = 0;
          this.drag.dy = 0;
        }
      }
    };
    this.canvas.addEventListener('touchend', endTouch, { passive: false });
    this.canvas.addEventListener('touchcancel', endTouch);

    if (this.jumpBtn) {
      const startJ = (e) => {
        e.preventDefault();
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
      this.jumpBtn.addEventListener('touchstart', startJ, { passive: false });
      this.jumpBtn.addEventListener('touchend', endJ, { passive: false });
      this.jumpBtn.addEventListener('touchcancel', endJ);
      this.jumpBtn.addEventListener('mousedown', startJ);
      this.jumpBtn.addEventListener('mouseup', endJ);
      this.jumpBtn.addEventListener('mouseleave', endJ);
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
    };
    this.jumpPressedQueued = false;
    this.jumpReleasedQueued = false;
    return out;
  }
}
