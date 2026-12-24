export class ShopInput {
  constructor(canvas, buttons = {}) {
    this.canvas = canvas;
    this.buttons = buttons; // { up, down, left, right, sprint, grab }
    this.keys = new Set();
    this.touchMove = 0;
    this.touchSprint = false;
    this.active = false;
    this.dragState = null;

    this.onUserGesture = null;
    this.onTurn = null;
    this.onGrabCenter = null;
    this.onTapCanvas = null;
    this.onTogglePause = null;
    this._bind();
  }

  setActive(active) {
    this.active = Boolean(active);
    if (!this.active) this.clear();
  }

  clear() {
    this.keys.clear();
    this.touchMove = 0;
    this.touchSprint = false;
    this.dragState = null;
  }

  _bind() {
    const wake = () => { if (this.onUserGesture) this.onUserGesture(); };

    window.addEventListener('keydown', (e) => {
      wake();
      const tag = e.target && e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      const wasDown = this.keys.has(e.code);
      this.keys.add(e.code);

      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (e.code === 'KeyP' || e.code === 'Escape') {
        if (this.onTogglePause) this.onTogglePause();
        return;
      }
      if (!wasDown && this.active) {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
          if (this.onTurn) this.onTurn('L');
        } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
          if (this.onTurn) this.onTurn('R');
        } else if (e.code === 'Space' || e.code === 'KeyE') {
          if (this.onGrabCenter) this.onGrabCenter();
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });
    window.addEventListener('blur', () => this.clear());

    const bindHold = (el, onStart, onEnd) => {
      if (!el) return;
      const start = (e) => { e.preventDefault(); wake(); onStart(); el.classList.add('pressed'); };
      const end = (e) => { if (e) e.preventDefault(); onEnd(); el.classList.remove('pressed'); };
      el.addEventListener('touchstart', start, { passive: false });
      el.addEventListener('touchend', end, { passive: false });
      el.addEventListener('touchcancel', end);
      el.addEventListener('mousedown', start);
      el.addEventListener('mouseup', end);
      el.addEventListener('mouseleave', end);
    };

    bindHold(this.buttons.up, () => { this.touchMove = 1; }, () => { if (this.touchMove === 1) this.touchMove = 0; });
    bindHold(this.buttons.down, () => { this.touchMove = -1; }, () => { if (this.touchMove === -1) this.touchMove = 0; });
    bindHold(this.buttons.sprint, () => { this.touchSprint = true; }, () => { this.touchSprint = false; });

    const bindTap = (el, fn) => {
      if (!el) return;
      const fire = (e) => { e.preventDefault(); wake(); if (this.active && fn) fn(); };
      el.addEventListener('touchstart', fire, { passive: false });
      el.addEventListener('mousedown', fire);
    };
    bindTap(this.buttons.left, () => this.onTurn && this.onTurn('L'));
    bindTap(this.buttons.right, () => this.onTurn && this.onTurn('R'));
    bindTap(this.buttons.grab, () => this.onGrabCenter && this.onGrabCenter());

    // Drag to walk + tap to grab on canvas
    this.canvas.addEventListener('touchstart', (e) => {
      wake();
      if (!this.active || !e.touches.length) return;
      this.dragState = { startY: e.touches[0].clientY, dragging: false };
    }, { passive: true });

    this.canvas.addEventListener('touchmove', (e) => {
      if (!this.dragState || !this.active || !e.touches.length) return;
      const dy = this.dragState.startY - e.touches[0].clientY;
      if (Math.abs(dy) > 14) {
        this.dragState.dragging = true;
        e.preventDefault();
        this.touchMove = dy > 0 ? 1 : -1;
      }
    }, { passive: false });

    const endDrag = () => {
      if (this.dragState && this.dragState.dragging) this.touchMove = 0;
      this.dragState = null;
    };
    this.canvas.addEventListener('touchend', endDrag);
    this.canvas.addEventListener('touchcancel', endDrag);

    this.canvas.addEventListener('click', (e) => {
      wake();
      if (!this.active) return;
      const rect = this.canvas.getBoundingClientRect();
      if (this.onTapCanvas) this.onTapCanvas(e.clientX - rect.left, e.clientY - rect.top);
    });
  }

  sample() {
    let moveDir = this.touchMove;
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) moveDir = 1;
    else if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) moveDir = -1;
    const sprint = this.touchSprint || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    return { moveDir, sprint };
  }
}
