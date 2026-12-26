// Multi-touch pointer controller supporting 1P full-width & 2P split-bottom tablet layout.

export function createTouchController(container, onSwapWeapon) {
  const state = {
    p1: { left: false, right: false, jump: false, down: false, fire: false },
    p2: { left: false, right: false, jump: false, down: false, fire: false },
  };

  function bindBtn(el, playerKey, action) {
    const set = (val) => {
      state[playerKey][action] = val;
      el.classList.toggle('active', val);
    };
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      el.setPointerCapture?.(e.pointerId);
      set(true);
    });
    const up = (e) => { e.preventDefault(); set(false); };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('pointerleave', up);
  }

  function render(mode) {
    container.classList.remove('hidden');
    if (mode === '2p' || mode === 'rush') {
      container.innerHTML = `
        <div class="touch-cluster">
          <button type="button" class="tbtn tbtn-mini" data-p="p1" data-a="left">◀</button>
          <button type="button" class="tbtn tbtn-mini" data-p="p1" data-a="right">▶</button>
          <button type="button" class="tbtn tbtn-mini stomp" data-p="p1" data-a="down">⬇</button>
          <button type="button" class="tbtn tbtn-mini jump" data-p="p1" data-a="jump">⬆</button>
          <button type="button" class="tbtn tbtn-mini fire" data-p="p1" data-a="fire">✦</button>
          <button type="button" class="tbtn swap" data-swap="0">🔫</button>
        </div>
        <div class="touch-cluster p2-touch">
          <button type="button" class="tbtn swap" data-swap="1">🔫</button>
          <button type="button" class="tbtn tbtn-mini fire" data-p="p2" data-a="fire">✦</button>
          <button type="button" class="tbtn tbtn-mini jump" data-p="p2" data-a="jump">⬆</button>
          <button type="button" class="tbtn tbtn-mini stomp" data-p="p2" data-a="down">⬇</button>
          <button type="button" class="tbtn tbtn-mini" data-p="p2" data-a="left">◀</button>
          <button type="button" class="tbtn tbtn-mini" data-p="p2" data-a="right">▶</button>
        </div>
      `;
    } else {
      container.innerHTML = `
        <div class="touch-cluster">
          <button type="button" class="tbtn" data-p="p1" data-a="left">◀</button>
          <button type="button" class="tbtn" data-p="p1" data-a="right">▶</button>
        </div>
        <div class="touch-cluster">
          <div class="touch-col">
            <button type="button" class="tbtn swap" data-swap="0">🔫</button>
            <button type="button" class="tbtn stomp" data-p="p1" data-a="down">⬇</button>
          </div>
          <button type="button" class="tbtn fire" data-p="p1" data-a="fire">✦</button>
          <button type="button" class="tbtn jump" data-p="p1" data-a="jump">⬆</button>
        </div>
      `;
    }

    container.querySelectorAll('[data-p][data-a]').forEach(btn => {
      bindBtn(btn, btn.dataset.p, btn.dataset.a);
    });
    container.querySelectorAll('[data-swap]').forEach(btn => {
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        onSwapWeapon(Number(btn.dataset.swap));
      });
    });
  }

  function hide() {
    container.classList.add('hidden');
    container.innerHTML = '';
    for (const pk of ['p1', 'p2']) {
      for (const k of Object.keys(state[pk])) state[pk][k] = false;
    }
  }

  return { state, render, hide };
}
