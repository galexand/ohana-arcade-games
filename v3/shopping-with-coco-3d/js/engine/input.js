import { bindHoldButton, isTypingTarget } from '../../../shared/engine.js';

export class ShopInput {
  constructor(canvas, buttons = {}) {
    this.canvas = canvas;
    this.buttons = buttons; // { up, down, left, right, sprint, grab }
    this.keys = new Set();
    this.touchMove = 0;
    this.active = false;
    this.dragPointerId = null;
    this.dragStartY = 0;
    this.dragStartX = 0;
    this.dragging = false;

    this.onUserGesture = null;
    this.onTurn = null;
    this.onGrabCenter = null;
    this.onTapCanvas = null;
    this.onTogglePause = null;
    this.onToggleMute = null;
    this._bind();
  }

  setActive(active) {
    this.active = Boolean(active);
    if (!this.active) this.clear();
  }

  clear() {
    this.keys.clear();
    this.touchMove = 0;
    this.dragPointerId = null;
    this.dragging = false;
    this.upHold?.reset();
    this.downHold?.reset();
    this.sprintHold?.reset();
  }

  _bind() {
    const wake = () => { if (this.onUserGesture) this.onUserGesture(); };

    window.addEventListener('keydown', (e) => {
      wake();
      if (isTypingTarget(e.target)) return;

      const wasDown = this.keys.has(e.code);
      this.keys.add(e.code);

      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (!wasDown) {
        if (e.code === 'KeyP' || e.code === 'Escape') {
          this.onTogglePause?.();
          return;
        }
        if (e.code === 'KeyM') {
          this.onToggleMute?.();
          return;
        }
      }
      if (!wasDown && this.active) {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
          this.onTurn?.('L');
        } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
          this.onTurn?.('R');
        } else if (e.code === 'Space' || e.code === 'KeyE') {
          this.onGrabCenter?.();
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });
    window.addEventListener('blur', () => this.clear());

    // Pure PointerEvent + setPointerCapture controls (eliminates touchstart+mousedown double-firing!)
    this.upHold = bindHoldButton(this.buttons.up, (held) => {
      wake();
      if (held) this.touchMove = 1;
      else if (this.touchMove === 1) this.touchMove = 0;
    }, 'pressed');

    this.downHold = bindHoldButton(this.buttons.down, (held) => {
      wake();
      if (held) this.touchMove = -1;
      else if (this.touchMove === -1) this.touchMove = 0;
    }, 'pressed');

    this.sprintHold = bindHoldButton(this.buttons.sprint, () => wake(), 'pressed');

    const bindTap = (btn, fn) => {
      if (!btn) return;
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        wake();
        if (this.active && fn) fn();
      });
    };
    bindTap(this.buttons.left, () => this.onTurn?.('L'));
    bindTap(this.buttons.right, () => this.onTurn?.('R'));
    bindTap(this.buttons.grab, () => this.onGrabCenter?.());

    // Drag vertically on canvas to push/pull cart, swipe horizontally to steer/turn, or tap shelf product to grab!
    this.canvas.addEventListener('pointerdown', (e) => {
      wake();
      if (!this.active) return;
      this.dragPointerId = e.pointerId;
      this.dragStartX = e.clientX;
      this.dragStartY = e.clientY;
      this.dragging = false;
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.dragPointerId || !this.active) return;
      const dy = this.dragStartY - e.clientY;
      const dx = e.clientX - this.dragStartX;
      if (Math.abs(dy) > 16 && Math.abs(dy) >= Math.abs(dx)) {
        this.dragging = true;
        this.touchMove = dy > 0 ? 1 : -1;
      }
    });

    const endCanvasPointer = (e) => {
      if (e.pointerId !== this.dragPointerId) return;
      const dx = e.clientX - this.dragStartX;
      const dy = e.clientY - this.dragStartY;
      const wasDragging = this.dragging;
      this.dragPointerId = null;
      this.dragging = false;
      if (wasDragging) {
        this.touchMove = 0;
      } else if (this.active && Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        this.onTurn?.(dx < 0 ? 'L' : 'R');
      } else if (this.active) {
        const rect = this.canvas.getBoundingClientRect();
        this.onTapCanvas?.(e.clientX - rect.left, e.clientY - rect.top);
      }
    };
    this.canvas.addEventListener('pointerup', endCanvasPointer);
    this.canvas.addEventListener('pointercancel', () => {
      if (this.dragging) this.touchMove = 0;
      this.dragPointerId = null;
      this.dragging = false;
    });
  }

  sample() {
    let moveDir = this.touchMove;
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) moveDir = 1;
    else if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) moveDir = -1;
    const sprint = Boolean(this.sprintHold?.state.held) || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    return { moveDir, sprint };
  }
}
