import { bindHoldButton, isTypingTarget } from '../../../shared/engine.js';

export class InputController {
  constructor(canvas, boostBtn, p2BoostBtn = null) {
    this.canvas = canvas;
    this.boostBtn = boostBtn;
    this.p2BoostBtn = p2BoostBtn;
    this.keys = new Set();
    this.pointerSteerAngle = 0;
    this.pointerActive = false;
    this.pointerBoosting = false;
    this.touchBoost = false;

    // 2P split-touch pointers (left half -> P1, right half -> P2)
    this.p1Touch = { id: null, angle: null };
    this.p2Touch = { id: null, angle: null };
    this.p2TouchBoost = false;

    this.mode = 'title'; // 'title' | 'play' | '2p' | 'paused' | 'gameover'
    this.topBar = 50;
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.onUserGesture = null;
    this.onTogglePause = null;
    this._bind();
  }

  setViewport(width, height, topBar) {
    this.width = width;
    this.height = height;
    this.topBar = topBar;
  }

  setMode(mode) {
    this.mode = mode;
    if (mode !== 'play' && mode !== '2p') {
      this.clear();
    }
  }

  clear() {
    this.keys.clear();
    this.pointerBoosting = false;
    this.touchBoost = false;
    this.p2TouchBoost = false;
    this.p1Touch = { id: null, angle: null };
    this.p2Touch = { id: null, angle: null };
    if (this.boostBtn) this.boostBtn.classList.remove('pressed');
    if (this.p2BoostBtn) this.p2BoostBtn.classList.remove('pressed');
  }

  _updateSteerFromPoint(px, py) {
    const cx = this.width / 2;
    const cy = this.topBar + (this.height - this.topBar) / 2;
    const dx = px - cx;
    const dy = py - cy;
    if (Math.hypot(dx, dy) < 8) return;
    this.pointerSteerAngle = Math.atan2(dy, dx);
    this.pointerActive = true;
  }

  _updateSplitSteer(side, px, py) {
    const halfW = this.width / 2;
    const cx = side === 'p1' ? halfW * 0.5 : halfW * 1.5;
    const cy = this.topBar + (this.height - this.topBar) / 2;
    const dx = px - cx;
    const dy = py - cy;
    if (Math.hypot(dx, dy) < 8) return;
    if (side === 'p1') this.p1Touch.angle = Math.atan2(dy, dx);
    else this.p2Touch.angle = Math.atan2(dy, dx);
  }

  _bind() {
    const c = this.canvas;
    const triggerGesture = () => {
      if (this.onUserGesture) this.onUserGesture();
    };

    c.addEventListener('pointerdown', (e) => {
      triggerGesture();
      if (this.mode === '2p' && e.pointerType !== 'mouse') {
        e.preventDefault();
        try { c.setPointerCapture(e.pointerId); } catch {}
        if (e.clientX < this.width / 2 && this.p1Touch.id === null) {
          this.p1Touch.id = e.pointerId;
          this._updateSplitSteer('p1', e.clientX, e.clientY);
        } else if (e.clientX >= this.width / 2 && this.p2Touch.id === null) {
          this.p2Touch.id = e.pointerId;
          this._updateSplitSteer('p2', e.clientX, e.clientY);
        }
        return;
      }
      if (this.mode !== 'play') return;
      if (e.pointerType !== 'mouse') e.preventDefault();
      this._updateSteerFromPoint(e.clientX, e.clientY);
      if (e.pointerType === 'mouse' && e.button === 0) {
        this.pointerBoosting = true;
      }
    });

    window.addEventListener('pointermove', (e) => {
      if (this.mode === '2p') {
        if (e.pointerId === this.p1Touch.id) this._updateSplitSteer('p1', e.clientX, e.clientY);
        else if (e.pointerId === this.p2Touch.id) this._updateSplitSteer('p2', e.clientX, e.clientY);
        return;
      }
      if (this.mode === 'play') {
        this._updateSteerFromPoint(e.clientX, e.clientY);
      }
      if (this.pointerBoosting && e.pointerType === 'mouse' && e.buttons === 0) {
        this.pointerBoosting = false;
      }
    });

    const endPointer = (e) => {
      if (e.pointerId === this.p1Touch.id) this.p1Touch.id = null;
      if (e.pointerId === this.p2Touch.id) this.p2Touch.id = null;
      if (e.pointerType === 'mouse') this.pointerBoosting = false;
    };
    window.addEventListener('pointerup', endPointer);
    window.addEventListener('pointercancel', endPointer);
    document.addEventListener('mouseleave', () => { this.pointerBoosting = false; });
    window.addEventListener('blur', () => { this.clear(); });

    if (this.boostBtn) {
      bindHoldButton(this.boostBtn, (down) => {
        if (down) triggerGesture();
        this.touchBoost = down;
      }, 'pressed');
    }
    if (this.p2BoostBtn) {
      bindHoldButton(this.p2BoostBtn, (down) => {
        if (down) triggerGesture();
        this.p2TouchBoost = down;
      }, 'pressed');
    }

    window.addEventListener('keydown', (e) => {
      if (isTypingTarget(e.target)) return;
      triggerGesture();

      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (e.code === 'KeyP' || e.code === 'Escape') {
        if (this.onTogglePause) this.onTogglePause();
        return;
      }
      this.keys.add(e.code);
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });
  }

  _dirFromKeys(up, down, left, right) {
    let dx = 0;
    let dy = 0;
    if (up.some((k) => this.keys.has(k))) dy -= 1;
    if (down.some((k) => this.keys.has(k))) dy += 1;
    if (left.some((k) => this.keys.has(k))) dx -= 1;
    if (right.some((k) => this.keys.has(k))) dx += 1;
    if (dx === 0 && dy === 0) return null;
    return Math.atan2(dy, dx);
  }

  sample() {
    if (this.mode === '2p') {
      const p1Kb = this._dirFromKeys(['KeyW'], ['KeyS'], ['KeyA'], ['KeyD']);
      const p2Kb = this._dirFromKeys(['ArrowUp'], ['ArrowDown'], ['ArrowLeft'], ['ArrowRight']);
      return {
        p1: {
          steerAngle: p1Kb !== null ? p1Kb : this.p1Touch.angle,
          keyHeld: p1Kb !== null,
          boosting: this.touchBoost || this.keys.has('Space') || this.keys.has('ShiftLeft'),
        },
        p2: {
          steerAngle: p2Kb !== null ? p2Kb : this.p2Touch.angle,
          keyHeld: p2Kb !== null,
          boosting: this.p2TouchBoost || this.keys.has('Enter') || this.keys.has('Slash') || this.keys.has('ShiftRight'),
        },
      };
    }

    const kbAngle = this._dirFromKeys(
      ['ArrowUp', 'KeyW'],
      ['ArrowDown', 'KeyS'],
      ['ArrowLeft', 'KeyA'],
      ['ArrowRight', 'KeyD'],
    );
    return {
      p1: {
        steerAngle: kbAngle !== null ? kbAngle : (this.pointerActive ? this.pointerSteerAngle : null),
        keyHeld: kbAngle !== null,
        boosting: this.pointerBoosting || this.touchBoost || this.keys.has('Space') || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'),
      },
      p2: null,
    };
  }
}
