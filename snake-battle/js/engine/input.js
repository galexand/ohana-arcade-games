export class InputController {
  constructor(canvas, boostBtn) {
    this.canvas = canvas;
    this.boostBtn = boostBtn;
    this.keys = new Set();
    this.pointerSteerAngle = 0;
    this.pointerActive = false;
    this.pointerBoosting = false;
    this.touchBoost = false;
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
    if (this.boostBtn) this.boostBtn.classList.remove('pressed');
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

  _bind() {
    const c = this.canvas;
    const triggerGesture = () => {
      if (this.onUserGesture) this.onUserGesture();
    };

    c.addEventListener('touchstart', (e) => {
      triggerGesture();
      if (this.mode !== 'play') return;
      e.preventDefault();
      if (e.changedTouches.length) {
        this._updateSteerFromPoint(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
      }
    }, { passive: false });

    c.addEventListener('touchmove', (e) => {
      if (this.mode !== 'play') return;
      if (e.changedTouches.length) {
        e.preventDefault();
        this._updateSteerFromPoint(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
      }
    }, { passive: false });

    c.addEventListener('mousedown', (e) => {
      triggerGesture();
      if (this.mode !== 'play') return;
      this._updateSteerFromPoint(e.clientX, e.clientY);
      this.pointerBoosting = true;
    });

    window.addEventListener('mousemove', (e) => {
      if (this.mode === 'play') {
        this._updateSteerFromPoint(e.clientX, e.clientY);
      }
      if (this.pointerBoosting && e.buttons === 0) {
        this.pointerBoosting = false;
      }
    });

    window.addEventListener('mouseup', () => { this.pointerBoosting = false; });
    document.addEventListener('mouseleave', () => { this.pointerBoosting = false; });
    window.addEventListener('blur', () => { this.clear(); });

    if (this.boostBtn) {
      this.boostBtn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        e.stopPropagation();
        triggerGesture();
        this.touchBoost = true;
        this.boostBtn.classList.add('pressed');
      }, { passive: false });
      const endBoost = (e) => {
        if (e) e.preventDefault();
        this.touchBoost = false;
        this.boostBtn.classList.remove('pressed');
      };
      this.boostBtn.addEventListener('touchend', endBoost, { passive: false });
      this.boostBtn.addEventListener('touchcancel', endBoost);
      this.boostBtn.addEventListener('mousedown', (e) => {
        e.preventDefault();
        triggerGesture();
        this.touchBoost = true;
        this.boostBtn.classList.add('pressed');
      });
      this.boostBtn.addEventListener('mouseup', () => endBoost());
      this.boostBtn.addEventListener('mouseleave', () => endBoost());
    }

    window.addEventListener('keydown', (e) => {
      triggerGesture();
      const tag = e.target && e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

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
      const p1Angle = this._dirFromKeys(['KeyW'], ['KeyS'], ['KeyA'], ['KeyD']);
      const p2Angle = this._dirFromKeys(['ArrowUp'], ['ArrowDown'], ['ArrowLeft'], ['ArrowRight']);
      return {
        p1: {
          steerAngle: p1Angle,
          keyHeld: p1Angle !== null,
          boosting: this.keys.has('Space') || this.keys.has('ShiftLeft'),
        },
        p2: {
          steerAngle: p2Angle,
          keyHeld: p2Angle !== null,
          boosting: this.keys.has('Enter') || this.keys.has('Slash') || this.keys.has('ShiftRight'),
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
