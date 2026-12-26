import { el, isCoarsePointer, setClass, setHidden, setText, setWidthPct } from '../../../shared/engine.js';
import { CATEGORIES, getProduct } from '../data/products.js';
import { getCartStatus } from '../engine/world.js';
import { getLang, localizedProductName, localizedStoreName, t } from '../i18n.js';

export function createHudController(callbacks) {
  const hudTop = document.getElementById('hudTop');
  const hudStore = document.getElementById('hudStore');
  const hudScore = document.getElementById('hudScore');
  const hudTimer = document.getElementById('hudTimer');
  const hudStreak = document.getElementById('hudStreak');
  const btnMusic = document.getElementById('btnMusic');
  const btnMute = document.getElementById('btnMute');
  const btnPause = document.getElementById('btnPause');
  const hudHome = document.querySelector('.hud-home');

  const listPanel = document.getElementById('listPanel');
  const listToggle = document.getElementById('listToggle');
  const listTitle = document.getElementById('listTitle');
  const listCount = document.getElementById('listCount');
  const listItems = document.getElementById('listItems');

  const actionHint = document.getElementById('actionHint');
  const staminaWrap = document.getElementById('staminaWrap');
  const staminaFill = document.getElementById('staminaFill');
  const touchJoystick = document.getElementById('touchJoystick');
  const touchActions = document.getElementById('touchActions');
  const btnTouchSprint = document.getElementById('btnTouchSprint');
  const btnTouchAction = document.getElementById('btnTouchAction');

  const shelfDrawer = document.getElementById('shelfDrawer');
  const shelfTitle = document.getElementById('shelfTitle');
  const shelfItems = document.getElementById('shelfItems');
  const shelfTip = document.getElementById('shelfTip');
  const btnGrabNeeded = document.getElementById('btnGrabNeeded');
  const btnReturnExtras = document.getElementById('btnReturnExtras');
  const btnShelfClose = document.getElementById('btnShelfClose');

  const toastStack = document.getElementById('toastStack');

  let listCollapsed = typeof window !== 'undefined' && window.innerWidth <= 680;
  let lastListKey = '';
  let lastShelfKey = '';
  let lastAudioKey = '';

  function syncListCollapsed() {
    setClass(listPanel, 'collapsed', listCollapsed);
  }
  syncListCollapsed();

  listToggle?.addEventListener('click', () => {
    listCollapsed = !listCollapsed;
    syncListCollapsed();
  });

  btnMusic?.addEventListener('click', () => callbacks.onToggleMusic?.());
  btnMute?.addEventListener('click', () => callbacks.onToggleMute?.());
  btnPause?.addEventListener('click', () => callbacks.onPause?.());
  btnShelfClose?.addEventListener('click', () => callbacks.onCloseShelf?.());
  btnGrabNeeded?.addEventListener('click', () => callbacks.onGrabNeeded?.());
  btnReturnExtras?.addEventListener('click', () => callbacks.onReturnExtras?.());
  actionHint?.addEventListener('click', () => callbacks.onAction?.());

  function pushToast(msg, variant = 'info') {
    if (!toastStack) return;
    const node = el('div', `toast toast-${variant}`, msg);
    toastStack.appendChild(node);
    while (toastStack.children.length > 3) {
      toastStack.firstChild.remove();
    }
    setTimeout(() => {
      node.classList.add('fade-out');
      setTimeout(() => node.remove(), 260);
    }, 2200);
  }

  function renderShelfDrawer(state, force = false) {
    if (!shelfDrawer || !shelfItems) return;
    const shelf = state.level.shelves.find((s) => s.id === state.activeShelfId);
    if (!shelf || state.mode !== 'shelf') {
      setHidden(shelfDrawer, true);
      lastShelfKey = '';
      return;
    }

    const shelfKey = `${shelf.id}|${state.cart.join(',')}|${state.promo?.productId || ''}|${getLang()}`;
    setHidden(shelfDrawer, false);
    if (!force && shelfKey === lastShelfKey) return;
    lastShelfKey = shelfKey;

    const cat = CATEGORIES[shelf.cats[0]] || CATEGORIES.bakery;
    setText(shelfTitle, t('shelfTitle', { icon: cat.icon, name: t(shelf.labelKey) }));
    setText(shelfTip, t('shelfControlsTip'));

    const neededHereCount = shelf.stock.filter(
      (id) => state.requiredList.includes(id) && !state.cart.includes(id),
    ).length;
    if (btnGrabNeeded) {
      setHidden(btnGrabNeeded, neededHereCount === 0);
      if (neededHereCount > 0) {
        setText(btnGrabNeeded, t('grabNeededBtn', { n: neededHereCount }));
      }
    }

    const status = getCartStatus(state);
    if (btnReturnExtras) {
      setHidden(btnReturnExtras, status.extraIds.length === 0);
      if (status.extraIds.length > 0) {
        setText(btnReturnExtras, t('returnExtrasBtn', { n: status.extraIds.length }));
      }
    }

    shelfItems.textContent = '';
    shelf.stock.forEach((id, idx) => {
      const prod = getProduct(id);
      if (!prod) return;
      const isNeeded = state.requiredList.includes(id);
      const inCart = state.cart.includes(id);
      const isPromo = state.promo && state.promo.productId === id;

      const card = el('button', 'shelf-card');
      card.type = 'button';
      if (isNeeded) card.classList.add('needed');
      if (inCart) card.classList.add('collected');
      if (isPromo && !inCart) card.classList.add('promo');

      const keySpan = el('span', 's-key', idx < 9 ? String(idx + 1) : '');
      const iconSpan = el('span', 's-icon', prod.icon);

      const infoSpan = el('span', 's-info');
      infoSpan.append(
        el('strong', '', localizedProductName(prod)),
        el('small', '', prod.price),
      );

      const rightSpan = el('span', 's-right');
      if (inCart) rightSpan.appendChild(el('span', 's-badge ok', `✓ ${t('inCartBadge')}`));
      else if (isPromo) rightSpan.appendChild(el('span', 's-badge promo', t('promoBadge')));
      else if (isNeeded) rightSpan.appendChild(el('span', 's-badge need', `★ ${t('neededBadge')}`));
      rightSpan.appendChild(el('span', 's-action', inCart ? t('removeBtn') : t('addBtn')));

      card.append(keySpan, iconSpan, infoSpan, rightSpan);
      card.addEventListener('click', () => {
        if (inCart) callbacks.onRemoveItem?.(id);
        else callbacks.onAddItem?.(id);
      });
      shelfItems.appendChild(card);
    });
  }

  function update(state, isMuted, isMusicMuted = false) {
    const active = state.mode === 'playing' || state.mode === 'shelf' || state.mode === 'checkout';
    setHidden(hudTop, !active);
    setHidden(listPanel, !active);
    setHidden(staminaWrap, state.mode !== 'playing');

    const showTouch = state.mode === 'playing' && (isCoarsePointer() || window.innerWidth <= 900);
    setHidden(touchJoystick, !showTouch);
    setHidden(touchActions, !showTouch);

    const audioKey = `${isMuted ? 1 : 0}|${isMusicMuted ? 1 : 0}|${getLang()}`;
    if (audioKey !== lastAudioKey) {
      lastAudioKey = audioKey;
      setText(btnTouchSprint, `⚡ ${t('sprintBtn')}`);
      setText(btnTouchAction, `🛒 ${t('actionBtn')}`);
      if (btnMute) {
        setText(btnMute, isMuted ? '🔇' : '🔊');
        const lbl = isMuted ? t('unmute') : t('mute');
        btnMute.title = lbl;
        btnMute.setAttribute('aria-label', lbl);
      }
      if (btnMusic) {
        const musicOff = isMuted || isMusicMuted;
        setText(btnMusic, musicOff ? '🎵' : '🎶');
        setClass(btnMusic, 'off', musicOff);
        const mLbl = musicOff ? t('musicOff') : t('musicOn');
        btnMusic.title = mLbl;
        btnMusic.setAttribute('aria-label', mLbl);
      }
      if (btnPause) {
        btnPause.title = t('pause');
        btnPause.setAttribute('aria-label', t('pause'));
      }
      if (hudHome) hudHome.title = t('backToHub');
    }

    if (!active) {
      setHidden(actionHint, true);
      setHidden(shelfDrawer, true);
      return;
    }

    const storeStr = state.gameMode === 'sweep'
      ? t('sweepHudStore', { n: state.sweepWave })
      : `${localizedStoreName(state.level)} • ${t('levelShort', { n: state.level.level })}`;
    setText(hudStore, storeStr);
    setText(hudScore, String(state.score));

    const timerStr = state.timeLeft === null ? t('unlimitedTime') : `${Math.ceil(state.timeLeft)}s`;
    setText(hudTimer, timerStr);
    setClass(hudTimer, 'urgent', state.timeLeft !== null && state.timeLeft <= 15);

    setHidden(hudStreak, state.streak <= 1);
    if (state.streak > 1) {
      setText(hudStreak, `🔥 ×${state.streak}`);
    }

    setWidthPct(staminaFill, state.player.stamina);
    setClass(staminaFill, 'low', state.player.stamina < 25);
    setClass(staminaFill, 'turbo', (state.player.turboTimer || 0) > 0);

    // Interactive Paper Shopping List (dirty-checked; tap any missing item for A* GPS navigation!)
    const status = getCartStatus(state);
    const listKey = `${state.requiredList.join(',')}|${state.cart.join(',')}|${state.promo?.productId || ''}|${state.gpsShelfId || ''}|${getLang()}`;
    if (listKey !== lastListKey) {
      lastListKey = listKey;
      setText(listTitle, `📋 ${t('shoppingList')}`);
      setText(listCount, t('itemsProgress', { have: status.neededHave, total: status.neededTotal }));
      listItems.textContent = '';
      for (const id of state.requiredList) {
        const prod = getProduct(id);
        if (!prod) continue;
        const collected = state.cart.includes(id);
        const isPromo = state.promo && state.promo.productId === id && !collected;
        const cat = CATEGORIES[prod.category] || CATEGORIES.bakery;
        const li = el('li', collected ? 'done' : (isPromo ? 'promo clickable' : 'clickable'));
        const dot = el('span', 'dot');
        dot.style.background = cat.color;
        const iconEl = el('span', 'l-icon', prod.icon);
        const nameEl = el('span', 'l-name', localizedProductName(prod));
        const endEl = el('span', 'l-end', collected ? '✓' : (isPromo ? '🏷️' : '🧭'));
        li.append(dot, iconEl, nameEl, endEl);
        if (!collected) {
          li.title = t('listTapTip');
          li.addEventListener('click', () => callbacks.onNavigateItem?.(id));
        }
        listItems.appendChild(li);
      }
    }

    // Contextual action hint
    let hintText = '';
    if (state.mode === 'playing') {
      if (state.nearbyShelfId) {
        const shelf = state.level.shelves.find((s) => s.id === state.nearbyShelfId);
        if (shelf) hintText = t('shelfHint', { name: t(shelf.labelKey) });
      } else if (state.nearCheckout) {
        hintText = status.readyToCheckout
          ? t('checkoutHint', { have: status.neededHave, total: status.neededTotal })
          : t('checkoutLockedHint', { missing: status.missingIds.length });
      }
    }
    setHidden(actionHint, !hintText);
    if (hintText) setText(actionHint, hintText);

    if (state.mode === 'shelf') {
      renderShelfDrawer(state, false);
    } else {
      setHidden(shelfDrawer, true);
    }
  }

  return {
    update,
    pushToast,
    renderShelfDrawer: (st) => renderShelfDrawer(st, true),
    invalidate() {
      lastListKey = '';
      lastShelfKey = '';
      lastAudioKey = '';
    },
  };
}
