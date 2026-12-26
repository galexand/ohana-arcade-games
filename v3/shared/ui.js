/**
 * Ohana Arcade • Carbon v3 Shared Zero-Thrash DOM, XSS-Safe Builders & Pointer-Captured Touch Controls
 */

const textCache = new WeakMap();
const hiddenCache = new WeakMap();
const widthCache = new WeakMap();

export function setText(el, text) {
  if (!el) return;
  const str = String(text ?? '');
  if (textCache.get(el) !== str) {
    textCache.set(el, str);
    el.textContent = str;
  }
}

export function setHidden(el, hidden) {
  if (!el) return;
  const flag = Boolean(hidden);
  if (hiddenCache.get(el) !== flag) {
    hiddenCache.set(el, flag);
    el.hidden = flag;
  }
}

export function setClass(el, className, active) {
  if (!el) return;
  const has = el.classList.contains(className);
  if (has !== Boolean(active)) {
    el.classList.toggle(className, Boolean(active));
  }
}

export function setWidthPct(el, pct) {
  if (!el) return;
  const rounded = Math.max(0, Math.min(100, Math.round(pct)));
  if (widthCache.get(el) !== rounded) {
    widthCache.set(el, rounded);
    el.style.width = `${rounded}%`;
  }
}

/**
 * XSS-safe element factory using textContent (never innerHTML).
 */
export function el(tag, className = '', text = null) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== null && text !== undefined) node.textContent = String(text);
  return node;
}

/**
 * Guards global keyboard shortcuts when typing inside <input>, <textarea>, <select>, or contentEditable.
 */
export function isTypingTarget(target) {
  if (!target || !target.tagName) return false;
  const tag = target.tagName.toUpperCase();
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(target.isContentEditable);
}

/**
 * Cached coarse-pointer media query watcher — avoids polling window.matchMedia at 60Hz.
 */
let coarseSubscribed = false;
let coarseMatches = false;
export function isCoarsePointer() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  if (!coarseSubscribed) {
    coarseSubscribed = true;
    const mql = window.matchMedia('(pointer: coarse)');
    coarseMatches = mql.matches;
    mql.addEventListener?.('change', (e) => {
      coarseMatches = e.matches;
    });
  }
  return coarseMatches;
}

/**
 * Pointer-captured virtual thumbstick (eliminates mixed touchstart + pointerdown double-firing).
 */
export function bindPointerJoystick({ zone, knob, radiusFactor = 0.36, minRadius = 22 }) {
  const state = { mx: 0, my: 0, active: false, pointerId: null };

  function update(clientX, clientY) {
    if (!zone || !knob) return;
    const rect = zone.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const maxR = Math.max(minRadius, rect.width * radiusFactor);
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    knob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
    state.mx = dx / maxR;
    state.my = dy / maxR;
  }

  function reset() {
    if (knob) knob.style.transform = 'translate(0px, 0px)';
    state.mx = 0;
    state.my = 0;
    state.active = false;
    state.pointerId = null;
  }

  if (zone) {
    zone.addEventListener('pointerdown', (e) => {
      if (state.pointerId !== null) return;
      e.preventDefault();
      state.active = true;
      state.pointerId = e.pointerId;
      try { zone.setPointerCapture(e.pointerId); } catch {}
      update(e.clientX, e.clientY);
    });
    zone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== state.pointerId) return;
      e.preventDefault();
      update(e.clientX, e.clientY);
    });
    const end = (e) => {
      if (e.pointerId !== state.pointerId) return;
      try { zone.releasePointerCapture(e.pointerId); } catch {}
      reset();
    };
    zone.addEventListener('pointerup', end);
    zone.addEventListener('pointercancel', end);
  }

  return { state, reset };
}

/**
 * Pointer-captured hold button (for Sprint, Push/Charge, Boost, etc.).
 */
export function bindHoldButton(btn, onChange = null, activeClass = 'active') {
  const state = { held: false, pointerId: null };

  function reset() {
    state.held = false;
    state.pointerId = null;
    btn?.classList.remove(activeClass);
    onChange?.(false);
  }

  if (btn) {
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      state.pointerId = e.pointerId;
      state.held = true;
      btn.classList.add(activeClass);
      try { btn.setPointerCapture(e.pointerId); } catch {}
      onChange?.(true);
    });
    const end = (e) => {
      if (state.pointerId !== null && e.pointerId !== state.pointerId) return;
      try { btn.releasePointerCapture(e.pointerId); } catch {}
      reset();
    };
    btn.addEventListener('pointerup', end);
    btn.addEventListener('pointercancel', end);
  }

  return { state, reset };
}
