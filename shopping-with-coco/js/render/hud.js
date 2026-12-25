import { CATEGORIES, getProduct } from '../data/products.js';
import { getCartStatus } from '../engine/world.js';
import { localizedProductName, localizedStoreName, t } from '../i18n.js';

export function createHudController(callbacks) {
  const hudTop = document.getElementById('hudTop');
  const hudStore = document.getElementById('hudStore');
  const hudScore = document.getElementById('hudScore');
  const hudTimer = document.getElementById('hudTimer');
  const hudStreak = document.getElementById('hudStreak');
  const btnMute = document.getElementById('btnMute');
  const btnPause = document.getElementById('btnPause');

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
  const btnReturnExtras = document.getElementById('btnReturnExtras');
  const btnShelfClose = document.getElementById('btnShelfClose');

  const toastStack = document.getElementById('toastStack');

  let listCollapsed = typeof window !== 'undefined' && window.innerWidth <= 680;
  let lastScore = '';
  let lastTimer = '';
  let lastListKey = '';
  let lastHintKey = '';
  let lastStore = '';
  let lastStreak = '';

  function syncListCollapsed() {
    if (!listPanel) return;
    listPanel.classList.toggle('collapsed', listCollapsed);
  }
  syncListCollapsed();

  listToggle?.addEventListener('click', () => {
    listCollapsed = !listCollapsed;
    syncListCollapsed();
  });

  btnMute?.addEventListener('click', () => callbacks.onToggleMute?.());
  btnPause?.addEventListener('click', () => callbacks.onPause?.());
  btnShelfClose?.addEventListener('click', () => callbacks.onCloseShelf?.());
  btnReturnExtras?.addEventListener('click', () => callbacks.onReturnExtras?.());
  actionHint?.addEventListener('click', () => callbacks.onAction?.());

  function pushToast(msg, variant = 'info') {
    if (!toastStack) return;
    const el = document.createElement('div');
    el.className = `toast toast-${variant}`;
    el.textContent = msg;
    toastStack.appendChild(el);
    while (toastStack.children.length > 3) {
      toastStack.firstChild.remove();
    }
    setTimeout(() => {
      el.classList.add('fade-out');
      setTimeout(() => el.remove(), 260);
    }, 2200);
  }

  function renderShelfDrawer(state) {
    if (!shelfDrawer || !shelfItems) return;
    const shelf = state.level.shelves.find((s) => s.id === state.activeShelfId);
    if (!shelf || state.mode !== 'shelf') {
      shelfDrawer.hidden = true;
      return;
    }
    shelfDrawer.hidden = false;
    const cat = CATEGORIES[shelf.cats[0]] || CATEGORIES.bakery;
    shelfTitle.textContent = t('shelfTitle', { icon: cat.icon, name: t(shelf.labelKey) });
    shelfTip.textContent = t('shelfControlsTip');

    const status = getCartStatus(state);
    if (status.extraIds.length > 0 && btnReturnExtras) {
      btnReturnExtras.hidden = false;
      btnReturnExtras.textContent = t('returnExtrasBtn', { n: status.extraIds.length });
    } else if (btnReturnExtras) {
      btnReturnExtras.hidden = true;
    }

    shelfItems.innerHTML = '';
    shelf.stock.forEach((id, idx) => {
      const prod = getProduct(id);
      if (!prod) return;
      const isNeeded = state.requiredList.includes(id);
      const inCart = state.cart.includes(id);
      const isPromo = state.promo && state.promo.productId === id;

      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'shelf-card';
      if (isNeeded) card.classList.add('needed');
      if (inCart) card.classList.add('collected');
      if (isPromo && !inCart) card.classList.add('promo');

      let badgeHtml = '';
      if (inCart) badgeHtml = `<span class="s-badge ok">✓ ${t('inCartBadge')}</span>`;
      else if (isPromo) badgeHtml = `<span class="s-badge promo">${t('promoBadge')}</span>`;
      else if (isNeeded) badgeHtml = `<span class="s-badge need">★ ${t('neededBadge')}</span>`;

      card.innerHTML = `
        <span class="s-key">${idx < 9 ? idx + 1 : ''}</span>
        <span class="s-icon">${prod.icon}</span>
        <span class="s-info">
          <strong>${localizedProductName(prod)}</strong>
          <small>${prod.price}</small>
        </span>
        <span class="s-right">
          ${badgeHtml}
          <span class="s-action">${inCart ? t('removeBtn') : t('addBtn')}</span>
        </span>
      `;
      card.addEventListener('click', () => {
        if (inCart) callbacks.onRemoveItem?.(id);
        else callbacks.onAddItem?.(id);
      });
      shelfItems.appendChild(card);
    });
  }

  function update(state, isMuted) {
    const active = state.mode === 'playing' || state.mode === 'shelf' || state.mode === 'checkout';
    hudTop.hidden = !active;
    listPanel.hidden = !active;
    staminaWrap.hidden = state.mode !== 'playing';

    const showTouch = state.mode === 'playing' && (
      window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 900
    );
    if (touchJoystick) touchJoystick.hidden = !showTouch;
    if (touchActions) touchActions.hidden = !showTouch;
    if (btnTouchSprint) btnTouchSprint.textContent = `⚡ ${t('sprintBtn')}`;
    if (btnTouchAction) btnTouchAction.textContent = `🛒 ${t('actionBtn')}`;

    if (btnMute) {
      btnMute.textContent = isMuted ? '🔇' : '🔊';
      btnMute.title = isMuted ? t('unmute') : t('mute');
    }

    if (!active) {
      actionHint.hidden = true;
      shelfDrawer.hidden = true;
      return;
    }

    const storeStr = `${localizedStoreName(state.level)} • ${t('levelShort', { n: state.level.level })}`;
    if (storeStr !== lastStore) {
      lastStore = storeStr;
      hudStore.textContent = storeStr;
    }

    const scoreStr = String(state.score);
    if (scoreStr !== lastScore) {
      lastScore = scoreStr;
      hudScore.textContent = scoreStr;
    }

    const timerStr = state.timeLeft === null ? t('unlimitedTime') : `${Math.ceil(state.timeLeft)}s`;
    if (timerStr !== lastTimer) {
      lastTimer = timerStr;
      hudTimer.textContent = timerStr;
      hudTimer.classList.toggle('urgent', state.timeLeft !== null && state.timeLeft <= 15);
    }

    const streakStr = state.streak > 1 ? `×${state.streak}` : '';
    if (streakStr !== lastStreak) {
      lastStreak = streakStr;
      hudStreak.hidden = state.streak <= 1;
      hudStreak.textContent = streakStr ? `🔥 ${streakStr}` : '';
    }

    // Stamina bar
    staminaFill.style.width = `${Math.round(state.player.stamina)}%`;
    staminaFill.classList.toggle('low', state.player.stamina < 25);

    // Shopping list dirty check
    const status = getCartStatus(state);
    const listKey = `${state.requiredList.join(',')}|${state.cart.join(',')}|${state.promo?.productId || ''}|${t('shoppingList')}`;
    if (listKey !== lastListKey) {
      lastListKey = listKey;
      listTitle.textContent = `📋 ${t('shoppingList')}`;
      listCount.textContent = t('itemsProgress', { have: status.neededHave, total: status.neededTotal });
      listItems.innerHTML = '';
      for (const id of state.requiredList) {
        const prod = getProduct(id);
        if (!prod) continue;
        const collected = state.cart.includes(id);
        const isPromo = state.promo && state.promo.productId === id && !collected;
        const cat = CATEGORIES[prod.category] || CATEGORIES.bakery;
        const li = document.createElement('li');
        li.className = collected ? 'done' : (isPromo ? 'promo' : '');
        li.innerHTML = `
          <span class="dot" style="background:${cat.color}"></span>
          <span class="l-icon">${prod.icon}</span>
          <span class="l-name">${localizedProductName(prod)}</span>
          <span class="l-end">${collected ? '✓' : (isPromo ? '🏷️' : prod.price.split(' ')[0])}</span>
        `;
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
    if (hintText !== lastHintKey) {
      lastHintKey = hintText;
      actionHint.hidden = !hintText;
      actionHint.textContent = hintText;
    }

    if (state.mode === 'shelf') {
      renderShelfDrawer(state);
    } else if (shelfDrawer && !shelfDrawer.hidden) {
      shelfDrawer.hidden = true;
    }
  }

  return {
    update,
    pushToast,
    renderShelfDrawer,
    invalidate() {
      lastListKey = '';
      lastStore = '';
      lastHintKey = '';
      lastScore = '';
      lastTimer = '';
      lastStreak = '';
    },
  };
}
